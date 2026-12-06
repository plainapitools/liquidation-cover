import { build, hasKey, SNAPSHOT_URL, type Report } from "@/lib/data";
import { MIN_FUEL, cover } from "@/lib/cover";
import { times, usd, utc } from "@/lib/fmt";
import Explorer from "./Explorer";
import HistoryChart from "./HistoryChart";

export const revalidate = 900;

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
  const at = (r: Report["rows"][number]) => cover(r.liq[10], 10, r.vol24, r.dex?.tvl ?? null);
  const all = rep.rows.map((r) => ({ r, c: at(r) })).filter((o) => o.c.usd >= MIN_FUEL);
  const byPool = all.filter((o) => o.c.dexRatio != null).sort((a, b) => b.c.dexRatio! - a.c.dexRatio!);
  const byVol = [...all].sort((a, b) => (b.c.volRatio ?? 0) - (a.c.volRatio ?? 0));
  const total = rep.rows.reduce((s, r) => s + r.liq[10].dn.usd + r.liq[10].up.usd, 0);
  const major = rep.rows.filter((r) => ["SOL", "BTC", "ETH"].includes(r.symbol)).reduce((s, r) => s + r.liq[10].dn.usd + r.liq[10].up.usd, 0);
  const worst = [...rep.rows].filter((r) => r.hist).sort((a, b) => a.hist!.drop - b.hist!.drop)[0];
  return { all, byPool, byVol, share: total ? major / total : 0, worst, total };
}

export default async function Page() {
  if (!hasKey()) return <Setup />;
  const rep = await build();
  const { all, byPool, byVol, share, worst } = insights(rep);
  const top = byPool[0];
  const topVol = byVol[0];
  const quiet = rep.rows.length - all.length;

  return (
    <>
      <header className="bar">
        <div className="wrap bar-in">
          <span className="brand"><i /> Liquidation Cover</span>
          <Cg />
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <p className="eyebrow">Solana perps {"×"} spot depth</p>
          {top ? (
            <h1 className="serif">
              A 10% {top.c.side === "down" ? "drop" : "rise"} in {top.r.symbol} force-closes <em>{usd(top.c.usd)}</em> of leverage on Solana perps.
              The Solana pools that trade it can take <em>{usd(top.c.cap)}</em>.
            </h1>
          ) : (
            <h1 className="serif">No market has meaningful leverage inside a 10% move right now.</h1>
          )}
          <p className="lede">
            {top && <>That is {times(top.c.dexRatio)} the pool capacity. </>}
            {topVol && <>Against all spot volume on every venue it is {times(topVol.c.volRatio)} at most ({topVol.r.symbol}), so the wider market has room. </>}
            Liquidation Cover puts every Solana perp market&apos;s liquidation wall next to CoinGecko&apos;s view of the spot market underneath it, and ranks where a move could feed on itself.
          </p>
          <div className="stats">
            <div className="stat">
              <span className="k">Liquidations vs Solana pools, {"±"}10%</span>
              <b>{byPool.slice(0, 3).map((o) => `${o.r.symbol} ${times(o.c.dexRatio)}`).join("  ·  ") || "n/a"}</b>
              <span className="d">1x means the first wave alone equals the depth.</span>
            </div>
            <div className="stat">
              <span className="k">Worst share of a day&apos;s spot volume</span>
              <b>{topVol ? times(topVol.c.volRatio) : "n/a"}</b>
              <span className="d">{topVol ? `${topVol.r.symbol}, all venues counted.` : ""}</span>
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
          <p className="dim">Below about 5% of spot cover the loop dies in one step. At 100% the first wave alone uses all of it. The score is a stress gauge, not a forecast.</p>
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
              Each position has a liquidation price. Liquidated notional = size {"×"} liquidation price, for longs at or above the lower price and shorts at or below the higher price. Positions with no liquidation price are ignored.
            </dd>
            <dt>Mark price</dt>
            <dd>Pacifica <code>/info/prices</code>. A market is kept only if the CoinGecko spot price is within 12% of it (the &quot;k&quot; contracts are scaled by 1000), so a wrong coin mapping drops out instead of showing wrong numbers.</dd>
            <dt>Spot cover</dt>
            <dd>
              <b>Volume</b>: CoinGecko <code>/coins/markets</code> 24h total volume, all venues.{" "}
              <b>Solana pools</b>: CoinGecko onchain <code>/onchain/networks/solana/tokens/&#123;mint&#125;/pools</code>, top pools paired with SOL, USDC, USDT, cbBTC, wETH or wBTC; TVL summed.
              Capacity for a move of m is the constant-product amount that moves the pool price by m: selling takes TVL/2 {"×"} (1/{"√"}(1&minus;m) &minus; 1), buying takes TVL/2 {"×"} ({"√"}(1+m) &minus; 1).
              Concentrated pools hold more near the price, so capacity is cautious. SOL, BTC and ETH use wSOL, cbBTC and Wormhole wETH, the Solana-side forms.
            </dd>
            <dt>Score and labels</dt>
            <dd>Score = liquidations on the worse side {"÷"} spot cover on that side. Pool capacity is used when the token has Solana pools, otherwise 24h volume (looser, so the two are not directly comparable). Labels: under 5% Covered, 5% Watch, 25% Strained, 100% Exceeds depth. These cut-offs are a labelling choice.</dd>
            <dt>History</dt>
            <dd>CoinGecko <code>/coins/&#123;id&#125;/ohlc</code> hourly, 90 days. Worst fall = lowest low divided by the highest high inside any rolling 24 candles.</dd>
            <dt>Limits</dt>
            <dd>
              Pacifica positions come from a top-account crawl, so for Pacifica-only markets the liquidation totals are a floor (see Snapshot cover). Perp liquidations do not sell into spot directly: on Pacifica they hit an order book, on Jupiter they settle against the JLP pool.
              Spot is where the flow is hedged and priced, so it is the right yardstick, but it is a yardstick, not a simulation. Stocks, commodities and FX perps have no CoinGecko spot market and are left out.
            </dd>
            <dt>Refresh</dt>
            <dd>CoinGecko fetched {utc(rep.fetchedAt)}, cached up to 15 minutes. Raw numbers: <a href="/api/cover">/api/cover</a>.</dd>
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
