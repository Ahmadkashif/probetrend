import { expect, test } from "vitest";
import { GROWTH, KINDS } from "@/engine/kinds";
import { db } from "@/server/db";
import { Browser, join, signUp } from "./helpers";
import { childWithCheck } from "./isolation-cases";

const n = (table: string, ws: string) => (db().prepare(`select count(*) n from "${table}" where workspace_id = ?`).get(ws) as { n: number }).n;
const error = async (r: Response) => [r.status, (await r.json()).error];
const day = (w: number) => new Date(Date.parse("2026-09-04") + w * 7 * 86400_000).toISOString().slice(0, 10);

test("a tutor sees only their own children, everywhere", async () => {
  const o = await signUp(), t = await join(o), a = await childWithCheck(o, "Maya"), mine = await childWithCheck(t, "Theo");
  expect((await t.ok("GET", "/api/children")).children.map((c: { name: string }) => c.name)).toEqual(["Theo"]);
  expect((await o.ok("GET", "/api/children")).children).toHaveLength(2);
  const { step } = await o.ok("POST", "/api/steps", { goal_id: a.goal.id, kind: "change", day: day(1), text: "x" }), { letter } = await o.ok("POST", "/api/letters", { child_id: a.child.id, kind: "parents" });
  for (const [m, path, body] of [
    ["GET", `/api/children/${a.child.id}`], ["PATCH", `/api/children/${a.child.id}`, { name: "x" }], ["DELETE", `/api/children/${a.child.id}`],
    ["PATCH", `/api/goals/${a.goal.id}`, { goal: 1, goal_day: day(30) }], ["DELETE", `/api/goals/${a.goal.id}`], ["DELETE", `/api/scores/${a.detail.checks[0].scores[0].id}`], ["PATCH", `/api/scores/${a.detail.checks[0].scores[0].id}`, { day: day(0), score: 1 }],
    ["DELETE", `/api/steps/${step.id}`], ["PATCH", `/api/letters/${letter.id}`, { body: "x" }], ["DELETE", `/api/letters/${letter.id}`],
    ["POST", "/api/goals", { child_id: a.child.id, kind: "maths", goal: 5, goal_day: day(30) }], ["POST", "/api/steps", { goal_id: a.goal.id, kind: "keep", day: day(1), text: "x" }], ["POST", "/api/letters", { child_id: a.child.id, kind: "meeting" }],
    ["POST", "/api/scores", { day: day(1), scores: [{ goal_id: mine.goal.id, score: 5 }, { goal_id: a.goal.id, score: 5 }] }],
  ] as const) expect([m, path, (await t.call(m, path, body)).status]).toEqual([m, path, 404]);
  expect((await o.ok("GET", `/api/children/${a.child.id}`)).checks[0].scores).toHaveLength(1);
  // The whole set of scores was refused, so Theo's was not saved either.
  expect((await t.ok("GET", `/api/children/${mine.child.id}`)).checks[0].scores).toHaveLength(1);
  expect((await t.ok("POST", "/api/import", { text: `child,date,score\nMaya,${day(2)},50` })).faults[0].text).toContain("no child called Maya");
  expect((await t.get("/api/workspace/export")).status).toBe(403);
});

test("an owner gives a child to a tutor, a tutor can't, and nobody outside can be chosen", async () => {
  const o = await signUp(), t = await join(o), stranger = await signUp(), { child } = await o.ok("POST", "/api/children", { name: "Maya" });
  await o.ok("PATCH", `/api/children/${child.id}`, { tutor_id: t.userId });
  expect((await t.ok("GET", "/api/children")).children).toHaveLength(1);
  expect((await t.ok("PATCH", `/api/children/${child.id}`, { tutor_id: null })).child.tutor_id).toBe(t.userId);
  expect(await error(await o.call("PATCH", `/api/children/${child.id}`, { tutor_id: stranger.userId }))).toEqual([400, "That person is not in this practice."]);
  await o.ok("PATCH", `/api/children/${child.id}`, { tutor_id: null });
  expect((await t.ok("GET", "/api/children")).children).toHaveLength(0);
});

test.each(KINDS.map((k) => k.id))("a %s check goes from goal to answer to letter", async (kind) => {
  const p = await signUp(), own = kind === "own" ? { label: "Letter names", unit: "letters named" } : {};
  const { child, goal } = await childWithCheck(p, "Maya", { kind, ...own });
  for (let w = 1; w < 12; w++) await p.ok("POST", "/api/scores", { day: day(w), scores: [{ goal_id: goal.id, score: 40 + (w % 3) * 2 }] });
  const { checks } = await p.ok("GET", `/api/children/${child.id}`);
  expect(checks[0].scores).toHaveLength(12);
  expect(checks[0].answer.state).toBe("change");
  const { letter } = await p.ok("POST", "/api/letters", { child_id: child.id, kind: "parents" });
  expect(letter.body).toContain("Maya is not likely to reach 80");
  expect(letter.body).toContain("Workshop");
});

test("a day has one score: saving again changes it, with both in the history", async () => {
  const p = await signUp(), { goal, child } = await childWithCheck(p);
  const save = (score: number) => p.ok("POST", "/api/scores", { day: day(1), scores: [{ goal_id: goal.id, score }] });
  expect([await save(44), await save(46), await save(46)]).toEqual([{ added: 1, changed: 0 }, { added: 0, changed: 1 }, { added: 0, changed: 0 }]);
  const row = db().prepare("select before, after from audit where workspace_id = ? and action = 'score.changed'").get(p.ws) as { before: string; after: string };
  expect([JSON.parse(row.before).score, JSON.parse(row.after).score]).toEqual([44, 46]);
  const [first, second] = (await p.ok("GET", `/api/children/${child.id}`)).checks[0].scores;
  expect(await error(await p.call("PATCH", `/api/scores/${second.id}`, { day: first.day, score: 1 }))).toEqual([409, "There is already a score for that day."]);
  await p.ok("DELETE", `/api/scores/${second.id}`);
  expect(n("score", p.ws)).toBe(1);
});

test("goals and scores that make no sense are refused in plain words", async () => {
  const p = await signUp(), { child, goal } = await childWithCheck(p, "Maya", { kind: "percent" });
  const add = async (b: object) => error(await p.post("/api/goals", { child_id: child.id, kind: "maths", goal: 30, goal_day: day(30), ...b }));
  expect(await add({ kind: "own" })).toEqual([400, "Give the check a name."]);
  expect(await add({ kind: "own", label: "Letters" })).toEqual([400, "Say what one point is, such as words right."]);
  expect(await add({ kind: "percent", label: "Again", goal: 101 })).toEqual([400, "The goal can't be over the top score of 100."]);
  expect(await add({ kind: "percent", goal: 90 })).toEqual([409, "Maya already has a check called Accuracy. Give this one another name."]);
  expect(await add({ start: 1, start_day: day(31) })).toEqual([400, expect.stringContaining("future")]);
  expect(await add({ start: 1, start_day: day(3), goal_day: day(2) })).toEqual([400, "The goal date must be after the first check."]);
  expect((await add({ kind: "juggling" }))[0]).toBe(400);
  expect(await error(await p.post("/api/scores", { day: day(1), scores: [{ goal_id: goal.id, score: 101 }] }))).toEqual([400, "The top score for Accuracy is 100."]);
  expect((await p.post("/api/scores", { day: "2999-01-01", scores: [{ goal_id: goal.id, score: 1 }] })).status).toBe(400);
  expect(n("goal", p.ws)).toBe(1);
});

test("a sheet is checked first, and one bad line stops all of it", async () => {
  const p = await signUp(); await childWithCheck(p, "Maya"); await childWithCheck(p, "Theo", { start: null });
  const bad = `child,check,date,score\nmaya,reading aloud,${day(1)},44\nTheo,,${day(1)},50\nMax,,${day(1)},50\nMaya,Spelling,${day(1)},9\nMaya,,${day(1)},45`;
  const look = await p.ok("POST", "/api/import", { text: bad });
  expect([look.ready.length, look.faults.map((f: { row: number }) => f.row)]).toEqual([2, [4, 5, 6]]);
  expect(await error(await p.post("/api/import", { text: bad, save: true }))).toEqual([400, "Nothing was saved. 3 lines need a fix."]);
  expect(n("score", p.ws)).toBe(1);
  const good = `child,date,score\nMaya,${day(0)},40\nMaya,${day(1)},44\nTheo,${day(1)},50`;
  expect(await p.ok("POST", "/api/import", { text: good })).toMatchObject({ same: 1, faults: [] });
  expect(await p.ok("POST", "/api/import", { text: good, save: true })).toEqual({ saved: 2 });
  expect(await p.ok("POST", "/api/import", { text: good, save: true })).toEqual({ saved: 0 });
  await childWithCheck(p, "Maya");
  expect((await p.ok("POST", "/api/import", { text: good })).faults[0].text).toContain("more than one Maya");
});

test("a letter can be changed, and deleting a child takes everything about them", async () => {
  const p = await signUp(), { child, goal } = await childWithCheck(p);
  await p.ok("POST", "/api/steps", { goal_id: goal.id, kind: "change", day: day(1), text: "Tiles first" });
  const { letter } = await p.ok("POST", "/api/letters", { child_id: child.id, kind: "meeting" });
  expect((await p.ok("PATCH", `/api/letters/${letter.id}`, { body: "My words" })).letter.body).toBe("My words");
  expect((await p.call("PATCH", `/api/letters/${letter.id}`, { body: "  " })).status).toBe(400);
  await p.ok("DELETE", `/api/children/${child.id}`);
  expect(["child", "goal", "score", "step", "letter"].map((t) => n(t, p.ws))).toEqual([0, 0, 0, 0, 0]);
});

test("a deleted child is gone from the history, under old names too, and others stay", async () => {
  const p = await signUp(), { child } = await childWithCheck(p, "Mayflower"), other = await childWithCheck(p, "May");
  await p.ok("PATCH", `/api/children/${child.id}`, { name: "Daisychain" });
  await p.ok("PATCH", `/api/children/${other.child.id}`, { note: "Likes whales" });
  await p.ok("DELETE", `/api/children/${child.id}`);
  const all = JSON.stringify(db().prepare("select * from audit where workspace_id = ?").all(p.ws));
  expect(all).not.toMatch(/Mayflower|Daisychain/);
  expect(all).toContain("May, Reading aloud");
  expect(all).toContain("Likes whales");
});

test("a renamed child can be deleted, and so can the next one", async () => {
  const p = await signUp(), first = (await childWithCheck(p, "Ines")).child, second = (await childWithCheck(p, "Omar")).child;
  await p.ok("PATCH", `/api/children/${first.id}`, { name: "Inez" });
  await p.ok("PATCH", `/api/children/${second.id}`, { name: "Omer" });
  await p.ok("DELETE", `/api/children/${first.id}`);
  await p.ok("DELETE", `/api/children/${second.id}`);
  expect((await p.ok("GET", "/api/children")).children).toEqual([]);
  const kept = JSON.stringify(db().prepare("select * from audit where workspace_id = ?").all(p.ws));
  for (const name of ["Ines", "Inez", "Omar", "Omer"]) expect(kept).not.toContain(name);
});

test("a finished child frees a place, and coming back needs one", async () => {
  const p = await signUp(), add = db().prepare("insert into child (id, workspace_id, name) values (?, ?, 'x')"), { child } = await p.ok("POST", "/api/children", { name: "Maya" });
  for (let i = 0; i < 59; i++) add.run(`full${i}`, p.ws);
  expect((await p.post("/api/children", { name: "Theo" })).status).toBe(402);
  await p.ok("PATCH", `/api/children/${child.id}`, { finished: true });
  await p.ok("POST", "/api/children", { name: "Theo" });
  expect((await p.call("PATCH", `/api/children/${child.id}`, { finished: false })).status).toBe(402);
});

test("the sample is full: every table has rows, and its history has past days", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample");
  const { id } = db().prepare("select id from workspace where sample = 1 order by created_at desc").get() as { id: string };
  for (const t of ["child", "goal", "score", "step", "letter", "audit"]) expect([t, n(t, id) > 2]).toEqual([t, true]);
  expect(db().prepare("select count(distinct substr(at, 1, 10)) n from audit where workspace_id = ?").get(id)).toMatchObject({ n: expect.toSatisfy((x: number) => x > 10) });
});

test("the growth table is in range", () => { for (const [, fall, spring] of GROWTH) { expect(fall).toBeLessThan(1.3); expect(spring).toBeGreaterThan(0.6); } });

test("a score no child can have jumped to is asked about, in every way it can come in", async () => {
  const p = await signUp(), { child, goal } = await childWithCheck(p), answer = async () => (await p.ok("GET", `/api/children/${child.id}`)).checks[0];
  for (const [i, s] of [44, 47, 45, 50, 49, 52].entries()) expect(await p.ok("POST", "/api/scores", { day: day(i + 1), scores: [{ goal_id: goal.id, score: s }] })).toEqual({ added: 1, changed: 0 });
  await p.ok("POST", "/api/scores", { day: day(7), scores: [{ goal_id: goal.id, score: 530 }] });
  let c = await answer(); const row = c.scores.find((s: { score: number }) => s.score === 530);
  expect(c.answer.state).not.toBe("reached"); expect(c.answer.text).toContain("530 on October 23 is not counted");
  await p.ok("PATCH", `/api/scores/${row.id}`, { day: row.day, score: 530, sure: true }); c = await answer(); expect(c.answer.text).not.toContain("not counted");
  // Another number on that day is a new question.
  await p.ok("PATCH", `/api/scores/${row.id}`, { day: row.day, score: 5300 }); expect((await answer()).answer.text).toContain("5300 on October 23 is not counted");
  await p.ok("PATCH", `/api/scores/${row.id}`, { day: row.day, score: 5300, sure: true }); await p.ok("POST", "/api/scores", { day: row.day, scores: [{ goal_id: goal.id, score: 540 }] }); expect((await answer()).answer.text).toContain("540 on October 23 is not counted");
  await p.ok("PATCH", `/api/scores/${row.id}`, { day: row.day, score: 54 }); expect((await answer()).answer.text).not.toContain("not counted");
  const look = await p.ok("POST", "/api/import", { text: `child,date,score\nSECRET-A,${day(8)},55\nSECRET-A,${day(9)},560` }); expect(look.ready.map((r: { far: boolean }) => r.far)).toEqual([false, true]);
  await p.ok("POST", "/api/import", { text: `child,date,score\nSECRET-A,${day(8)},55\nSECRET-A,${day(9)},560`, save: true }); expect((await answer()).answer.text).toContain("560 on November 6 is not counted");
});
