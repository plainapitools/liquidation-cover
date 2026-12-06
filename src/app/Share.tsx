"use client";
import { useState } from "react";

const TEXT = "Liquidation Cover: how much leverage on Solana perps gets force-closed in a 10% move, next to what CoinGecko says spot can absorb.";

export default function Share() {
  const [done, setDone] = useState(false);
  const x = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(TEXT)}&url=${encodeURIComponent(location.href)}`, "_blank", "noopener");
  const copy = async () => { await navigator.clipboard.writeText(location.href).catch(() => {}); setDone(true); setTimeout(() => setDone(false), 1500); };
  return (
    <span className="share">
      <button onClick={x} aria-label="Share on X">Share on X</button>
      <button onClick={copy}>{done ? "Copied" : "Copy link"}</button>
    </span>
  );
}
