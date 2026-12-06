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
const TIER: Record<Tier, string> = { none: "No fuel", low: "Covered", elevated: "Watch", high: "Strained", extreme: "Exceeds depth" };

const key = (o: { c: { usd: number; score: number | null } }) => (o.c.usd >= MIN_FUEL ? (o.c.score ?? 0) : -1);

export default function Explorer({ rows }: { rows: Row[] }) {
  const [step, setStep] = useState<Step>(10);
  const scored = useMemo(
    () => rows.map((r) => ({ r, c: cover(r.liq[step], step, r.vol24, r.dex?.tvl ?? null) }))
      .sort((a, b) => key(b) - key(a) || (b.r.vol24 ?? 0) - (a.r.vol24 ?? 0)),
    [rows, step],
  );
  const fuel = scored.filter((o) => o.c.usd >= MIN_FUEL);

  return (
    <>
      <section className="card" id="chart">
        <div className="card-head">
          <div>
            <h2 className="serif">Forced selling against what spot can take</h2>
            <p className="dim">Markets with at least $10K of positions liquidated inside the move. Sorted by cascade score.</p>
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
          <span><i className="dot fill" /> vs what the token&apos;s Solana pools can absorb</span>
          <span><i className="dot ring" /> vs 24h spot volume, all venues</span>
          <span><i className="mark" /> 100% = liquidations equal what spot can take</span>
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
                const pts = [c.volRatio, c.dexRatio].filter((x): x is number => x != null);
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
                      {c.dexRatio != null && <i className={`dot fill t-${c.tier}`} style={{ left: pos(c.dexRatio) }} title={`${times(c.dexRatio)} of Solana pool capacity ${usd(c.cap)}`} />}
                    </div>
                    <div className={`cval t-${c.tier}`}>
                      <b>{times(c.score)}</b>
                      <span>{c.basis === "pool" ? "of Solana pools" : "of 24h volume"}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        <p className="foot">
          Solana-pool capacity is the USD that top Solana pools (CoinGecko onchain) can take before price moves {step}%, as a constant-product estimate.
          Tokens without a Solana pool are scored on CoinGecko 24h volume only, which is a looser test.
        </p>
      </section>

      <section className="card" id="table">
        <div className="card-head">
          <div>
            <h2 className="serif">All {rows.length} markets</h2>
            <p className="dim">{"±"}{step}% move. Every cell comes from the sources named in Method.</p>
          </div>
        </div>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Market</th><th>Longs &minus;{step}%</th><th>Shorts +{step}%</th><th>24h spot vol</th><th>Market cap</th>
                <th>Solana pool TVL</th><th>Pool capacity</th><th>Score</th><th>Snapshot cover</th><th>Src</th>
              </tr>
            </thead>
            <tbody>
              {scored.map(({ r, c }) => {
                const l = r.liq[step];
                return (
                  <tr key={r.symbol}>
                    <td><b>{r.symbol}</b></td>
                    <td className={l.dn.usd >= MIN_FUEL ? "hot" : "faint"}>{l.dn.usd >= 1 ? usd(l.dn.usd) : "–"}</td>
                    <td className={l.up.usd >= MIN_FUEL ? "hot" : "faint"}>{l.up.usd >= 1 ? usd(l.up.usd) : "–"}</td>
                    <td>{usd(r.vol24)}</td>
                    <td>{usd(r.mcap)}</td>
                    <td>{r.dex ? usd(r.dex.tvl) : <span className="faint">no pool</span>}</td>
                    <td>{c.cap != null ? usd(c.cap) : <span className="faint">{"–"}</span>}</td>
                    <td>{c.tier === "none" ? <span className="faint">{"–"}</span> : <span className={`pill t-${c.tier}`}>{times(c.score)} {"·"} {TIER[c.tier]}</span>}</td>
                    <td className="faint">{r.oiUsd > 0 ? `${Math.min(999, Math.round((r.snapPacUsd / r.oiUsd) * 100))}%` : "–"}</td>
                    <td className="links">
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
          Snapshot cover = Pacifica notional present in the position snapshot divided by Pacifica&apos;s reported open interest. Below 100% the liquidation figure is a floor.
          Jupiter Perps positions (SOL, BTC, ETH) are read on-chain in full.
        </p>
      </section>
    </>
  );
}
