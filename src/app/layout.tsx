import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Inter({ subsets: ["latin"], variable: "--sans", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://liquidation-cover.vercel.app"),
  title: "Liquidation Cover: can spot absorb Solana perp liquidations?",
  description: "For every Solana perp market: how much leverage is force-closed in a 5%, 10% or 20% move, against what CoinGecko says spot and Solana pools can absorb.",
};
export const viewport: Viewport = { themeColor: "#0b0c0e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
