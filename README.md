# Liquidation Cover

**Can spot absorb Solana perp liquidations?** For every Solana perp market (Jupiter Perps and Pacifica), Liquidation Cover shows how much leveraged notional is force-closed inside a 5%, 10% or 20% move, and sets it against how deep the real spot market is, using the CoinGecko API. Markets are ranked by liquidations as a share of CoinGecko 24h spot volume (the one measure available for all markets); a separate, unranked "Solana lens" compares them with what the token's Solana pools trade. A plain explanation covers why a high ratio means a move can feed on itself.

Built for the Superteam x CoinGecko **Long Tail** hackathon, **Analytics** track. MIT licensed.

Data by [CoinGecko](https://www.coingecko.com/en/api). Shown on every view.

![Hero](shots/1-hero.png)
![Chart](shots/2-chart.png)
![History](shots/3-history.png)

## Demo video

Link TBD (to be added before submission).

Live app: https://liquidation-cover.vercel.app

Repository: https://github.com/plainapitools/liquidation-cover

## What it finds (6 Dec 2026 snapshot)

- Findings below are from the Dec 6-7 snapshots; the live page recomputes them every few minutes, so exact numbers move.
- Leverage on Solana perps is small next to spot. The worst case at a 10% move is SOL at 0.06% of a day's all-venue spot volume.
- On Solana alone it is larger but still modest: a 10% fall in ETH liquidates about $0.9M of Jupiter longs, 0.004% of ETH's daily spot volume but about 3% of what the Solana wETH pools trade in a day. Those pools are mostly concentrated liquidity (Orca, Meteora), so a plain constant-product depth estimate ($119K) is shown only as a floor. Jupiter Perps liquidations settle against the JLP pool, not those pools, so this is a stress gauge, not a mechanism.
- 99% of the liquidation fuel sits in SOL, BTC and ETH; 48 of 52 markets have under $10K inside a 10% move. The thin markets are where the sharpest 90-day falls happened (WLFI fell 60% in one day), but they carry almost no leverage on these venues today.

Numbers move with every snapshot (a few large positions drive them); the live page shows the snapshot time.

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
| `/onchain/networks/solana/tokens/{mint}/pools` | Top Solana pools per token (paired with SOL, USDC, USDT, cbBTC, wETH or wBTC): 24h pool volume, TVL (`reserve_in_usd`) and the DEX of each pool (to tag concentrated-liquidity pools). Also a constant-product depth floor from TVL |
| `/coins/{id}/ohlc?days=90&interval=hourly` | 90 days of hourly candles, to measure the worst fall inside any 24h window per market and compare it with how thin the market is |

The perp symbol to coin id map (`src/lib/markets.ts`) was resolved with `/search` and `/coins/list?include_platform=true`, then checked by price: a market is dropped unless the CoinGecko price is within 12% of the perp mark. Responses are cached 5 to 15 minutes with the Next.js data cache.

## How Solana is used

- **Jupiter Perps positions are Solana accounts.** The Liquidation Wall snapshot decodes every open Jupiter Perps position (SOL, BTC, ETH, over $100) straight from the program's accounts and computes each liquidation price from the on-chain custody parameters. Those make up almost all of the liquidation fuel shown.
- **CoinGecko onchain data for Solana** supplies the pool depth for the Solana-side tokens (wSOL, cbBTC, Wormhole wETH and Solana-native tokens such as JUP, WIF, PUMP, FARTCOIN, TRUMP).
- Pacifica, the other venue, is a Solana perp DEX; its positions come from its public API.

## Built from 1 Dec for Long Tail

Everything in this repository is new and was built from 1 Dec 2026: the cover math (`src/lib/cover.ts`), the CoinGecko data layer, the history analysis, the UI and the method page.

It **reads the Liquidation Wall snapshot as a data source**: [Liquidation Wall](https://liquidation-wall.vercel.app) (a separate project, submitted to the Solana Perps & Prediction Markets hackathon) publishes its position snapshot at `https://raw.githubusercontent.com/plainapitools/liquidation-wall/data/snapshot.json`. This project fetches that file at runtime and reuses none of that project's code or UI. The small `liquidated` function is re-written here. Liquidation Wall uses no CoinGecko data; the spot-cover side here is entirely new.

## Method and limits

Written out in full in the Method section of the page. In short: liquidated notional = size x liquidation price for positions whose liquidation lies inside the move; primary measure = liquidations on the worse side divided by CoinGecko 24h volume; the Solana lens (pool 24h volume, constant-product floor, CLMM tag) is shown but not ranked. The score is a stress gauge, not a forecast. Pacifica positions come from a top-account crawl, so for Pacifica-only markets totals are a floor (the table shows the snapshot cover). Perp liquidations do not sell into spot directly; spot is the yardstick for where the flow is hedged and priced. The 90-day history shows that thin markets fall harder; it cannot show that liquidations caused any fall.

## Layout

```
src/lib/cover.ts        pure math (liquidated, poolCapacity, cover score, swing, spearman)
src/lib/cover.check.ts  assert-based tests, run by `npm run check`
src/lib/data.ts         snapshot + Pacifica marks + CoinGecko calls
src/lib/markets.ts      perp symbol -> CoinGecko id / Solana mint
src/app/                page, chart/table (Explorer), history scatter, /api/cover
CHECKLIST.md            judge checklist written from the listing before coding
```
