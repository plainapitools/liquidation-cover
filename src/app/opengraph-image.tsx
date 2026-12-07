import { ImageResponse } from "next/og";
import { build, hasKey } from "@/lib/data";
import { cover } from "@/lib/cover";
import { times, usd } from "@/lib/fmt";

export const alt = "Liquidation Cover";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image() {
  let line = "How much Solana perp leverage is force-closed in a move, next to what spot can absorb.";
  let sub = "";
  if (hasKey()) {
    try {
      const rep = await build();
      const top = rep.rows.map((r) => ({ r, c: cover(r.liq[10], 10, r.vol24, r.dex) })).filter((o) => o.c.usd >= 10_000)
        .sort((a, b) => b.c.usd - a.c.usd)[0];
      if (top) {
        line = `A 10% ${top.c.side === "down" ? "fall" : "rise"} in ${top.r.symbol} liquidates ${usd(top.c.usd)} on Solana perps.`;
        sub = `${times(top.c.volRatio)} of a day's spot volume. ${top.c.flowRatio != null ? `${times(top.c.flowRatio)} of what its Solana pools trade.` : ""}`;
      }
    } catch { /* fall back to the generic line */ }
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b0c0e", color: "#ecedf0", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, color: "#ff5a36" }}>Liquidation Cover</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 68, lineHeight: 1.1, display: "flex" }}>{line}</div>
          <div style={{ fontSize: 34, color: "#9a9ea8", marginTop: 28, display: "flex" }}>{sub}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#8dc647" }}>Data by CoinGecko</div>
      </div>
    ),
    size,
  );
}
