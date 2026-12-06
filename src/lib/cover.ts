// Pure "liquidation cover" math (no network). Shared by the data layer, the UI and `npm run check`.

export type Pos = { venue?: "jupiter"; symbol: string; side: "long" | "short"; size: number; liq: number | null };

/** A long's liquidation price must sit below mark, a short's above it, otherwise the stored price is stale/unusable. */
export const live = (p: Pos, mark: number) => p.liq != null && (p.side === "long" ? p.liq < mark : p.liq > mark);

/**
 * Notional (size x liquidation price, in USD) force-closed if price moves `movePct` percent from `mark`.
 * Down moves liquidate longs, up moves liquidate shorts. Split by venue so every number can be traced.
 */
export function liquidated(ps: Pos[], symbol: string, mark: number, movePct: number) {
  const to = mark * (1 + movePct / 100);
  const out = { usd: 0, count: 0, jupiter: 0, pacifica: 0 };
  for (const p of ps) {
    if (p.symbol !== symbol || !live(p, mark)) continue;
    const hit = movePct < 0 ? p.side === "long" && p.liq! >= to : p.side === "short" && p.liq! <= to;
    if (!hit) continue;
    const usd = p.size * p.liq!;
    out.usd += usd; out.count++;
    if (p.venue === "jupiter") out.jupiter += usd; else out.pacifica += usd;
  }
  return out;
}

/**
 * How much USD a constant-product pool (x*y=k) with total value `tvl` can take before its price moves `movePct` percent.
 * Each side holds tvl/2. Selling token to push price down by d: dx/x = 1/sqrt(1-d) - 1. Buying to push up by u: dy/y = sqrt(1+u) - 1.
 * Concentrated-liquidity pools hold more depth near the price than this, so it is a cautious estimate.
 */
export function poolCapacity(tvl: number, movePct: number): number {
  const m = 1 + movePct / 100;
  if (m <= 0) return Infinity;
  const half = tvl / 2;
  return movePct < 0 ? half * (1 / Math.sqrt(m) - 1) : half * (Math.sqrt(m) - 1);
}

/** liquidation notional / denominator. null when the denominator is missing or zero (never a fake 0 or Infinity). */
export const ratio = (liqUsd: number, denom: number | null | undefined) => (denom && denom > 0 ? liqUsd / denom : null);

/** Below this much liquidatable notional inside a move a market is treated as having no fuel. */
export const MIN_FUEL = 10_000;

export type Tier = "none" | "low" | "elevated" | "high" | "extreme";
/** Thresholds are a labelling choice (see Method): score = liquidations / spot cover. 1.0 means liquidations equal what spot can take. */
export function tier(liqUsd: number, score: number | null): Tier {
  if (liqUsd < MIN_FUEL || score == null) return "none";
  if (score >= 1) return "extreme";
  if (score >= 0.25) return "high";
  if (score >= 0.05) return "elevated";
  return "low";
}

export type Step = 5 | 10 | 20;
export type Liq = { dn: { usd: number }; up: { usd: number } };
export type Dex = { tvl: number; vol24: number };
/**
 * Liquidation cover for one market and one move size, worse side only.
 * Primary (ranked, defensible for every market): liquidations / CoinGecko 24h spot volume, all venues.
 * Solana lens (only for tokens with Solana pools, NOT ranked): liquidations / what those pools traded in 24h (flow),
 * and liquidations / constant-product capacity (a floor: concentrated-liquidity pools are deeper than this).
 */
export function cover(liq: Liq, step: Step, vol24: number | null, dex: Dex | null) {
  const side = liq.dn.usd >= liq.up.usd ? "down" : "up";
  const usd = side === "down" ? liq.dn.usd : liq.up.usd;
  const volRatio = ratio(usd, vol24);
  const flowRatio = dex ? ratio(usd, dex.vol24) : null;
  const floor = dex ? poolCapacity(dex.tvl, side === "down" ? -step : step) : null;
  return { side, usd, volRatio, flowRatio, floor, floorRatio: ratio(usd, floor), tier: tier(usd, volRatio) } as const;
}

export type Candle = [t: number, o: number, h: number, l: number, c: number];

/** Worst peak-to-trough fall and best trough-to-peak rise inside any rolling `hours` window (percent, from hourly candles). */
export function swing(c: Candle[], hours = 24) {
  let drop = 0, rise = 0;
  for (let j = 0; j < c.length; j++) {
    let hi = -Infinity, lo = Infinity;
    for (let i = Math.max(0, j - hours + 1); i <= j; i++) { hi = Math.max(hi, c[i][2]); lo = Math.min(lo, c[i][3]); }
    drop = Math.min(drop, (c[j][3] / hi - 1) * 100);
    rise = Math.max(rise, (c[j][2] / lo - 1) * 100);
  }
  return { drop, rise };
}

const rank = (xs: number[]) => {
  const idx = xs.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(xs.length);
  for (let k = 0; k < idx.length;) {
    let e = k; while (e + 1 < idx.length && idx[e + 1][0] === idx[k][0]) e++;
    for (let q = k; q <= e; q++) r[idx[q][1]] = (k + e) / 2 + 1; // ties share the average rank
    k = e + 1;
  }
  return r;
};

/** Spearman rank correlation, -1..1. null if fewer than 3 points or no spread. */
export function spearman(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3 || n !== ys.length) return null;
  const a = rank(xs), b = rank(ys), ma = (n + 1) / 2;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (a[i] - ma) * (b[i] - ma); sxx += (a[i] - ma) ** 2; syy += (b[i] - ma) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}
