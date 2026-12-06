export const usd = (n: number | null | undefined, d = 2) => {
  if (n == null || !isFinite(n)) return "n/a";
  const a = Math.abs(n);
  if (a >= 1e12) return `$${(n / 1e12).toFixed(d)}T`;
  if (a >= 1e9) return `$${(n / 1e9).toFixed(d)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(d)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(a >= 1e5 ? 0 : 1)}K`;
  return `$${n.toFixed(0)}`;
};
/** Ratio as a multiple when >= 1 ("7.3x"), else as a percent with enough digits to be non-zero. */
export const times = (r: number | null) => {
  if (r == null) return "n/a";
  if (r >= 1) return `${r >= 10 ? r.toFixed(0) : r.toFixed(1)}x`;
  const p = r * 100;
  return `${p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= 0.01 ? p.toFixed(2) : p.toPrecision(1)}%`;
};
export const utc = (ms: number) => new Date(ms).toISOString().replace("T", " ").slice(0, 16) + " UTC";
