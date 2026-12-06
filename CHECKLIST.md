# Judge checklist (written before coding)

Source: live listing text, fetched 2026-12-06 from
https://superteam.fun/api/listings/details/long-tail-analytics-data-and-media-with-coingecko-data
(Long Tail, Analytics track, deadline 2026-12-15 23:59 UTC).

## Judging criteria (verbatim headings from "What judges look for")
1. Usefulness: a real problem for a specific user. Would someone use it next week?
2. Coingecko data at work: the data drives the product, and it is used well.
3. Execution: works end to end, a judge can run it from the README.
4. Solana integration: meaningful use of Solana (onchain data, wallets, payments, programs, Actions, Blinks).
5. Design and demo: clear UX and a clear 3-minute story.
Track lens: "is the insight original and accurate, and would people share it?"  Track bar: "insight. Show what the numbers mean, not just the numbers."

## Hard eligibility (fail = out)
- [ ] Built during the hackathon (from 1 Dec). Existing project only with a new, clearly separate feature, which the README describes.
- [ ] One project, one track (Analytics only; not the same project as Bag Check / Liq Alarm).
- [ ] CoinGecko API data is a CORE part of the product (not a mention).
- [ ] Uses Solana: Solana onchain data (Jupiter Perps positions read from Solana accounts, CoinGecko onchain Solana pools).
- [ ] No API key committed. No fabricated results. (grep "CG-" before every commit; .env.local gitignored.)

## What to submit
- [ ] Live app link (Vercel; main session deploys).
- [ ] Public GitHub repo (main session creates).
- [ ] Demo video <= 3 min (main session).
- [ ] README: setup steps, .env.example (no real keys), "How Coingecko API is used", "How Solana is used", 2-4 screenshots, what was built from 1 Dec (and that it reads the Liquidation Wall snapshot as a data source).
- [ ] CoinGecko attribution wherever its data is shown (attribution guide: https://brand.coingecko.com/resources/attribution-guide). Visible "Data by CoinGecko" link on every view.

## Not considered (avoid)
- Mentions Coingecko without meaningful API use.
- Template/starter/Builder Kit recipe with a new skin (so: own idea, own math, not the rwa-analytics recipe).
- Slides/mock-ups without a working build.
- Leaked keys, fabricated results.

## How a judge will actually test it (my reading)
1. Opens live URL on desktop and phone: does it load fast, look finished, say in one screen what it is and the top finding.
2. Checks one number against the source (CoinGecko coin page / the snapshot). So: every figure shows its source and timestamp.
3. Reads README, tries `npm i && npm run dev` with their own CoinGecko key in .env.local.
4. Asks: is the insight true? So: method section, caveats, no overclaiming (ratio is a stress indicator, not a forecast).
5. Asks: would anyone share it? So: one clear headline finding + shareable ranked chart.

## Self-test plan for this build
- Every row: liquidation notional (snapshot) / CoinGecko 24h volume / CoinGecko onchain pool depth, each with a source link.
- Ratio math covered by `npm run check`.
- Mapping from perp symbol to CoinGecko id verified by price match (+-12%) against the perp mark.
- History panel shows its correlation honestly, including if weak.
