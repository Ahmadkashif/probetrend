import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { signUp } from "./helpers";
import { childWithCheck } from "./isolation-cases";

afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14", "2027-01-15"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15", "2027-01-16"]])("%s: scores, decisions, goals and letters go by the day there", async (zone, now, day, tomorrow) => {
  at(now);
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone });
  const { child, goal } = await childWithCheck(p, "Maya"), score = (day: string) => p.post("/api/scores", { day, scores: [{ goal_id: goal.id, score: 44 }] }), step = (day: string) => p.post("/api/steps", { goal_id: goal.id, kind: "keep", day, text: "Carry on" });
  const no = await score(tomorrow); expect([no.status, (await no.json()).error]).toEqual([400, "That date is in the future"]);
  expect((await score(day)).status).toBe(200);
  expect((await step(tomorrow)).status).toBe(400); expect((await step(day)).status).toBe(200);
  const row = (await p.ok("GET", `/api/children/${child.id}`)).checks[0].scores.at(-1);
  expect(row.day).toBe(day); expect((await p.call("PATCH", `/api/scores/${row.id}`, { day: tomorrow, score: 1 })).status).toBe(400);
  const sheet = async (day: string) => (await p.ok("POST", "/api/import", { text: `child,date,score\nMaya,${day},50` })).faults.length;
  expect([await sheet(tomorrow), await sheet(day)]).toEqual([1, 0]);
  const add = (body: object) => p.post("/api/goals", { child_id: child.id, kind: "maths", goal: 30, goal_day: "2027-06-04", start: 9, ...body });
  expect((await add({ start_day: tomorrow })).status).toBe(400);
  const { goal: g } = await (await add({})).json();
  expect(db().prepare("select day from score where goal_id = ?").all(g.id)).toEqual([{ day }]);
  const { letter } = await p.ok("POST", "/api/letters", { child_id: child.id, kind: "parents" });
  expect(letter.day).toBe(day); expect(letter.body).toContain(`January ${+day.slice(8)}, 2027`);
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(day);
});

test("a goal is over on the day after its date, where the practice is", async () => {
  at("2027-01-15T01:00:00Z");
  const p = await signUp(), { child, goal } = await childWithCheck(p, "Maya"), state = async () => (await p.ok("GET", `/api/children/${child.id}`)).checks[0].answer.state;
  await p.ok("PATCH", `/api/goals/${goal.id}`, { goal: 80, goal_day: "2027-01-14" });
  expect(await state()).not.toBe("past");
  await p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" }); expect(await state()).toBe("past");
});

test("a new zone doesn't move a day that is already saved, and its score can still be corrected", async () => {
  at("2027-01-14T20:00:00Z");
  const p = await signUp(); await p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" });
  const { child, goal } = await childWithCheck(p, "Maya"); await p.ok("POST", "/api/scores", { day: "2027-01-15", scores: [{ goal_id: goal.id, score: 44 }] }); await p.ok("POST", "/api/letters", { child_id: child.id, kind: "parents" });
  const saved = () => ["child", "goal", "score", "letter"].map((t) => db().prepare(`select * from "${t}" where workspace_id = ?`).all(p.ws)), before = saved();
  for (const zone of ["Pacific/Honolulu", "Pacific/Auckland", "America/New_York"]) { await p.ok("PUT", "/api/workspace/zone", { zone }); expect(saved()).toEqual(before); }
  const row = (await p.ok("GET", `/api/children/${child.id}`)).checks[0].scores.at(-1);
  expect((await p.ok("PATCH", `/api/scores/${row.id}`, { day: "2027-01-15", score: 45 })).score).toMatchObject({ day: "2027-01-15", score: 45 });
});
