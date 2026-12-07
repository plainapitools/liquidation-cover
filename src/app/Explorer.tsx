"use client";
import { useMemo, useState } from "react";
import { MIN_FUEL, cover, type Step, type Tier } from "@/lib/cover";
import type { Row } from "@/lib/data";
import { times, usd } from "@/lib/fmt";

const STEPS: Step[] = [5, 10, 20];
const LO = -6, HI = 1; // chart axis: 10^-6 (0.0001%) .. 10^1 (1000%)
const TICKS = [-6, -4, -2, 0, 1];
const tickLabel = (e: number) => `${10 ** (e + 2)}%`;
const pos = (r: number) => `${Math.max(0, Math.min(1, (Math.log10(r) - LO) / (HI - LO))) * 100}%`;
const TIER: Record<Tier, string> = { none: "No fuel", low: "Covered", elevated: "Watch", high: "Strained", extreme: "Over a day" };
const key = (o: { c: { usd: number; volRatio: number | null } }) => (o.c.usd >= MIN_FUEL ? (o.c.volRatio ?? 0) : -1);

export default function Explorer({ rows }: { rows: Row[] }) {
  const [step, setStep] = useState<Step>(10);
  const [all, setAll] = useState(false);
  const scored = useMemo(
    () => rows.map((r) => ({ r, c: cover(r.liq[step], step, r.vol24, r.dex) }))
      .sort((a, b) => key(b) - key(a) || (b.r.vol24 ?? 0) - (a.r.vol24 ?? 0)),
    [rows, step],
  );
  const fuel = scored.filter((o) => o.c.usd >= MIN_FUEL);
  const shown = all ? scored : fuel;

  return (
    <>
      <section className="card" id="chart">
        <div className="card-head">
          <div>
            <h2 className="serif">Forced selling against spot volume</h2>
            <p className="dim">Markets with at least $10K of positions liquidated inside the move, ranked by share of a day&apos;s spot volume.</p>
          </div>
          <div className="seg" role="tablist" aria-label="Price move">
            {STEPS.map((s) => (
              <button key={s} role="tab" aria-selected={s === step} className={`seg-btn ${s === step ? "on" : ""}`} onClick={() => setStep(s)}>
                {"±"}{s}%
              </button>
            ))}
          </div>
        </div>

        <div className="legend">
          <span><i className="dot ring" /> share of 24h spot volume, all venues (ranked)</span>
          <span><i className="dot fill" /> share of what the token&apos;s Solana pools traded in 24h (Solana lens, not ranked)</span>
          <span><i className="mark" /> 100% = a full day of volume</span>
        </div>

        <div className="chart">
          <div className="axis">
            <span />
            <div className="axis-track">{TICKS.map((e) => <em key={e} style={{ left: pos(10 ** e) }}>{tickLabel(e)}</em>)}</div>
            <span />
          </div>
          <div className="plot">
            <div className="plot-grid" aria-hidden>
              {TICKS.map((e) => <i key={e} className={e === 0 ? "g100" : ""} style={{ left: pos(10 ** e) }} />)}
            </div>
            <ol>
              {fuel.map(({ r, c }) => {
                const pts = [c.volRatio, c.flowRatio].filter((x): x is number => x != null);
                const lo = Math.min(...pts), hi = Math.max(...pts);
                return (
                  <li key={r.symbol} className="crow">
                    <div className="clabel">
                      <b>{r.symbol}</b>
                      <span>{c.side === "down" ? "longs" : "shorts"} {c.side === "down" ? "−" : "+"}{step}% {"·"} {usd(c.usd)}</span>
                    </div>
                    <div className="ctrack">
                      {pts.length === 2 && <i className="bar" style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }} />}
                      {c.volRatio != null && <i className="dot ring" style={{ left: pos(c.volRatio) }} title={`${times(c.volRatio)} of 24h spot volume ${usd(r.vol24)}`} />}
                      {c.flowRatio != null && <i className="dot fill" style={{ left: pos(c.flowRatio) }} title={`${times(c.flowRatio)} of Solana pool 24h volume ${usd(r.dex?.vol24)}`} />}
                    </div>
                    <div className={`cval t-${c.tier}`}>
                      <b>{times(c.volRatio)}</b>
                      <span>{c.flowRatio != null ? `${times(c.flowRatio)} on Solana` : "of 24h volume"}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <p className="foot">
          Orange dots compare the same liquidations with what the token&apos;s top Solana pools traded in 24 hours. It is a stress gauge for Solana-native liquidity, not a mechanism:
          Jupiter Perps liquidations settle against the JLP pool, not against these pools, and Pacifica liquidations hit its order book.
        </p>
      </section>

      <section className="card" id="table">
        <div className="card-head">
          <div>
            <h2 className="serif">{all ? `All ${rows.length} markets` : `Markets with leverage in range`}</h2>
            <p className="dim">{"±"}{step}% move. Every cell comes from the sources named in Method.</p>
          </div>
          <button className="seg-btn on showall" onClick={() => setAll(!all)}>
            {all ? "Show only markets with leverage" : `Show all ${rows.length} markets`}
          </button>
        </div>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Market</th><th>Longs &minus;{step}%</th><th>Shorts +{step}%</th><th className="m">24h spot vol</th><th>% of volume</th>
                <th className="m">Solana pools 24h vol</th><th className="m">Pool TVL</th><th className="m">CPMM floor</th><th className="m">Market cap</th><th className="m">Snapshot cover</th><th className="m">Src</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ r, c }) => {
                const l = r.liq[step];
                return (
                  <tr key={r.symbol}>
                    <td data-l="Market"><b>{r.symbol}</b></td>
                    <td data-l="Longs" className={l.dn.usd >= MIN_FUEL ? "hot" : "faint"}>{l.dn.usd >= 1 ? usd(l.dn.usd) : "–"}</td>
                    <td data-l="Shorts" className={l.up.usd >= MIN_FUEL ? "hot" : "faint"}>{l.up.usd >= 1 ? usd(l.up.usd) : "–"}</td>
                    <td data-l="24h spot vol" className="m">{usd(r.vol24)}</td>
                    <td data-l="% of volume">{c.tier === "none" ? <span className="faint">{"–"}</span> : <span className={`pill t-${c.tier}`}>{times(c.volRatio)} {"·"} {TIER[c.tier]}</span>}</td>
                    <td data-l="Solana pools 24h vol" className="m">{r.dex ? usd(r.dex.vol24) : <span className="faint">no pool</span>}</td>
                    <td data-l="Pool TVL" className="m" title={r.dex ? `${Math.round(r.dex.clmmShare * 100)}% of this TVL sits on Orca, Meteora, Raydium CLMM or PancakeSwap v3 (likely concentrated liquidity)` : undefined}>
                      {r.dex ? <>{usd(r.dex.tvl)}{r.dex.clmmShare >= 0.5 && <span className="clmm">CLMM</span>}</> : <span className="faint">{"–"}</span>}
                    </td>
                    <td data-l="CPMM floor" className="m">{c.floor != null ? usd(c.floor) : <span className="faint">{"–"}</span>}</td>
                    <td data-l="Market cap" className="m">{usd(r.mcap)}</td>
                    <td data-l="Snapshot cover" className="m faint">{r.oiUsd > 0 ? `${Math.min(999, Math.round((r.snapPacUsd / r.oiUsd) * 100))}%` : "–"}</td>
                    <td data-l="Src" className="links m">
                      <a href={r.links.coin} target="_blank" rel="noreferrer">CG</a>
                      {r.links.pools && <a href={r.links.pools} target="_blank" rel="noreferrer">pools</a>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="foot">
          CPMM floor = what a constant-product pool of that TVL could take before price moves {step}%. Pools tagged CLMM (mostly Orca, Meteora, Raydium CLMM) are concentrated-liquidity, so their real depth near price is higher than the floor, often several times.
          Snapshot cover = Pacifica notional in the snapshot divided by Pacifica&apos;s reported open interest; below 100% the figure is a floor. Jupiter Perps positions are read on-chain in full.
        </p>
      </section>
    </>
  );
}
