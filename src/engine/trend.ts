import { dot, inverse, median, tAt, tBelow, times } from "./stats.ts";

/** One check: the day it was given, counted in weeks from the first check, and the score. */
export type Check = { week: number; score: number };
export type Plan = {
  goal: number;
  /** Weeks from the first check to the goal date. */
  goalWeek: number;
  /** Weeks when the teaching was changed. */
  changes: number[];
  /** How far one score usually sits from the child's true level, before we have seen this child. */
  spread: number;
};
export type Settings = { least: number; short: number; reach: number; growthSpread: number; changedSpread: number; trust: number };

/** Chosen on the practice set in study/, then tried once on the test set. */
export const SETTINGS: Settings = {
  /** Checks needed since the teaching last changed, before anything is said. */
  least: 6,
  /** Say "change" when the chance of reaching the goal is under this. */
  short: 0.15,
  /** Say "on course" when it is over this. */
  reach: 0.85,
  /** How widely growth differs between children, as a share of `spread` per week. */
  growthSpread: 0.08,
  /** The same after the teaching has changed. Wider, because growth under new teaching is less well known. */
  changedSpread: 0.2,
  /** How many checks' worth of trust to put in the usual spread. */
  trust: 6,
};

export type Fit = {
  /** The line's middle and its standard error at a week. */
  at: (week: number) => { middle: number; error: number };
  /** Growth a week since the last change in teaching, and its standard error. */
  growth: number; growthError: number;
  df: number; spread: number;
  /** What the errors would be with `more` weekly checks after `last`. */
  later: (last: number, more: number, week: number) => number;
};

/** A straight line that may bend each time the teaching changes, fitted with a mild starting guess. */
export function fit(checks: Check[], plan: Plan, set = SETTINGS): Fit {
  const bends = plan.changes.filter((c) => c > 0).sort((a, b) => a - b);
  const row = (w: number) => {
    const edges = [0, ...bends, Infinity], r = [1];
    for (let i = 0; i + 1 < edges.length; i++) r.push(Math.max(0, Math.min(w, edges[i + 1]) - edges[i]));
    // Before the first check the line keeps its first slope.
    if (w < 0) r[1] = w;
    return r;
  };
  const start = median(checks.slice(0, 3).map((c) => c.score));
  // Neutral guess: the child is growing just fast enough. It pulls neither way.
  const needed = (plan.goal - start) / Math.max(plan.goalWeek, 1);
  const guess = [start, ...Array(bends.length + 1).fill(needed)];
  const trust = [1 / 100, 1 / set.growthSpread ** 2, ...bends.map(() => 1 / set.changedSpread ** 2)];
  const rows = checks.map((c) => row(c.week));
  const info = trust.map((t, i) => trust.map((_, j) => (i === j ? t : 0) + rows.reduce((s, r) => s + r[i] * r[j], 0)));
  const cov = inverse(info);
  const mid = times(cov, trust.map((t, i) => t * guess[i] + rows.reduce((s, r, k) => s + r[i] * checks[k].score, 0)));
  const df = set.trust + checks.length;
  const miss = checks.reduce((s, c, k) => s + (c.score - dot(rows[k], mid)) ** 2, 0) + trust.reduce((s, t, i) => s + t * (mid[i] - guess[i]) ** 2, 0);
  const spread = Math.sqrt((set.trust * plan.spread ** 2 + miss) / df);
  const last = mid.length - 1;
  const error = (c: number[][], r: number[]) => spread * Math.sqrt(dot(r, times(c, r)));
  return {
    at: (w) => { const r = row(w); return { middle: dot(r, mid), error: error(cov, r) }; },
    growth: mid[last], growthError: spread * Math.sqrt(cov[last][last]), df, spread,
    later: (from, more, w) => {
      const i2 = info.map((r) => [...r]);
      for (let k = 1; k <= more; k++) { const r = row(from + k); r.forEach((x, i) => r.forEach((y, j) => { i2[i][j] += x * y; })); }
      return error(inverse(i2), row(w));
    },
  };
}

/** Chance that the true level is at the goal or over it on the goal date, if growth goes on as it is. */
export function chanceOf(f: Fit, plan: Plan) { const end = f.at(plan.goalWeek); return 1 - tBelow((plan.goal - end.middle) / end.error, f.df); }

export type Verdict = "early" | "unclear" | "on course" | "change";
export type Reading = {
  verdict: Verdict;
  /** Chance that the child's true level reaches the goal by the goal date, at the present growth. */
  chance: number;
  /** Checks since the teaching last changed. */
  used: number;
  /** About how many more weekly checks until it can be judged. Null when that is after the goal date. */
  more: number | null;
  /** Weeks from the first check until the goal is reached at this growth: middle and the 80% range. Null means not in sight. */
  arrives: { middle: number | null; early: number | null; late: number | null };
  growth: number; growthLow: number; growthHigh: number; needed: number;
  fit: Fit;
};

export function read(all: Check[], plan: Plan, set = SETTINGS): Reading | null {
  const checks = [...all].sort((a, b) => a.week - b.week);
  if (!checks.length) return null;
  const f = fit(checks, plan, set), now = checks[checks.length - 1].week;
  const from = Math.max(0, ...plan.changes);
  // A check on the day of a change was still taught the old way.
  const used = plan.changes.length ? checks.filter((c) => c.week > from).length : checks.length;
  const end = f.at(plan.goalWeek), chance = chanceOf(f, plan);
  const verdict: Verdict = used < set.least ? "early" : chance < set.short ? "change" : chance > set.reach ? "on course" : "unclear";

  let more: number | null = null;
  if (verdict === "early" || verdict === "unclear") {
    const left = Math.floor(plan.goalWeek - now), need = Math.max(1, set.least - used);
    // The next scores could fall either way. Find how many it takes until an answer is as likely as not.
    // The 0.6: a child's chance of having crossed a line at some week by then is higher than the chance of being over it exactly then.
    const far = end.middle - plan.goal, low = tAt(set.short, f.df), high = tAt(set.reach, f.df);
    for (let k = need; k <= left; k++) {
      const then = f.later(now, k, plan.goalWeek), moves = Math.sqrt(Math.max(end.error ** 2 - then ** 2, 1e-9));
      const settled = tBelow((far - high * then) / moves, f.df) + tBelow((low * then - far) / moves, f.df);
      if (settled > 0.5 * 0.6) { more = k; break; }
    }
  }
  const t = tAt(0.9, f.df);
  const cross = (side: number) => {
    for (let w = now; w <= now + 260; w += 0.25) { const v = f.at(w); if (v.middle + side * t * v.error >= plan.goal) return w; }
    return null;
  };
  const here = f.at(now);
  return {
    verdict, chance, used, more, fit: f,
    arrives: { middle: cross(0), early: cross(1), late: cross(-1) },
    growth: f.growth, growthLow: f.growth - t * f.growthError, growthHigh: f.growth + t * f.growthError,
    needed: (plan.goal - here.middle) / Math.max(plan.goalWeek - now, 1e-9),
  };
}
