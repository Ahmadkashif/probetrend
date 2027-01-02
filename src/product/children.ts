import { z } from "zod";
import { isDay } from "../engine/days.ts";
import { doubtful, type Goal, judge, type Judged, type Score, type Step } from "../engine/judge.ts";
import { KINDS, kindOf, spreadFor } from "../engine/kinds.ts";
import type { Line } from "../engine/sheet.ts";
import { db } from "../server/db.ts";
import { notFound, Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import type { Workspace } from "../server/workspace.ts";
import { today } from "../server/zone.ts";

export type Child = { id: string; name: string; note: string; tutor_id: string | null; finished: number; created_at: string };
export type GoalRow = Goal & { id: string; child_id: string; created_at: string };
export type ScoreRow = Score & { id: string; goal_id: string };
export type StepRow = Step & { id: string; goal_id: string; by_name: string };
export type LetterRow = { id: string; child_id: string; kind: "parents" | "meeting"; day: string; body: string; created_at: string };
export type Track = { goal: GoalRow; scores: ScoreRow[]; steps: StepRow[]; judged: Judged };

/** Nobody can write down a day that has not come yet where they are. */
export function notAhead(ws: { id: string }, day: string) { if (day > today(ws)) throw new Oops(400, "That date is in the future"); }

const Day = z.string().refine(isDay, "Choose a date");
const Past = Day.refine((d) => d >= "2000-01-01", "That date is too long ago");
const Points = z.number("Type a number").min(0, "Can't be under 0").max(10_000, "That number is too big");
export const NewChild = z.object({ name: z.string().trim().min(1, "Type a first name or nickname").max(60), note: z.string().trim().max(500).default(""), tutor_id: z.string().max(60).nullish() });
export const ChildChange = NewChild.partial().extend({ finished: z.boolean().optional() });
export const NewGoal = z.object({
  child_id: z.string(), kind: z.enum(KINDS.map((k) => k.id) as [string, ...string[]]),
  label: z.string().trim().max(60).default(""), unit: z.string().trim().max(60).default(""), top: Points.positive().nullish(),
  goal: Points.positive("The goal must be over 0"), goal_day: Day,
  /** The first score, so that a new goal has somewhere to start. */
  start: Points.nullish(), start_day: Past.nullish(),
});
export const GoalChange = z.object({ goal: Points.positive("The goal must be over 0"), goal_day: Day });
export const NewScores = z.object({ day: Past, scores: z.array(z.object({ goal_id: z.string(), score: Points })).min(1, "Type at least one score").max(500) });
export const ScoreChange = z.object({ day: Past, score: Points, /** The tutor says that an unlikely score is right. */ sure: z.boolean().optional() });
export const NewStep = z.object({ goal_id: z.string(), kind: z.enum(["change", "keep"]), day: Past, text: z.string().trim().min(1, "Write a line about it").max(500) });
export const NewLetter = z.object({ child_id: z.string(), kind: z.enum(["parents", "meeting"]) });
export const LetterChange = z.object({ body: z.string().trim().min(1, "The letter is empty").max(20_000) });

/** Owners see every child. Tutors see only the children given to them. */
export const canSee = (ws: Workspace, c: Child) => ws.role === "owner" || c.tutor_id === ws.userId;
export function childOf(ws: Workspace, id: string): Child {
  const c = ws.data.find<Child>("child", id);
  if (!c || !canSee(ws, c)) throw notFound("That child");
  return c;
}
export const childrenOf = (ws: Workspace) => ws.data.list<Child>("child", { order: "name", limit: 5000 }).filter((c) => canSee(ws, c)).sort((a, b) => a.name.localeCompare(b.name));
export function goalOf(ws: Workspace, id: string): GoalRow & { child: Child } {
  const g = ws.data.find<GoalRow>("goal", id);
  if (!g) throw notFound("That check");
  return { ...g, child: childOf(ws, g.child_id) };
}
/** The goal and child behind a score or a step. */
export function under(ws: Workspace, table: "score" | "step", id: string) {
  const row = ws.data.find<ScoreRow & StepRow>(table, id);
  if (!row) throw notFound(table === "score" ? "That score" : "That note");
  return { row, goal: goalOf(ws, row.goal_id) };
}
export function letterOf(ws: Workspace, id: string) {
  const letter = ws.data.find<LetterRow>("letter", id);
  if (!letter) throw notFound("That letter");
  return { letter, child: childOf(ws, letter.child_id) };
}

export function tracks(ws: Pick<Workspace, "data">, childId: string, day: string): Track[] {
  return ws.data.list<GoalRow>("goal", { where: { child_id: childId } }).map((goal) => {
    const scores = ws.data.list<ScoreRow>("score", { where: { goal_id: goal.id }, order: "day" }), steps = ws.data.list<StepRow>("step", { where: { goal_id: goal.id }, order: "day" });
    return { goal, scores, steps, judged: judge(goal, scores, steps, day) };
  });
}

export function tutorsOf(ws: Workspace) {
  return db().prepare("select u.id, u.name from member m join user u on u.id = m.userId where m.organizationId = ? order by u.name").all(ws.id) as { id: string; name: string }[];
}
/** Only an owner may give a child to somebody. A tutor's new child is their own. */
export function tutorFor(ws: Workspace, given: string | null | undefined) {
  if (ws.role !== "owner") return ws.userId;
  if (!given) return null;
  if (!tutorsOf(ws).some((t) => t.id === given)) throw new Oops(400, "That person is not in this practice.");
  return given;
}

export function checkScore(goal: Goal, score: number) {
  if (goal.top !== null && score > goal.top) throw new Oops(400, `The top score for ${goal.label} is ${goal.top}.`);
}
export function putScore(ws: Pick<Workspace, "data">, goal: GoalRow, day: string, score: number): "new" | "same" | { was: number } {
  checkScore(goal, score);
  const old = ws.data.list<ScoreRow>("score", { where: { goal_id: goal.id, day } })[0];
  if (!old) { ws.data.insert("score", { goal_id: goal.id, day, score }); return "new"; }
  if (old.score === score) return "same";
  ws.data.update("score", old.id, { score, sure: 0 });
  return { was: old.score };
}

/** Fills in what a kind of check already knows. */
export function goalFrom(given: z.infer<typeof NewGoal>) {
  const k = kindOf(given.kind), own = k.id === "own";
  const label = given.label || (own ? "" : k.label), unit = own ? given.unit : k.unit, top = own || k.id === "spelling" ? (given.top ?? null) : (k.top ?? null);
  if (!label) throw new Oops(400, "Give the check a name.");
  if (!unit) throw new Oops(400, "Say what one point is, such as words right.");
  if (top !== null && given.goal > top) throw new Oops(400, `The goal can't be over the top score of ${top}.`);
  return { kind: k.id, label, unit, top, goal: given.goal, goal_day: given.goal_day, spread: spreadFor(k.id, given.goal) };
}

const low = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export type Plan = { ready: { row: number; goal_id: string; child: string; check: string; day: string; score: number; was: number | null; /** Hard to believe next to the others. It is saved, and asked about. */ far: boolean }[]; same: number; faults: { row: number; text: string }[] };
/** Finds the child and check for each line. Children and goals must exist, because a score without a goal can't be judged. */
export function matchSheet(ws: Workspace, lines: Line[]): Plan {
  const out: Plan = { ready: [], same: 0, faults: [] }, last = today(ws), seen = new Set<string>();
  const kids = childrenOf(ws).filter((c) => !c.finished), goals = new Map(kids.map((c) => [c.id, ws.data.list<GoalRow>("goal", { where: { child_id: c.id } })]));
  for (const l of lines) {
    const fault = (text: string) => out.faults.push({ row: l.row, text }), found = kids.filter((c) => low(c.name) === low(l.child));
    if (!found.length) { fault(`There is no child called ${l.child}. Add them first.`); continue; }
    if (found.length > 1) { fault(`There is more than one ${l.child}. Give one a different name first.`); continue; }
    const mine = goals.get(found[0].id)!, hit = l.check ? mine.filter((g) => low(g.label) === low(l.check)) : mine;
    if (!hit.length) { fault(l.check ? `${l.child} has no check called ${l.check}. Set a goal for it first.` : `${l.child} has no goal yet.`); continue; }
    if (hit.length > 1) { fault(l.check ? `${l.child} has two checks called ${l.check}.` : `${l.child} has more than one check. Add a column called check.`); continue; }
    const g = hit[0], key = `${g.id} ${l.day}`;
    if (l.day > last || l.day < "2000-01-01") { fault(`${l.day} is not a day that has been.`); continue; }
    if (g.top !== null && l.score > g.top) { fault(`The top score for ${g.label} is ${g.top}.`); continue; }
    if (l.score > 10_000) { fault("That score is too big."); continue; }
    if (seen.has(key)) { fault(`${l.child} has two scores for ${g.label} on ${l.day}.`); continue; }
    seen.add(key);
    const old = ws.data.list<ScoreRow>("score", { where: { goal_id: g.id, day: l.day } })[0];
    if (old?.score === l.score) { out.same++; continue; }
    out.ready.push({ row: l.row, goal_id: g.id, child: found[0].name, check: g.label, day: l.day, score: l.score, was: old?.score ?? null, far: false });
  }
  for (const id of new Set(out.ready.map((r) => r.goal_id))) {
    const coming = out.ready.filter((r) => r.goal_id === id), g = [...goals.values()].flat().find((x) => x.id === id)!, kept = ws.data.list<ScoreRow>("score", { where: { goal_id: id } }).filter((s) => !coming.some((r) => r.day === s.day));
    const far = new Set<unknown>(doubtful([...kept, ...coming], g)); for (const r of coming) r.far = far.has(r);
  }
  return out;
}

export function addChild(ws: Workspace, given: z.infer<typeof NewChild>) {
  assertRoom(ws.id, "children");
  const child = ws.data.insert<Child>("child", { name: given.name, note: given.note, tutor_id: tutorFor(ws, given.tutor_id) });
  ws.record("child.added", child.name);
  return child;
}

/**
 * Deletes a child and takes them out of the history too: the lines stay, without the name, scores or notes.
 * History lines carry a name, not an id, so names shared with another child are left alone.
 */
export function removeChild(ws: Workspace, child: Child) {
  db().transaction(() => {
    const names = new Set([child.name]), renamed = db().prepare("select before, after from audit where workspace_id = ? and action = 'child.changed' and before is not null order by id desc").all(ws.id) as { before: string; after: string }[];
    for (const r of renamed) { const was = JSON.parse(r.before) as Child, now = JSON.parse(r.after) as Child; if (names.has(now.name)) names.add(was.name); }
    ws.data.remove("child", child.id);
    for (const other of ws.data.list<Child>("child", { limit: 5000 })) names.delete(other.name);
    const clean = db().prepare("update audit set subject = 'a deleted child', before = null, after = null where workspace_id = ? and (subject = ? or substr(subject, 1, length(?) + 2) = ? || ', ')");
    for (const n of names) clean.run(ws.id, n, n, n);
    ws.record("child.deleted", "a deleted child");
  })();
}
