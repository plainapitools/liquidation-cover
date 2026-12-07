import { build, hasKey, SNAPSHOT_URL, type Report } from "@/lib/data";
import { MIN_FUEL, cover } from "@/lib/cover";
import { times, usd, utc } from "@/lib/fmt";
import Explorer from "./Explorer";
import HistoryChart from "./HistoryChart";
import Share from "./Share";

export const dynamic = "force-dynamic";

const CG_URL = "https://www.coingecko.com/en/api";
const Cg = () => <a href={CG_URL} target="_blank" rel="noreferrer" className="cg">Data by CoinGecko</a>;

function Setup() {
  return (
    <main className="wrap">
      <section className="card setup">
        <h1 className="serif">Add a CoinGecko key to start.</h1>
        <p>Copy <code>.env.example</code> to <code>.env.local</code>, set <code>COINGECKO_PRO_KEY</code>, restart. No data is shown without it, and none is made up.</p>
        <Cg />
      </section>
    </main>
  );
}

function insights(rep: Report) {
  const all = rep.rows.map((r) => ({ r, c: cover(r.liq[10], 10, r.vol24, r.dex) })).filter((o) => o.c.usd >= MIN_FUEL);
  const byVol = [...all].sort((a, b) => (b.c.volRatio ?? 0) - (a.c.volRatio ?? 0));
  const byFlow = all.filter((o) => o.c.flowRatio != null).sort((a, b) => b.c.flowRatio! - a.c.flowRatio!);
  const total = rep.rows.reduce((s, r) => s + r.liq[10].dn.usd + r.liq[10].up.usd, 0);
  const major = rep.rows.filter((r) => ["SOL", "BTC", "ETH"].includes(r.symbol)).reduce((s, r) => s + r.liq[10].dn.usd + r.liq[10].up.usd, 0);
  const worst = [...rep.rows].filter((r) => r.hist).sort((a, b) => a.hist!.drop - b.hist!.drop)[0];
  return { all, byVol, byFlow, share: total ? major / total : 0, worst };
}

export default async function Page() {
  if (!hasKey()) return <Setup />;
  const rep = await build();
  const { all, byVol, byFlow, share, worst } = insights(rep);
  // Hero rule: the market with the most $ liquidated inside a 10% move (worse side); ties go to the alphabetically first symbol.
  const sol = [...all].sort((a, b) => b.c.usd - a.c.usd || a.r.symbol.localeCompare(b.r.symbol))[0];
  const topVol = byVol[0];
  const quiet = rep.rows.length - all.length;

  return (
    <>
      <header className="bar">
        <div className="wrap bar-in">
          <span className="brand"><i /> Liquidation Cover</span>
          <span className="bar-r"><Share /><Cg /></span>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <p className="eyebrow">Solana perps {"×"} spot depth {"·"} positions as of {utc(rep.snapshotAt)} {"·"} CoinGecko fetched {utc(rep.fetchedAt)}</p>
          <h1 className="serif">
            {sol ? (
              <>A 10% {sol.c.side === "down" ? "fall" : "rise"} in {sol.r.symbol} would force-close {usd(sol.c.usd)} of {sol.c.side === "down" ? "longs" : "shorts"}. <em>That is {times(sol.c.volRatio)} of a day&apos;s spot volume.</em></>
            ) : (
              <>Leverage on Solana perps is small next to spot. <em>No market has real fuel at this snapshot.</em></>
            )}
          </h1>
          <p className="lede">
            {sol ? (
              <>
                This is the largest pile of forced selling or buying on Solana perps (Jupiter and Pacifica) inside a 10% move, against the {usd(sol.r.vol24)} {sol.r.symbol} trades on spot in a day, so the wider market has plenty of room.
                {sol.c.flowRatio != null && <> On Solana alone it is bigger: <b>{times(sol.c.flowRatio)}</b> of the {usd(sol.r.dex?.vol24)} its Solana pools trade in a day</>}
                {sol.c.flowRatio != null && sol.r.dex && sol.r.dex.clmmShare >= 0.5 ? " (those pools are mostly concentrated liquidity, so their real depth is higher than a plain TVL estimate)" : ""}{sol.c.flowRatio != null ? "." : ""}
              </>
            ) : (
              <>No market has meaningful leverage inside a 10% move at this snapshot.</>
            )}
          </p>
          <p className="lede">
            Jupiter Perps liquidations settle against the JLP pool, not against those Solana pools, so the Solana comparison is a stress gauge, not a mechanism.
            Headline numbers move with every snapshot and rest on a few large positions.
          </p>
          <div className="stats">
            <div className="stat">
              <span className="k">Worst share of a day&apos;s spot volume, {"±"}10%</span>
              <b>{topVol ? times(topVol.c.volRatio) : "n/a"}</b>
              <span className="d">{topVol ? `${topVol.r.symbol}, all venues counted.` : ""}</span>
            </div>
            <div className="stat">
              <span className="k">Share of Solana pool daily volume</span>
              <b>{byFlow.slice(0, 3).map((o) => `${o.r.symbol} ${times(o.c.flowRatio)}`).join("  ·  ") || "n/a"}</b>
              <span className="d">Solana lens, {"±"}10%. Not ranked against the all-venue view.</span>
            </div>
            <div className="stat">
              <span className="k">Where the leverage sits</span>
              <b>{Math.round(share * 100)}% in SOL, BTC, ETH</b>
              <span className="d">{quiet} of {rep.rows.length} markets have under $10K inside {"±"}10%.</span>
            </div>
          </div>
        </section>

        <Explorer rows={rep.rows} />

        <section className="card" id="why">
          <h2 className="serif">Why a high ratio means a move can feed on itself</h2>
          <ol className="steps">
            <li><b>Forced sale.</b> A liquidated long is closed at the market, whatever the price. It does not wait for a buyer it likes.</li>
            <li><b>Thin spot, bigger slip.</b> Perp prices are held to spot by traders hedging between them. If the spot side is shallow, that forced flow pushes the price further than the move that started it.</li>
            <li><b>Next band triggers.</b> The lower price crosses the next group of liquidation prices, which adds more forced selling. It repeats until the positions run out or depth appears.</li>
          </ol>
          <p className="dim">The share of a day&apos;s volume is how big step 1 is against everything the market trades. Below about 5% the loop dies in one step. A day of volume is spread over 24 hours while liquidations land in minutes, so the gauge is a rough one, not a forecast.</p>
        </section>

        <section className="card" id="history">
          <div className="card-head">
            <div>
              <h2 className="serif">Where the sharp drops actually happened</h2>
              <p className="dim">CoinGecko hourly candles, last 90 days. One dot per market. Orange dots have at least $10K to liquidate inside {"±"}10% today.</p>
            </div>
          </div>
          <HistoryChart rows={rep.rows} />
          <p className="foot">
            {rep.corr.rho != null && <>Rank correlation between 24h spot volume and worst 24h fall: <b>{rep.corr.rho.toFixed(2)}</b> across {rep.corr.n} markets. </>}
            {worst?.hist && <>Worst case: {worst.symbol} fell {Math.abs(worst.hist.drop).toFixed(0)}% inside one 24h window, on {usd(worst.vol24)} of daily volume. </>}
            Thin markets fall harder, which is why forced selling matters more there. This does not show liquidations caused those falls: the 90-day record has no position data.
            Today, almost none of the thin markets carry leverage on these venues.
          </p>
        </section>

        <section className="card" id="method">
          <h2 className="serif">Method</h2>
          <dl className="method">
            <dt>Positions</dt>
            <dd>
              From the <a href={SNAPSHOT_URL} target="_blank" rel="noreferrer">Liquidation Wall snapshot</a> taken {utc(rep.snapshotAt)}:
              {" "}{rep.jupPositions.toLocaleString("en-US")} Jupiter Perps positions read from Solana accounts (all, over $100) and the {rep.pacAccounts} Pacifica accounts with the most open interest.
              Each position has a liquidation price. Liquidated notional = size {"×"} liquidation price, for longs at or above the lower price and shorts at or below the higher price. Positions with no liquidation price are ignored. The snapshot refreshes about every 10 minutes and a few large positions drive the totals, so figures shift between visits.
            </dd>
            <dt>Mark price</dt>
            <dd>Pacifica <code>/info/prices</code>. A market is kept only if the CoinGecko spot price is within 12% of it (the &quot;k&quot; contracts are scaled by 1000), so a wrong coin mapping drops out instead of showing wrong numbers.</dd>
            <dt>Primary measure</dt>
            <dd>
              Liquidations on the worse side {"÷"} CoinGecko <code>/coins/markets</code> 24h total volume, all venues. This is the only measure available for every market, so it is the one used for ranking and the labels (under 5% Covered, 5% Watch, 25% Strained, 100% Over a day; the cut-offs are a labelling choice).
            </dd>
            <dt>Solana lens</dt>
            <dd>
              For tokens that trade on Solana: CoinGecko onchain <code>/onchain/networks/solana/tokens/&#123;mint&#125;/pools</code>, top pools paired with SOL, USDC, USDT, cbBTC, wETH or wBTC. We show what those pools traded in 24h and divide the liquidations by it.
              We also show a constant-product floor: the USD a pool of that TVL can take before price moves m is TVL/2 {"×"} (1/{"√"}(1&minus;m) &minus; 1) selling, TVL/2 {"×"} ({"√"}(1+m) &minus; 1) buying.
              It is a floor, not an estimate of real depth: pools on Orca, Meteora, Raydium CLMM and PancakeSwap v3 are concentrated liquidity and hold much more near the price. They are tagged CLMM in the table.
              Neither number is ranked, because Jupiter Perps liquidations do not trade in those pools and the pools are only one slice of the market. SOL, BTC and ETH use wSOL, cbBTC and Wormhole wETH, the Solana-side forms.
            </dd>
            <dt>History</dt>
            <dd>CoinGecko <code>/coins/&#123;id&#125;/ohlc</code> hourly, 90 days. Worst fall = lowest low divided by the highest high inside any rolling 24 candles.</dd>
            <dt>Limits</dt>
            <dd>
              Pacifica positions come from a top-account crawl, so for Pacifica-only markets the liquidation totals are a floor (see Snapshot cover). Perp liquidations do not sell into spot directly: on Pacifica they hit an order book, on Jupiter they settle against the JLP pool.
              Spot is where the flow is hedged and priced, so it is the right yardstick, but it is a yardstick, not a simulation. Stocks, commodities and FX perps have no CoinGecko spot market and are left out.
            </dd>
            <dt>Refresh</dt>
            <dd>CoinGecko fetched {utc(rep.fetchedAt)}, never older than 5 minutes when you open the page. Raw numbers: <a href="/api/cover">/api/cover</a>.</dd>
          </dl>
        </section>
      </main>
      <footer className="wrap foot-bar">
        <Cg />
        <span>Positions: Liquidation Wall snapshot (Pacifica, Jupiter Perps on Solana). Open source, MIT.</span>
      </footer>
    </>
  );
}
