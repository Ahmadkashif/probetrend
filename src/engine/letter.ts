import { sayDay } from "./days.ts";
import { chanceText, one, type Goal, type Judged, type Score, type Step } from "./judge.ts";

export type Part = { goal: Goal; judged: Judged; scores: Score[]; steps: Step[] };

/** How a letter puts each answer. Written to be read by a parent, so no word that needs a course in statistics. */
function verdict(name: string, p: Part): string {
  const { goal: g, judged: j } = p, by = `${one(g.goal)} by ${sayDay(g.goal_day)}`;
  switch (j.state) {
    case "none": return "We have not taken this check yet.";
    case "early": return "It is too early to say how this is going. Single scores jump up and down, so we wait for at least six checks.";
    case "unclear": if (j.why === "old") return `The last check was on ${sayDay(j.last!.day)}, so we can't say now whether ${name} will reach ${by}. We will check again.`;
      if (j.why === "slowed") return `${name} has grown more slowly in the last checks, so we can't say yet whether ${name} will reach ${by}. We are carrying on and checking each week.`;
      return `The scores do not yet show whether ${name} will reach ${by}. We are carrying on and checking each week.`;
    case "on course": return `${name} is on course to reach ${by}.`;
    case "change": return `At the present rate ${name} is not likely to reach ${by}, so the teaching needs to change.`;
    case "reached": return `${name} has reached the goal of ${one(g.goal)}. We will set a new one.`;
    case "past": return j.head === "Goal reached" ? `${name} reached the goal of ${one(g.goal)}.` : `The date for this goal has passed. The goal was ${one(g.goal)} and ${name} is now at about ${one(j.reading!.fit.at(j.checks[j.checks.length - 1].week).middle)}. We will set the next one together.`;
  }
}
const growth = (j: Judged, g: Goal) => {
  const r = j.reading!, way = r.growth >= 0 ? "gain" : "loss";
  return `The line through the scores shows a ${way} of about ${one(Math.abs(r.growth))} a week${j.plan!.changes.length ? " since the teaching last changed" : ""}. The score is ${g.unit}.`;
};

/** A first draft. The tutor edits it. Every number comes from the same sums as the chart. */
export function draft(kind: "parents" | "meeting", child: string, practice: string, today: string, parts: Part[]): string {
  // A score that is still in question stays out of letters.
  const used = parts.map((p) => ({ ...p, scores: p.scores.filter((s) => !p.judged.doubts.includes(s)) })).filter((p) => p.scores.length), out: string[] = [];
  if (kind === "parents") {
    out.push(`How ${child} is getting on`, `${sayDay(today, true)}`);
    if (!used.length) out.push(`We have not taken any checks with ${child} yet. We will write again when we have.`);
    else out.push(`We give ${child} a short check most weeks. One score says little, because everyone has good and bad days. The line through many scores says much more.`);
    for (const p of used) {
      const last = p.scores[p.scores.length - 1];
      const some = [p.goal.label, `${verdict(child, p)}`, `${child} has taken this check ${p.scores.length === 1 ? "once" : `${p.scores.length} times`}. The first score was ${one(p.scores[0].score)}${p.scores.length > 1 ? ` and the latest, on ${sayDay(last.day)}, was ${one(last.score)}` : ""}.${p.judged.reading!.used >= 6 ? ` ${growth(p.judged, p.goal)}` : ` The score is ${p.goal.unit}.`}`];
      for (const s of p.steps.filter((s) => s.kind === "change")) some.push(`On ${sayDay(s.day)} we changed the teaching: ${s.text}`);
      out.push(some.join("\n"));
    }
    out.push("Please ask us about anything here.", practice);
  } else {
    out.push(`Progress summary for ${child}`, `Prepared by ${practice}, ${sayDay(today, true)}`);
    if (!used.length) out.push("No checks have been taken yet.");
    for (const p of used) {
      const { goal: g, judged: j, scores } = p, r = j.reading!, last = scores[scores.length - 1];
      const some = [g.label,
        `Measured in: ${g.unit}. Goal: ${one(g.goal)} by ${sayDay(g.goal_day, true)}.`,
        `Checks: ${scores.length}, from ${sayDay(scores[0].day, true)} to ${sayDay(last.day, true)}. First score ${one(scores[0].score)}, latest ${one(last.score)}.`,
        `Finding: ${j.head}.${["unclear", "on course", "change"].includes(j.state) && !j.why ? ` Chance of reaching the goal: ${chanceText(r.chance)}.` : ""}${j.arrives ? ` ${j.arrives}` : ""}${j.why ? ` ${j.text}` : ""}`];
      if (r.used >= 6) some.push(`Growth${j.why === "slowed" ? " lately" : ""}: ${one(r.growth)} a week, likely between ${one(r.growthLow)} and ${one(r.growthHigh)}.${["reached", "past"].includes(j.state) ? "" : ` Growth needed from here: ${one(r.needed)} a week.`}`);
      if (j.rules && j.checks.length >= 6) some.push(`Common rules, for comparison: three in a row says ${j.rules.three}, four in a row says ${j.rules.four}.`);
      for (const s of p.steps) some.push(`${sayDay(s.day, true)}: ${s.kind === "change" ? "teaching changed" : "reviewed and kept"}. ${s.text}`);
      out.push(some.join("\n"));
    }
    out.push("How this was worked out: a straight line through the scores, bending where the teaching changed, with an allowance for how much single scores jump about. The chance assumes growth goes on at the present rate.");
  }
  return out.join("\n\n");
}
