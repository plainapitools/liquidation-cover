import { build, hasKey } from "@/lib/data";

export const dynamic = "force-dynamic";

const sources = {
  positions: "Liquidation Wall snapshot (Pacifica + Jupiter Perps on Solana)",
  marks: "https://api.pacifica.fi/api/v1/info/prices",
  spot: "CoinGecko /coins/markets",
  pools: "CoinGecko /onchain/networks/solana/tokens/{mint}/pools",
  history: "CoinGecko /coins/{id}/ohlc?days=90&interval=hourly",
};

/** The full report as JSON: every number on the page, with the sources it came from. */
export async function GET() {
  if (!hasKey()) return Response.json({ error: "COINGECKO_PRO_KEY not set" }, { status: 503 });
  try {
    return Response.json({ sources, ...(await build()) });
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
