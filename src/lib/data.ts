/* eslint-disable @typescript-eslint/no-explicit-any -- untyped third-party JSON */
// Server-only data layer. Sources: Liquidation Wall snapshot (positions), Pacifica /info/prices (mark, open interest),
// CoinGecko /coins/markets (spot volume, market cap), CoinGecko onchain Solana pools, CoinGecko hourly OHLC.
import { MARKETS, QUOTES } from "./markets.ts";
import { liquidated, spearman, swing, type Candle, type Pos } from "./cover.ts";

export const SNAPSHOT_URL = process.env.SNAPSHOT_URL || "https://raw.githubusercontent.com/plainapitools/liquidation-wall/data/snapshot.json";
const PAC = "https://api.pacifica.fi/api/v1/info/prices";
const PRO = !!process.env.COINGECKO_PRO_KEY;
const KEY = process.env.COINGECKO_PRO_KEY || process.env.COINGECKO_DEMO_KEY || "";
const CG = PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
export const hasKey = () => !!KEY;
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

async function getJson(url: string, headers: Record<string, string> = {}): Promise<any> {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(20000) });
    if ((r.status === 429 || r.status >= 500) && i < 4) { await sleep(1500 * 2 ** i); continue; }
    if (!r.ok) throw new Error(`${r.status} ${url.split("?")[0]}`);
    return r.json();
  }
}
const cg = (path: string) => getJson(CG + path, { [PRO ? "x-cg-pro-api-key" : "x-cg-demo-api-key"]: KEY });

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i]); } }));
  return out;
}

export type Side = { usd: number; count: number; jupiter: number; pacifica: number };
export type Liq = { dn: Side; up: Side };
export type Row = {
  symbol: string; id: string; mark: number; cgPrice: number;
  mcap: number | null; mcapRank: number | null; vol24: number | null;
  oiUsd: number; snapPacUsd: number; // Pacifica open interest (USD) and the part of it present in the snapshot
  liq: { 5: Liq; 10: Liq; 20: Liq };
  dex: { tvl: number; vol24: number; pools: number; clmmShare: number } | null;
  hist: { drop: number; rise: number; hours: number } | null;
  links: { coin: string; pools: string | null };
};
export type Report = {
  rows: Row[]; fetchedAt: number; snapshotAt: number; jupPositions: number; pacAccounts: number;
  corr: { rho: number | null; n: number }; // log(24h spot volume) vs worst 24h fall in 90d
};

/** Pools on these DEXes are mostly concentrated-liquidity (Orca Whirlpools, Meteora DLMM, Raydium CLMM, PancakeSwap v3): deeper near price than their TVL suggests. */
const CONCENTRATED = /^(orca|meteora|raydium-clmm|pancakeswap-v3)/;

const filterPools =(pools: any[], mint: string) =>
  pools.filter((p) => {
    const ids = [p.relationships?.base_token?.data?.id, p.relationships?.quote_token?.data?.id].map((s: string) => String(s ?? "").replace("solana_", ""));
    const other = ids.find((a) => a !== mint);
    return ids.includes(mint) && other != null && QUOTES.has(other);
  });

// Fresh-or-wait: no HTTP/ISR cache, so a cold view never shows data older than TTL. One shared build per warm instance.
const TTL = 5 * 60_000;
let memo: { at: number; p: Promise<Report> } | null = null;
export function build(): Promise<Report> {
  if (!memo || Date.now() - memo.at > TTL) {
    const p = buildNow();
    memo = { at: Date.now(), p };
    p.catch(() => { if (memo?.p === p) memo = null; });
  }
  return memo.p;
}

async function buildNow(): Promise<Report> {
  if (!KEY) throw new Error("no CoinGecko key");
  const [snap, prices] = await Promise.all([getJson(SNAPSHOT_URL), getJson(PAC)]);
  const positions: (Pos & { account: string })[] = snap.positions;
  const marks: Record<string, { mark: number; oi: number }> = {};
  for (const m of prices.data) marks[m.symbol] = { mark: Number(m.mark), oi: Number(m.open_interest) * Number(m.mark) };

  const symbols = Object.keys(MARKETS).filter((s) => marks[s]);
  const ids = symbols.map((s) => MARKETS[s].id);
  const cgm: any[] = await cg(`/coins/markets?vs_currency=usd&ids=${ids.join(",")}&per_page=250&price_change_percentage=24h`);
  const byId = new Map(cgm.map((c) => [c.id, c]));

  const rows = (await pool(symbols, 6, async (symbol): Promise<Row | null> => {
    const spec = MARKETS[symbol], c = byId.get(spec.id), { mark, oi } = marks[symbol];
    if (!c || !c.current_price) return null;
    // Price check: the CoinGecko spot price must match the perp mark, otherwise the mapping is wrong and the row is dropped.
    if (Math.abs((c.current_price * (spec.scale ?? 1)) / mark - 1) > 0.12) return null;
    const L = (step: number): Liq => ({ dn: liquidated(positions, symbol, mark, -step), up: liquidated(positions, symbol, mark, step) });

    let dex: Row["dex"] = null;
    let poolsUrl: string | null = null;
    if (spec.mint) {
      poolsUrl = `https://www.geckoterminal.com/solana/tokens/${spec.mint}`;
      const d = await cg(`/onchain/networks/solana/tokens/${spec.mint}/pools?page=1`).catch(() => null);
      const ps = d ? filterPools(d.data ?? [], spec.mint) : [];
      if (ps.length) {
        const res = (p: any) => Number(p.attributes.reserve_in_usd || 0);
        const tvl = ps.reduce((s, p) => s + res(p), 0);
        const clmm = ps.filter((p) => CONCENTRATED.test(String(p.relationships?.dex?.data?.id ?? ""))).reduce((s, p) => s + res(p), 0);
        dex = { tvl, vol24: ps.reduce((s, p) => s + Number(p.attributes.volume_usd?.h24 || 0), 0), pools: ps.length, clmmShare: tvl ? clmm / tvl : 0 };
      }
    }
    const candles: Candle[] | null = await cg(`/coins/${spec.id}/ohlc?vs_currency=usd&days=90&interval=hourly`).catch(() => null);
    const sw = candles && candles.length > 48 ? swing(candles, 24) : null;
    let snapPacUsd = 0;
    for (const p of positions) if (p.symbol === symbol && p.venue !== "jupiter") snapPacUsd += p.size * mark;
    return {
      symbol, id: spec.id, mark, cgPrice: c.current_price, mcap: c.market_cap ?? null, mcapRank: c.market_cap_rank ?? null,
      vol24: c.total_volume ?? null, oiUsd: oi, snapPacUsd, liq: { 5: L(5), 10: L(10), 20: L(20) }, dex,
      hist: sw && candles ? { ...sw, hours: candles.length } : null,
      links: { coin: `https://www.coingecko.com/en/coins/${spec.id}`, pools: poolsUrl },
    };
  })).filter((r): r is Row => r != null);

  const h = rows.filter((r) => r.hist && r.vol24);
  return {
    rows, fetchedAt: Date.now(), snapshotAt: snap.at, jupPositions: snap.jup?.positions ?? 0, pacAccounts: snap.accounts,
    corr: { rho: spearman(h.map((r) => Math.log(r.vol24!)), h.map((r) => -r.hist!.drop)), n: h.length },
  };
}
