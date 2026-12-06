# JUDGE_1: Liquidation Cover (Analytics track)

Criteria used (live listing, long-tail-analytics-data-and-media-with-coingecko-data): Usefulness, CoinGecko data at work, Execution, Solana integration, Design and demo. Track lens: "is the insight original and accurate, and would people share it?"

## Scores
| Criterion | /10 | Note |
|---|---|---|
| Usefulness | 6 | Specific audience (perp/LP risk watchers) but "next week" use is weak: only 3 of 52 markets have real fuel; the rest of the table is dashes. |
| CoinGecko at work | 8 | /coins/markets, onchain pools, OHLC all drive the numbers; every row links CG + GeckoTerminal. Prices verified. |
| Execution | 8 | Build clean, runs from README, /api/cover returns all numbers, key not committed, 5-min cache, unit checks. No live link tested. |
| Solana integration | 7 | Jupiter Perps positions decoded from Solana accounts (via the other project's snapshot) + CG onchain Solana pools. Cover side itself is not onchain-read. |
| Design and demo | 8 | Premium dark look, strong headline, clear story. Mobile works. |
| Insight originality and accuracy (track lens) | 5 | Original framing, but the headline number is built on a weak method (below). |
| **Total** | **42/60 (7.0/10 avg)** | |

**Design score: 8/10.** Serif headline, orange-on-black accent, one sharp lollipop chart, "Data by CoinGecko" pill, no horizontal scroll at 400px (checked, scrollWidth 400). Below Dune/Artemis/Kaiko on depth: only one real chart, a 52-row table that is mostly "–", no time series, no share/export button, no tooltips seen. Mobile: the 11-column table needs sideways scroll and the mobile chart drops the "longs -10% / $941K" sublabels.

## What I checked (verified vs believed)
Verified:
- CoinGecko live prices vs page: ETH 1423.89 (page 1431 mark / 1431 cg), SOL 60.98 vs 60.97, BTC 45894 vs 46267 (cache drift, fine). 24h vol ETH $20.94B vs $21.68B, SOL $5.09B vs $5.35B, BTC $53.7B vs $54.4B, mcap ETH $174.1B vs $175.4B. All match within normal drift.
- ETH pool TVL $4.40M: CG onchain wETH pools (wETH/SOL Orca 3.40M, + others filtered by quote list) are consistent with it.
- Arithmetic: poolCapacity(4.40M, -10%) = 2.2M x (1/sqrt(0.9) - 1) = $119K. Correct for a constant-product pool. 941K/119K = 7.9x. Correct.
- Snapshot ETH longs liquidated within -10%: I recomputed $748K from the current snapshot (49 positions; top three are $193K, $146K, $105K). The page shows $941K from the older snapshot (snapshotAt is about 50 min older than the file now). Different timestamps, not a bug, but the headline moves ~20% per refresh and is driven by 3 to 5 positions.
- No "CG-" key in any git commit or tracked file. Only in gitignored .env.local.

Not verified: the live Vercel URL, the demo video.

## Method: is "pool capacity" sensible and honestly labelled?
Labelling: honest. Method section and chart footnote both say "constant-product estimate" and "cautious". Good.
Definition: weak, and the headline over-states it.
1. The biggest ETH pool (Orca wETH/SOL, $3.4M TVL) is a concentrated-liquidity pool with $25.9M 24h volume, 7.6x its TVL in a day. A constant-product model ignores that CL pools put most liquidity near price. Real 10% depth there is likely several times $119K, so "7.9x" could be near or below 1x. The README's "cautious" wording is accurate, but the hero sentence "The Solana pools that trade it can take $119K" states it as fact.
2. Wormhole wETH on Solana is a tiny fraction of ETH spot (about $21.7B/day elsewhere). Jupiter Perps ETH positions settle against JLP, not those pools, so the causal link "liquidation -> Solana pool" is not shown. The README admits this under Limits, but the hero does not.
3. The page itself says the pool score and the volume score "are not directly comparable", yet they share one ranked axis and one colour scale.
4. Count of markets: "47 of 52 under $10K" and "99% in SOL, BTC, ETH" means the "ranking of 52 markets" is really 3 markets. Headline stat 0.06% of volume is the honest, reassuring number; the scary 7.9x is the soft one.
5. Tier thresholds (5/25/100%) are arbitrary, stated as such.

## Insight
Real and shareable framing (leverage vs depth, one number). Non-obvious finding is thin: "ETH liquidation wall is bigger than the wETH pools on Solana" is partly an artifact of comparing a $1M perp wall to a bridged-token pool. The 90-day scatter (Spearman -0.58, thin markets fall harder) is true but expected, and the page correctly says it proves no causality. Good honesty, modest insight.

## Misleading or over-stated claims
- Hero: "The Solana pools that trade it can take $119K" and "7.9x the pool capacity" imply a cascade risk the data does not show; CL depth is ignored and Jupiter liquidations do not sell into those pools.
- "Exceeds depth" red pill on BTC/ETH/SOL is the same overreach.
- README "Markets are ranked by a cascade score" while the page admits the score is only meaningful for 3 markets.
- Not misleading: snapshot-cover caveat, "floor" wording, "not a forecast".

## Ranked must-fixes (cheapest concrete fix each)
1. Soften the hero: change to "...Solana pools that trade it hold about $119K of constant-product depth for a 10% move (an estimate; Orca concentrated pools are deeper)." One string edit in page.tsx.
2. Add a CL sanity bound: show pool 24h volume next to capacity (CG already returns it as dex.vol24; ETH pools trade about $30M/day) and a second line "vs daily DEX volume". Cheap, and it shows the 7.9x is a stress, not a fact.
3. Lead with the honest pairing: put "0.06% of all-venue volume" and "7.9x of Solana pools" in the same sentence in the hero, with the second explained as "Solana-only liquidity". The caveat exists in the second paragraph; move it up.
4. Collapse the 47 empty rows by default (show "Markets with fuel" first, a "show all 52" toggle), and make the mobile table card-style or hide low-value columns. Fixes both clarity and mobile.
5. Add a share-ready asset: an og:image of the headline and a "Copy link/Share on X" button; add a tooltip or footnote on the scatter showing which dots are orange. Also fix the two-time-stamp mismatch by showing "snapshot taken HH:MM UTC" in the hero so the $941K is checkable against the file.

## Bottom line
Execution, CoinGecko use and design are strong (8/10 area). The weak point is the headline claim's method: a constant-product estimate on a bridged-token pool, presented as a fact in the hero. Fix the wording and add the volume cross-check and this becomes a solid analytics entry. As is: total 42/60, design 8/10.
