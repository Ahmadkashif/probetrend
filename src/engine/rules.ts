import { median } from "./stats.ts";
import type { Check, Plan } from "./trend.ts";

/** The aim line: from the middle of the first three checks to the goal. */
export function aim(checks: Check[], plan: Pick<Plan, "goal" | "goalWeek">) {
  const first = [...checks].sort((a, b) => a.week - b.week).slice(0, 3);
  const w = median(first.map((c) => c.week)), s = median(first.map((c) => c.score));
  const slope = (plan.goal - s) / Math.max(plan.goalWeek - w, 1e-9);
  return { week: w, score: s, slope, at: (x: number) => s + slope * (x - w) };
}

export type Call = "change" | "raise" | "keep";

/** The last `n` checks all under the aim line: change the teaching. All over: raise the goal. */
export function inARow(checks: Check[], plan: Plan, n: 3 | 4): Call {
  const line = aim(checks, plan), last = checks.slice(3).slice(-n);
  if (last.length < n) return "keep";
  if (last.every((c) => c.score < line.at(c.week))) return "change";
  return last.every((c) => c.score > line.at(c.week)) ? "raise" : "keep";
}

/** The middle of the last three checks against the aim line at the latest. */
export function middleOfThree(checks: Check[], plan: Plan): Call {
  const line = aim(checks, plan), last = checks.slice(3).slice(-3);
  if (last.length < 3) return "keep";
  return median(last.map((c) => c.score)) < line.at(last[2].week) ? "change" : "keep";
}

/** An ordinary trend line through every check against the slope of the aim line. */
export function plainTrend(checks: Check[], plan: Plan, least = 6): Call {
  if (checks.length < least) return "keep";
  const n = checks.length, mw = checks.reduce((s, c) => s + c.week, 0) / n, ms = checks.reduce((s, c) => s + c.score, 0) / n;
  const slope = checks.reduce((s, c) => s + (c.week - mw) * (c.score - ms), 0) / checks.reduce((s, c) => s + (c.week - mw) ** 2, 0);
  return slope < aim(checks, plan).slope ? "change" : "keep";
}
