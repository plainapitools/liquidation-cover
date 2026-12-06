# Liquidation Cover

**Can spot absorb Solana perp liquidations?** For every Solana perp market (Jupiter Perps and Pacifica), Liquidation Cover shows how much leveraged notional is force-closed inside a 5%, 10% or 20% move, and sets it against how deep the real spot market is, using the CoinGecko API. Markets are ranked by a cascade score, with a plain explanation of why a high score means a move can feed on itself.

Built for the Superteam x CoinGecko **Long Tail** hackathon, **Analytics** track. MIT licensed.

Data by [CoinGecko](https://www.coingecko.com/en/api). Shown on every view.

![Hero](shots/1-hero.png)
![Chart](shots/2-chart.png)
![History](shots/3-history.png)

## What it finds (6 Dec 2026 snapshot)

- A 10% fall in ETH force-closes about $941K of leveraged longs on Solana perps. The Solana pools that trade ETH can take about $119K before price moves 10%: 7.9x. BTC is 5.9x and SOL 3.0x.
- Against 24h spot volume on every venue, the same liquidations are at most 0.06% (SOL). The wider market has room; the Solana pools do not.
- 99% of the liquidation fuel sits in SOL, BTC and ETH. 47 of 52 markets have under $10K inside a 10% move. The thin markets are where the sharpest 90-day falls happened (WLFI fell 60% in one day), but they carry almost no leverage on these venues today.

Numbers move with every refresh; the live page is the source of truth.

## Setup

```bash
npm install
cp .env.example .env.local   # then set COINGECKO_PRO_KEY
npm run dev                  # http://localhost:3000
npm run check                # ratio math tests
npm run build
```

`.env.example`:

```
COINGECKO_PRO_KEY=      # CoinGecko paid/Analyst key (pro-api.coingecko.com)
COINGECKO_DEMO_KEY=     # optional, demo key instead (slow: ~100 calls per refresh)
SNAPSHOT_URL=           # optional, override the position snapshot
```

No key is committed. Without a key the app shows a setup screen and no data. `/api/cover` returns every number on the page as JSON.

## How Coingecko API is used

CoinGecko is the denominator of the whole product. Without it there is no "cover".

| Endpoint | Used for |
|---|---|
| `/coins/markets` | 24h spot volume and market cap per coin (all venues), and the spot price used to verify each perp-to-coin mapping |
| `/onchain/networks/solana/tokens/{mint}/pools` | Top Solana pools per token: TVL (`reserve_in_usd`) of pools paired with SOL, USDC, USDT, cbBTC, wETH or wBTC. Converted to how much USD the pools can take before price moves 5/10/20% (constant-product estimate) |
| `/coins/{id}/ohlc?days=90&interval=hourly` | 90 days of hourly candles, to measure the worst fall inside any 24h window per market and compare it with how thin the market is |

The perp symbol to coin id map (`src/lib/markets.ts`) was resolved with `/search` and `/coins/list?include_platform=true`, then checked by price: a market is dropped unless the CoinGecko price is within 12% of the perp mark. Responses are cached 5 to 15 minutes with the Next.js data cache.

## How Solana is used

- **Jupiter Perps positions are Solana accounts.** The Liquidation Wall snapshot decodes every open Jupiter Perps position (SOL, BTC, ETH, over $100) straight from the program's accounts and computes each liquidation price from the on-chain custody parameters. Those make up almost all of the liquidation fuel shown.
- **CoinGecko onchain data for Solana** supplies the pool depth for the Solana-side tokens (wSOL, cbBTC, Wormhole wETH and Solana-native tokens such as JUP, WIF, PUMP, FARTCOIN, TRUMP).
- Pacifica, the other venue, is a Solana perp DEX; its positions come from its public API.

## Built from 1 Dec for Long Tail

Everything in this repository is new and was built from 1 Dec 2026: the cover and cascade-score math (`src/lib/cover.ts`), the CoinGecko data layer, the history analysis, the UI and the method page.

It **reads the Liquidation Wall snapshot as a data source**: [Liquidation Wall](https://liquidation-wall.vercel.app) (a separate project, submitted to the Solana Perps & Prediction Markets hackathon) publishes its position snapshot at `https://raw.githubusercontent.com/plainapitools/liquidation-wall/data/snapshot.json`. This project fetches that file at runtime and reuses none of that project's code or UI. The small `liquidated` function is re-written here. Liquidation Wall uses no CoinGecko data; the spot-cover side here is entirely new.

## Method and limits

Written out in full in the Method section of the page. In short: liquidated notional = size x liquidation price for positions whose liquidation lies inside the move; score = liquidations on the worse side divided by spot cover (Solana pool capacity when the token has Solana pools, otherwise 24h volume, which is looser). The score is a stress gauge, not a forecast. Pacifica positions come from a top-account crawl, so for Pacifica-only markets totals are a floor (the table shows the snapshot cover). Perp liquidations do not sell into spot directly; spot is the yardstick for where the flow is hedged and priced. The 90-day history shows that thin markets fall harder; it cannot show that liquidations caused any fall.

## Layout

```
src/lib/cover.ts        pure math (liquidated, poolCapacity, cover score, swing, spearman)
src/lib/cover.check.ts  assert-based tests, run by `npm run check`
src/lib/data.ts         snapshot + Pacifica marks + CoinGecko calls
src/lib/markets.ts      perp symbol -> CoinGecko id / Solana mint
src/app/                page, chart/table (Explorer), history scatter, /api/cover
CHECKLIST.md            judge checklist written from the listing before coding
```
