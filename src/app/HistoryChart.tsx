"use client";
import { useState } from "react";
import type { Row } from "@/lib/data";
import { MIN_FUEL } from "@/lib/cover";
import { usd } from "@/lib/fmt";

const W = 720, H = 360, L = 52, R = 16, T = 16, B = 44;
const XLO = 6, XHI = 11; // log10 of 24h spot volume: $1M .. $100B
const XT = [6, 7, 8, 9, 10, 11];
const xl = (e: number) => usd(10 ** e, 0).replace(".00", "");

/** Each dot is one market: how thin it trades today (x) against its worst 24h fall in the last 90 days (y). Pure SVG; hover, focus or tap a dot for its tooltip. */
export default function HistoryChart({ rows }: { rows: Row[] }) {
  const [tip, setTip] = useState<string | null>(null);
  const pts = rows.filter((r) => r.hist && r.vol24).map((r) => ({
    s: r.symbol, x: Math.log10(r.vol24!), y: -r.hist!.drop, fuel: Math.max(r.liq[10].dn.usd, r.liq[10].up.usd) >= MIN_FUEL, vol: r.vol24!,
  }));
  const ymax = Math.ceil(Math.max(...pts.map((p) => p.y)) / 10) * 10 + 10;
  const X = (v: number) => L + ((v - XLO) / (XHI - XLO)) * (W - L - R);
  const Y = (v: number) => H - B - (v / ymax) * (H - B - T);
  const labelled = new Set([...pts].sort((a, b) => b.y - a.y).slice(0, 3).map((p) => p.s));
  for (const p of pts) if (p.fuel || ["BTC", "ETH", "SOL"].includes(p.s)) labelled.add(p.s);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Worst 24-hour fall in 90 days against 24-hour spot volume, one dot per market" className="scatter">
      {Array.from({ length: ymax / 10 + 1 }, (_, i) => i * 10).map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="sg" />
          <text x={L - 8} y={Y(v) + 4} textAnchor="end" className="st">{v}%</text>
        </g>
      ))}
      {XT.map((e) => (
        <g key={e}>
          <line x1={X(e)} x2={X(e)} y1={T} y2={H - B} className="sg" />
          <text x={X(e)} y={H - B + 20} textAnchor="middle" className="st">{xl(e)}</text>
        </g>
      ))}
      <text x={L} y={H - 6} className="sl">thin  {"←"}  24h spot volume, log scale (CoinGecko)  {"→"}  deep</text>
      <text x={L} y={11} className="sl">worst fall inside any 24h window, last 90 days</text>
      {pts.map((p) => (
        <g key={p.s}>
          <circle cx={X(p.x)} cy={Y(p.y)} r={p.fuel ? 5.5 : 4} className={p.fuel ? "pf" : "pn"} tabIndex={0} role="img" aria-label={`${p.s}: worst 24h fall ${p.y.toFixed(0)}%, 24h spot volume ${usd(p.vol)}`}
            onMouseEnter={() => setTip(p.s)} onMouseLeave={() => setTip(null)} onFocus={() => setTip(p.s)} onBlur={() => setTip(null)} onClick={() => setTip(p.s)}>
            <title>{`${p.s}: worst 24h fall ${p.y.toFixed(0)}%, 24h spot volume ${usd(p.vol)}`}</title>
          </circle>
          {labelled.has(p.s) && <text x={X(p.x) + 8} y={Y(p.y) + 4} className="sn">{p.s}</text>}
        </g>
      ))}
      {pts.filter((p) => p.s === tip).map((p) => {
        const w = 190, x = Math.min(Math.max(X(p.x) - w / 2, 2), W - w - 2), y = Y(p.y) > 70 ? Y(p.y) - 56 : Y(p.y) + 14;
        return (
          <g key="tip" pointerEvents="none">
            <rect x={x} y={y} width={w} height={44} rx={6} className="tipbox" />
            <text x={x + 10} y={y + 18} className="sn">{p.s}: fell {p.y.toFixed(0)}% in 24h</text>
            <text x={x + 10} y={y + 35} className="sl">spot volume {usd(p.vol)}</text>
          </g>
        );
      })}
    </svg>
  );
}
