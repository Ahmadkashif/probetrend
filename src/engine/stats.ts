/** Small statistics toolbox. No dependencies. */
export type Matrix = number[][];

export function lnGamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953];
  let y = x, s = 1.000000000190015;
  for (const k of c) s += k / ++y;
  const t = x + 5.5;
  return (x + 0.5) * Math.log(t) - t + Math.log((2.5066282746310005 * s) / x);
}

/** The regularised incomplete beta function, by its continued fraction. */
function beta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - beta(b, a, 1 - x);
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x)) / a;
  const safe = (v: number) => (Math.abs(v) < 1e-300 ? 1e-300 : v);
  let c = 1, d = 1 / safe(1 - ((a + b) * x) / (a + 1)), f = d;
  for (let m = 1; m < 300; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / safe(1 + even * d); c = safe(1 + even / c); f *= d * c;
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / safe(1 + odd * d); c = safe(1 + odd / c);
    const step = d * c; f *= step;
    if (Math.abs(step - 1) < 1e-12) break;
  }
  return front * f;
}

/** Chance that a Student t value with `df` degrees of freedom is below `t`. */
export function tBelow(t: number, df: number): number {
  const tail = beta(df / 2, 0.5, df / (df + t * t)) / 2;
  return t > 0 ? 1 - tail : tail;
}

/** The t value with share `p` below it. */
export function tAt(p: number, df: number): number {
  let lo = -200, hi = 200;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (tBelow(m, df) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** Inverse of a small symmetric positive matrix. */
export function inverse(a: Matrix): Matrix {
  const n = a.length, m = a.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    const d = m[i][i];
    for (let j = 0; j < 2 * n; j++) m[i][j] /= d;
    for (let r = 0; r < n; r++) if (r !== i) { const f = m[r][i]; if (f) for (let j = 0; j < 2 * n; j++) m[r][j] -= f * m[i][j]; }
  }
  return m.map((r) => r.slice(n));
}

export const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
export const times = (a: Matrix, b: number[]) => a.map((r) => dot(r, b));
export const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
