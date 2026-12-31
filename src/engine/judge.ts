import { addWeeks, sayDay, weeksBetween } from "./days.ts";
import { inARow } from "./rules.ts";
import { read, SETTINGS, type Check, type Plan, type Reading } from "./trend.ts";

export type Goal = { kind: string; label: string; unit: string; top: number | null; spread: number; goal: number; goal_day: string };
export type Score = { day: string; score: number };
export type Step = { kind: "change" | "keep"; day: string; text: string };
export type Judged = {
  /** "past": the goal date has gone by. "reached": the child's level is at the goal with room to spare. */
  state: "none" | "early" | "unclear" | "on course" | "change" | "reached" | "past";
  reading: Reading | null; checks: Check[]; plan: Plan | null; first: string | null; last: Score | null;
  head: string; text: string;
  /** What the rules in the handbooks say, for a school that uses them. */
  rules: { three: string; four: string } | null;
  arrives: string | null;
};

const SAY = { change: "change", raise: "raise the goal", keep: "carry on" } as const;
export const one = (n: number) => { const r = Math.round(n * 10) / 10; return (Object.is(r, -0) ? 0 : r).toString(); };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** Chances are shown in tens, because that is how well we know them. */
export const chanceText = (p: number) => (p < 0.05 ? "under 1 in 20" : p > 0.95 ? "over 19 in 20" : `about ${Math.max(1, Math.min(9, Math.round(p * 10)))} in 10`);

export function judge(goal: Goal, given: Score[], steps: Step[], today: string): Judged {
  const scores = [...given].sort((a, b) => a.day.localeCompare(b.day)), none = { reading: null, checks: [], plan: null, first: null, last: null, rules: null, arrives: null };
  if (!scores.length) return { ...none, state: "none", head: "No scores yet", text: "Type in the first score. The first answer comes after six checks." };
  const first = scores[0].day, last = scores[scores.length - 1];
  const checks = scores.map((s) => ({ week: weeksBetween(first, s.day), score: s.score }));
  // A change before the first score has nothing to bend.
  const changes = [...new Set(steps.filter((s) => s.kind === "change").map((s) => weeksBetween(first, s.day)).filter((w) => w > 0 && w <= checks[checks.length - 1].week + 60))];
  const plan: Plan = { goal: goal.goal, goalWeek: Math.max(weeksBetween(first, goal.goal_day), 1 / 7), changes, spread: goal.spread };
  const r = read(checks, plan)!, now = r.fit.at(checks[checks.length - 1].week);
  const since = changes.length ? Math.max(...changes) : 0, tail = changes.length ? checks.filter((c) => c.week > since).map((c) => ({ ...c, week: c.week - since })) : checks;
  const part = { ...plan, goalWeek: plan.goalWeek - since };
  const rules = tail.length ? { three: SAY[inARow(tail, part, 3)], four: SAY[inARow(tail, part, 4)] } : null;
  const base = { reading: r, checks, plan, first, last, rules };
  const when = r.arrives.middle === null ? null : addWeeks(first, r.arrives.middle), late = when ? Math.round(weeksBetween(goal.goal_day, when)) : null;
  const arrives = when === null ? "The goal is not in sight at this rate." : late! <= 0 ? `At this rate the goal is reached around ${sayDay(when)}.` : `At this rate the goal is reached around ${sayDay(when)}, ${plural(late!, "week")} late.`;
  const chance = chanceText(r.chance), wait = r.more === null ? "It may not be clear before the goal date." : `About ${plural(r.more, "more weekly check")} should settle it.`;

  if (goal.goal_day < today && last.day <= today) {
    const near = now.middle >= goal.goal;
    return { ...base, arrives: null, state: "past", head: near ? "Goal reached" : "The goal date has passed", text: `${near ? "The line is at the goal or over it" : `The line ends at ${one(now.middle)}, and the goal was ${one(goal.goal)}`}. Set the next goal to go on.` };
  }
  if (r.used >= SETTINGS.least && now.middle - now.error >= goal.goal) return { ...base, arrives: null, state: "reached", head: "Goal reached", text: `The line is at ${one(now.middle)}, over the goal of ${one(goal.goal)}. Set a higher goal, or check less often.` };
  if (r.verdict === "early") {
    const need = SETTINGS.least - r.used;
    return { ...base, arrives: null, state: "early", head: "Too early to say", text: `${changes.length ? `${plural(r.used, "check")} since the teaching changed.` : `${plural(r.used, "check")} so far.`} ${plural(need, "more check")} before we say anything.` };
  }
  if (r.verdict === "change") return { ...base, arrives, state: "change", head: "Change something", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. ${arrives}` };
  if (r.verdict === "on course") return { ...base, arrives, state: "on course", head: "On course", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. Keep going.` };
  return { ...base, arrives, state: "unclear", head: "Not clear yet", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. ${wait}` };
}
