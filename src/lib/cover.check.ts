import assert from "node:assert/strict";
import { liquidated, cover, poolCapacity, ratio, tier, swing, spearman, type Pos, type Candle } from "./cover.ts";

const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

// liquidated: longs liquidate on falls, shorts on rises, only if liq is on the correct side of mark
const ps: Pos[] = [
  { symbol: "X", side: "long", size: 10, liq: 95 },                      // -5%   -> 950
  { symbol: "X", side: "long", size: 10, liq: 85, venue: "jupiter" },    // -15%  -> 850
  { symbol: "X", side: "short", size: 10, liq: 104 },                    // +4%   -> 1040
  { symbol: "X", side: "short", size: 10, liq: 120 },                    // +20%  -> 1200
  { symbol: "X", side: "long", size: 10, liq: null },                    // never liquidates
  { symbol: "X", side: "long", size: 10, liq: 105 },                     // stale: liq above mark for a long
  { symbol: "Y", side: "long", size: 10, liq: 99 },                      // other market
];
let r = liquidated(ps, "X", 100, -10);
close(r.usd, 950); assert.equal(r.count, 1);
r = liquidated(ps, "X", 100, -20);
close(r.usd, 950 + 850); close(r.jupiter, 850); close(r.pacifica, 950);
close(liquidated(ps, "X", 100, 5).usd, 1040);
close(liquidated(ps, "X", 100, 25).usd, 1040 + 1200);
assert.equal(liquidated(ps, "X", 100, 1).usd, 0);

// poolCapacity: CPMM with tvl 2000 -> x=y=1000 (USD). Selling to -10%: price p'=0.9p => y' = y*sqrt(.9)
close(poolCapacity(2000, -10), 1000 * (1 / Math.sqrt(0.9) - 1));
close(poolCapacity(2000, 10), 1000 * (Math.sqrt(1.1) - 1));
// round trip: after selling dx the pool price must be exactly -10%
{ const x = 1000, dx = poolCapacity(2000, -10); close((x / (x + dx)) ** 2, 0.9); }
assert.ok(poolCapacity(2000, -10) < poolCapacity(2000, -20));
assert.equal(poolCapacity(2000, -100), Infinity);

// ratio / tier: missing denominators never become 0 or Infinity
assert.equal(ratio(100, 0), null); assert.equal(ratio(100, null), null); close(ratio(50, 200)!, 0.25);
assert.equal(tier(5000, 0.9), "none"); assert.equal(tier(50000, null), "none");
assert.equal(tier(50000, 1), "extreme"); assert.equal(tier(50000, 0.3), "high");
assert.equal(tier(50000, 0.06), "elevated"); assert.equal(tier(50000, 0.001), "low");

// cover: worse side, primary = all-venue volume, Solana lens separate, nothing invented
{
  const liq = { dn: { usd: 400_000 }, up: { usd: 100_000 } };
  const c = cover(liq, 10, 40_000_000, { tvl: 20_000_000, vol24: 8_000_000 });
  assert.equal(c.side, "down"); close(c.volRatio!, 0.01); close(c.flowRatio!, 0.05);
  close(c.floor!, poolCapacity(20_000_000, -10)); close(c.floorRatio!, 400_000 / c.floor!);
  assert.equal(c.tier, "low"); // tier follows the volume ratio only (1%)
  const v = cover(liq, 10, 40_000_000, null);
  assert.equal(v.flowRatio, null); assert.equal(v.floor, null); assert.equal(v.floorRatio, null); close(v.volRatio!, 0.01);
  const n = cover(liq, 10, null, null);
  assert.equal(n.volRatio, null); assert.equal(n.tier, "none");
  assert.equal(cover({ dn: { usd: 0 }, up: { usd: 0 } }, 5, 1e6, { tvl: 1e6, vol24: 1e6 }).tier, "none");
  assert.equal(cover({ dn: { usd: 100 }, up: { usd: 5e6 } }, 5, 1e6, null).side, "up");
  assert.equal(cover(liq, 10, 1_000_000, { tvl: 1e6, vol24: 0 }).flowRatio, null); // zero pool volume is unknown, not infinite
}

// swing: hourly candles [t,o,h,l,c]; peak 120 at i=1, trough 90 at i=3 within 24h => -25%; rise from 90 to 120? no, peak came first
const cs: Candle[] = [[0, 100, 100, 100, 100], [1, 100, 120, 100, 120], [2, 120, 120, 100, 100], [3, 100, 100, 90, 90]];
const s = swing(cs, 24); close(s.drop, (90 / 120 - 1) * 100); close(s.rise, 20);
// window limit: with 1h window only intra-candle moves count
const s1 = swing(cs, 1); close(s1.drop, (100 / 120 - 1) * 100); close(s1.rise, 20);

// spearman
close(spearman([1, 2, 3, 4], [10, 20, 30, 40])!, 1);
close(spearman([1, 2, 3, 4], [40, 30, 20, 10])!, -1);
close(spearman([1, 2, 3, 4, 5], [1, 100, 2, 3, 4])!, 0.4); // monotone-rank based, outlier does not dominate
assert.equal(spearman([1, 1, 1], [1, 2, 3]), null); assert.equal(spearman([1, 2], [1, 2]), null);

console.log("cover.check ok");
