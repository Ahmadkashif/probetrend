import { addWeeks } from "../engine/days.ts";
import { draft } from "../engine/letter.ts";
import { kindOf, spreadFor } from "../engine/kinds.ts";
import { record } from "../server/audit.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { type Child, type GoalRow, tracks } from "./children.ts";
import { today } from "../server/zone.ts";

type Kid = { name: string; note?: string; finished?: true; checks: { kind: string; goal: number; left: number; scores: number[]; steps?: [weeksAgo: number, "change" | "keep", string][] }[]; letter?: "parents" | "meeting" };

/** Eight made-up children. The last score of each list is from this week, one a week before it. `left` is weeks until the goal date. */
export const KIDS: Kid[] = [
  { name: "Maya", note: "Tuesdays and Thursdays at 4. Likes books about whales.", letter: "meeting", checks: [
    { kind: "reading", goal: 82, left: 12, scores: [41, 47, 38, 44, 49, 40, 46, 43, 51, 45, 48, 44], steps: [[5, "keep", "Looked at the chart. Not clear yet, so we carry on with the same plan."]] },
    { kind: "madeup", goal: 60, left: 12, scores: [22, 29, 26, 31, 35, 30, 39, 41, 38, 46, 44, 49] } ] },
  { name: "Theo", note: "Mondays.", letter: "parents", checks: [
    { kind: "reading", goal: 90, left: 10, scores: [48, 53, 46, 50, 55, 49, 52, 58, 55, 64, 61, 70, 68, 75, 79], steps: [[8, "change", "Two sessions a week in place of one, with ten minutes of reading the same passage three times."]] } ] },
  { name: "Ines", note: "Wednesdays.", checks: [
    { kind: "reading", goal: 75, left: 14, scores: [35, 39, 31, 36, 40, 33, 37, 34, 41, 39, 45, 44], steps: [[3, "change", "Went back to vowel teams with letter tiles before reading aloud."]] } ] },
  { name: "Omar", checks: [
    { kind: "spelling", goal: 54, left: 12, scores: [30, 34, 29, 35, 38, 33, 40, 37] } ] },
  { name: "Priya", note: "Moved from Dana's list in the autumn.", checks: [
    { kind: "percent", goal: 90, left: 6, scores: [62, 70, 66, 75, 73, 82, 79, 86, 91, 93, 97, 98, 99, 99] } ] },
  { name: "Jonah", checks: [
    { kind: "maths", goal: 40, left: 12, scores: [14, 17, 15, 20, 19, 23, 22, 26, 25, 29] },
    { kind: "wordlist", goal: 48, left: 12, scores: [20, 24, 19, 23, 25, 21, 24, 22, 26, 23] } ] },
  { name: "Lucy", note: "Started two weeks ago.", checks: [{ kind: "reading", goal: 60, left: 20, scores: [28, 33] }] },
  { name: "Finn", finished: true, letter: "parents", note: "Finished in the spring term. Back to his class teacher.", checks: [
    { kind: "reading", goal: 70, left: 2, scores: [44, 50, 47, 55, 53, 60, 58, 66, 71, 69, 77, 80, 78, 84, 88] } ] },
];

/** Fills a sample practice. Used by "try it with sample data" and by `npm run seed`. Every name and score is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const user = db().prepare("select u.id, u.name from member m join user u on u.id = m.userId where m.organizationId = ? limit 1").get(id) as { id: string; name: string } | undefined;
  const practice = "Sample Reading Practice", now = today({ id }), past: { day: string; action: string; subject: string; after?: unknown }[] = [];
  const log = (day: string, action: string, subject: string, after?: unknown) => past.push({ day, action, subject, after });
  db().transaction(() => {
    db().prepare("update organization set name = ? where id = ?").run(practice, id);
    for (const k of KIDS) {
      const child = data.insert<Child>("child", { name: k.name, note: k.note ?? "", tutor_id: user?.id ?? null, finished: k.finished ? 1 : 0 });
      const began = addWeeks(now, 1 - Math.max(...k.checks.map((c) => c.scores.length)));
      log(began, "child.added", k.name);
      for (const c of k.checks) {
        const kind = kindOf(c.kind), who = `${k.name}, ${kind.label}`;
        const g = data.insert<GoalRow>("goal", { child_id: child.id, kind: kind.id, label: kind.label, unit: kind.unit, top: kind.top ?? null, spread: spreadFor(kind.id, c.goal), goal: c.goal, goal_day: addWeeks(now, c.left) });
        log(began, "goal.set", who, { goal: c.goal, by: addWeeks(now, c.left) });
        c.scores.forEach((score, i) => { const day = addWeeks(now, i + 1 - c.scores.length); data.insert("score", { goal_id: g.id, day, score }); log(day, "score.added", who, { day, score }); });
        for (const [ago, what, text] of c.steps ?? []) { const day = addWeeks(now, -ago); data.insert("step", { goal_id: g.id, kind: what, day, text, by_name: user?.name ?? "Tutor" }); log(day, what === "change" ? "teaching.changed" : "teaching.kept", who, { day, text }); }
      }
      if (k.letter) { data.insert("letter", { child_id: child.id, kind: k.letter, day: now, body: draft(k.letter, k.name, practice, now, tracks({ data }, child.id, now)) }); log(now, "letter.written", k.name); }
      if (k.finished) log(now, "child.finished", k.name);
    }
    const put = db().prepare("update audit set at = ? where id = (select max(id) from audit where workspace_id = ?)");
    past.sort((a, b) => a.day.localeCompare(b.day)).forEach((e, i) => {
      record({ workspaceId: id, userId: user?.id ?? null, userName: user?.name ?? "Tutor" }, e.action, e.subject, undefined, e.after);
      put.run(e.day === now ? new Date(Date.now() - (past.length - i) * 1000).toISOString() : `${e.day}T15:${String(i % 60).padStart(2, "0")}:00.000Z`, id);
    });
  })();
}
