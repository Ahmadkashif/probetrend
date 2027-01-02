import { addWeeks, sayDay, weeksBetween } from "./days.ts";
import { inARow } from "./rules.ts";
import { median } from "./stats.ts";
import { read, SETTINGS, type Check, type Plan, type Reading } from "./trend.ts";

export type Goal = { kind: string; label: string; unit: string; top: number | null; spread: number; goal: number; goal_day: string };
/** `sure`: somebody has said that an unlikely score is right. */
export type Score = { day: string; score: number; sure?: number };
export type Step = { kind: "change" | "keep"; day: string; text: string };
export type Judged = {
  /** "past": the goal date has gone by. "reached": the child's level is at the goal with room to spare. */
  state: "none" | "early" | "unclear" | "on course" | "change" | "reached" | "past";
  reading: Reading | null; checks: Check[]; plan: Plan | null; first: string | null; last: Score | null;
  head: string; text: string;
  /** What the rules in the handbooks say, for a school that uses them. */
  rules: { three: string; four: string } | null;
  arrives: string | null;
  /** Scores that can hardly be right. They don't count until somebody says so. */
  doubts: Score[];
  /** Why "on course" was held back: no recent check, or little recent growth. */
  why: "old" | "slowed" | null;
  /** The last check is more than four weeks back, whatever the answer. */
  old: boolean;
};
/** A check older than this many weeks says too little about now. */
export const FRESH = 4;

const SAY = { change: "change", raise: "raise the goal", keep: "carry on" } as const;
export const one = (n: number) => { const r = Math.round(n * 10) / 10; return (Object.is(r, -0) ? 0 : r).toString(); };
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** Chances are shown in tens, because that is how well we know them. */
export const chanceText = (p: number) => (p < 0.05 ? "under 1 in 20" : p > 0.95 ? "over 19 in 20" : `about ${Math.max(1, Math.min(9, Math.round(p * 10)))} in 10`);

/**
 * Scores that no child can have jumped to, such as 530 for 53. Each one is held against the middle of the five nearest checks.
 * With fewer than three others to go by, only a score far past the goal is asked about.
 */
export function doubtful(given: Score[], goal: Pick<Goal, "goal" | "spread">): Score[] {
  const at = given.map((s) => {
    const near = given.filter((o) => o !== s).map((o) => ({ o, far: Math.abs(weeksBetween(o.day, s.day)) })).sort((a, b) => a.far - b.far).slice(0, 5);
    return near.length < 3 ? null : { middle: median(near.map((n) => n.o.score)), far: median(near.map((n) => n.far)) };
  });
  const jumps = given.flatMap((s, i) => { const a = at[i]; return a ? [Math.abs(s.score - a.middle)] : []; }), usual = Math.max(goal.spread, jumps.length ? 1.5 * median(jumps) : 0);
  return given.filter((s, i) => {
    const a = at[i]; if (s.sure) return false;
    if (!a) return s.score > goal.goal + 5 * goal.spread;
    const off = Math.abs(s.score - a.middle), grown = 0.25 * goal.spread * a.far, [lo, hi] = [Math.min(s.score, a.middle), Math.max(s.score, a.middle)];
    return off > 5 * usual + grown || (hi > 3 * lo && off > 2.5 * usual);
  });
}

export function judge(goal: Goal, given: Score[], steps: Step[], today: string): Judged {
  const doubts = doubtful(given, goal), ask = doubts.map((d) => `${one(d.score)} on ${sayDay(d.day)} is not counted until you say it is right.`).join(" ");
  const j = judged(goal, given.filter((s) => !doubts.includes(s)), steps, today);
  return doubts.length ? { ...j, doubts, text: j.state === "none" ? ask : `${j.text} ${ask}` } : j;
}
function judged(goal: Goal, given: Score[], steps: Step[], today: string): Judged {
  const scores = [...given].sort((a, b) => a.day.localeCompare(b.day)), none = { doubts: [], why: null, old: false, reading: null, checks: [], plan: null, first: null, last: null, rules: null, arrives: null };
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
  const gone = weeksBetween(last.day, today), base = { doubts: [], why: null, old: gone > FRESH, reading: r, checks, plan, first, last, rules };
  const when = r.arrives === null ? null : addWeeks(first, r.arrives), late = when ? Math.round(weeksBetween(goal.goal_day, when)) : null;
  const around = when && sayDay(when, when.slice(0, 4) !== goal.goal_day.slice(0, 4));
  const arrives = when === null ? "The goal is not in sight at this rate." : late! <= 0 ? `At this rate the goal is reached around ${around}.` : `At this rate the goal is reached around ${around}, ${plural(late!, "week")} late.`;
  const chance = chanceText(r.chance), wait = r.more === null ? "It may not be clear before the goal date." : `About ${plural(r.more, "more weekly check")} should settle it.`;

  if (goal.goal_day < today && last.day <= today) {
    const near = now.middle >= goal.goal;
    return { ...base, arrives: null, state: "past", head: near ? "Goal reached" : "The goal date has passed", text: `${near ? "The line is at the goal or over it" : `The line ends at ${one(now.middle)}, and the goal was ${one(goal.goal)}`}. Set the next goal to go on.` };
  }
  if (r.used >= SETTINGS.least && now.middle - now.error >= goal.goal) return { ...base, arrives: null, state: "reached", head: "Goal reached", text: `The line is at ${one(now.middle)}, over the goal of ${one(goal.goal)}. Set a higher goal, or check less often.` };
  const old = gone > FRESH ? `The last check was on ${sayDay(last.day)}, ${plural(Math.floor(gone), "week")} ago.` : "", also = old && ` ${old}`;
  if (r.verdict === "early") {
    const need = SETTINGS.least - r.used;
    return { ...base, arrives: null, state: "early", head: "Too early to say", text: `${changes.length ? `${plural(r.used, "check")} since the teaching changed.` : `${plural(r.used, "check")} so far.`} ${plural(need, "more check")} before we say anything.${also}` };
  }
  if (r.verdict === "change") return { ...base, arrives, state: "change", head: "Change something", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. ${arrives}${also}` };
  if (old && (r.verdict === "on course" || r.slowed)) return { ...base, arrives: null, why: "old", state: "unclear", head: "Not clear yet", text: `${old} Check again before you count on the goal.` };
  if (r.slowed) return { ...base, arrives: null, why: "slowed", state: "unclear", head: "Not clear yet", text: `All ${r.used} checks together point to the goal, but growth over the last ${SETTINGS.recent} looks slower: about ${one(r.growth)} a week. See what the next checks show.` };
  if (r.verdict === "on course") return { ...base, arrives, state: "on course", head: "On course", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. Keep going.` };
  return { ...base, arrives, state: "unclear", head: "Not clear yet", text: `The chance of reaching ${one(goal.goal)} by ${sayDay(goal.goal_day)} is ${chance}. ${wait}${also}` };
}
