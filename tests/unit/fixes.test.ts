import { expect, test } from "vitest";
import { addWeeks } from "@/engine/days";
import { doubtful, judge, type Goal, type Score, type Step } from "@/engine/judge";
import { KINDS, spreadFor } from "@/engine/kinds";
import { draft } from "@/engine/letter";

const day0 = "2026-09-07", at = (n: number) => addWeeks(day0, n - 1);
const goal = (more: Partial<Goal> = {}): Goal => ({ kind: "reading", label: "Reading aloud", unit: "words right in a minute", top: null, spread: 8, goal: 80, goal_day: addWeeks(day0, 24), ...more });
const weekly = (s: number[]): Score[] => s.map((score, i) => ({ day: addWeeks(day0, i), score }));
const say = (s: number[], g = goal(), steps: Step[] = [], today = at(s.length)) => judge(g, weekly(s), steps, today);
const wobble = [3, -5, 6, -2, -6, 4, 1, -4, 5, -3, 2, -1, 4, -5, 3, 0, -2, 5, 1, -3];
const STEADY = [40, 44, 47, 45, 50, 49, 52, 51, 55];

test("a typing slip doesn't count until somebody says it is right", () => {
  const clean = say(STEADY), slip = judge(goal(), [...weekly(STEADY), { day: addWeeks(day0, 9), score: 530 }], [], at(10));
  expect(slip.state).toBe(clean.state); expect(slip.reading!.chance).toBe(clean.reading!.chance); expect(slip.reading!.used).toBe(9);
  expect(slip.doubts).toEqual([{ day: at(10), score: 530 }]); expect(slip.checks).toHaveLength(9); expect(slip.last!.score).toBe(55);
  expect(slip.text).toContain("530 on November 9 is not counted until you say it is right."); expect(clean.doubts).toEqual([]);
  const sure = judge(goal(), [...weekly(STEADY), { day: addWeeks(day0, 9), score: 530, sure: 1 }], [], at(10)); expect(sure.doubts).toEqual([]); expect(sure.reading!.used).toBe(10);
});
test("slips anywhere in the list, upwards and downwards, in every kind of check", () => {
  for (const k of KINDS) {
    const top = k.top ?? null, target = top ? 90 : 60, spread = spreadFor(k.id, target), g = goal({ kind: k.id, top, spread, goal: target }), s = wobble.slice(0, 12).map((w, i) => Math.round((top ? 55 : 30) + i + (w * spread) / 8));
    expect(doubtful(weekly(s), g), k.id).toEqual([]);
    for (const i of [0, 3, 11]) for (const bad of [...(top ? [] : [s[i] * 10, s[i] * 11, s[i] * 10 + 7]), Math.floor(s[i] / 10)]) { const t = [...s]; t[i] = bad; expect(doubtful(weekly(t), g).map((x) => x.score), `${k.id} ${s[i]} as ${bad}`).toEqual([bad]); }
  }
});
test("a hard week, a fast climb, a jumpy child and a child near nothing are not questioned", () => {
  for (const s of [[50, 52, 49, 28, 51, 53], [30, 35, 40, 44, 50, 54, 60, 66], [100, 0, 100, 0, 100, 0, 100], [0, 2, 0, 5, 1, 8, 3], [40, 41, 39, 42, 43, 62, 41]]) expect(doubtful(weekly(s), goal({ goal: 100 })), String(s)).toEqual([]);
});
test("the first score is questioned only when it is far past the goal", () => {
  expect(doubtful(weekly([530]), goal()).length).toBe(1); expect(doubtful(weekly([95]), goal())).toEqual([]);
  expect(say([530])).toMatchObject({ state: "none", plan: null }); expect(say([530]).text).toContain("530 on September 7 is not counted");
  expect(say([530], goal({ goal_day: at(1) }), [], at(3)).head).not.toBe("Goal reached");
});

const still = (up: number, k: number) => Array.from({ length: k + 9 }, (_, t) => Math.round(40 + up * Math.min(t, k) + wobble[t] / 3));
test("a child who climbed fast and then stood still for eight weeks is not on course", () => {
  for (const [up, k, g] of [[4, 8, 80], [3, 8, 72], [3, 10, 78], [5, 6, 78]]) {
    const climb = still(up, k), j = say(climb, goal({ goal: g }));
    expect(say(climb.slice(0, k + 1), goal({ goal: g })).state, `${up} ${k}`).not.toBe("change");
    expect(j.state, `${up} ${k}`).not.toBe("on course"); if (j.why === "slowed") { expect(j.text).toMatch(/last 6/); expect(Math.abs(j.reading!.growth)).toBeLessThan(0.6); }
  }
  expect(say(still(4, 8), goal({ goal: 80 }))).toMatchObject({ state: "unclear", why: "slowed", arrives: null });
});
test("a child who keeps growing stays on course, before and after a change of teaching", () => {
  for (let n = 10; n <= 20; n++) expect(say(wobble.slice(0, n).map((w, i) => Math.round(40 + 2.6 * i + w / 2))).state, String(n)).toMatch(/on course|reached/);
  const s = [...wobble.slice(0, 7).map((w) => 40 + w), ...wobble.slice(0, 13).map((w, i) => Math.round(42 + 3 * (i + 1) + w))], steps: Step[] = [{ kind: "change", day: at(7), text: "x" }];
  expect(say(s, goal({ goal: 85 }), steps).state).toMatch(/on course|reached/);
});
test("on course needs a check in the last four weeks", () => {
  const s = [40, 44, 47, 47, 52, 55, 58, 61, 64], today = (w: number) => addWeeks(at(9), w);
  for (const w of [0, 2, 4]) expect(say(s, goal(), [], today(w)).state, `${w} weeks`).toBe("on course");
  const old = say(s, goal(), [], addWeeks(at(9), 4 + 1 / 7)); expect(old).toMatchObject({ state: "unclear", why: "old" });
  const ten = say(s, goal(), [], today(10)); expect(ten).toMatchObject({ state: "unclear", why: "old" }); expect(ten.text).toBe("The last check was on November 2, 10 weeks ago. Check again before you count on the goal.");
  const flat = say([44, 51, 42, 48, 53, 43, 47, 52, 44], goal(), [], today(10)); expect(flat.state).toBe("change"); expect(flat.text).toContain("10 weeks ago");
});

test("growth now is the growth of the scores, not pulled toward the goal", () => {
  const ivy = [44, 51, 42, 48, 53, 43, 47, 52, 44, 50, 46, 48];
  for (const g of [55, 80, 120]) expect(say(ivy, goal({ goal: g })).reading!.growth).toBeCloseTo(0.126, 2);
  const j = say(ivy); expect(j.state).toBe("change"); expect(j.text).toContain("not in sight"); expect(j.reading!.growthLow).toBeLessThan(0); expect(j.reading!.growthHigh).toBeGreaterThan(0.3);
  const s = [40, 41, 39, 40, 41, 40, 43, 46, 48, 52, 55, 57, 61]; expect(say(s, goal({ goal: 200 }), [{ kind: "change", day: at(6), text: "x" }]).reading!.growth).toBeCloseTo(3, 0);
});

test("letters leave out what is not counted, and say why there is no answer", () => {
  const part = (s: Score[], today: string) => { const g = goal(); return [{ goal: g, judged: judge(g, s, [], today), scores: s, steps: [] }]; };
  const slip = [...weekly(STEADY), { day: at(10), score: 530 }], parents = draft("parents", "Maya", "Corner", at(10), part(slip, at(10))), page = draft("meeting", "Maya", "Corner", at(10), part(slip, at(10)));
  expect(parents).not.toContain("530"); expect(parents).toContain("taken this check 9 times"); expect(page).toContain("Checks: 9"); expect(page).not.toContain("latest 530");
  const good = weekly([40, 44, 47, 47, 52, 55, 58, 61, 64]), late = addWeeks(at(9), 10); expect(draft("parents", "Maya", "Corner", late, part(good, late))).toContain("The last check was on November 2, so we can't say now");
  const s = weekly(still(4, 8)); expect(draft("parents", "Maya", "Corner", at(17), part(s, at(17)))).toContain("has grown more slowly in the last checks");
  expect(draft("parents", "Maya", "Corner", at(1), part(weekly([530]), at(1)))).toContain("have not taken any checks");
});

// The cases of the report, and the three children whose answers must stay.
const upTo = (end: string, s: number[]): Score[] => s.map((score, i) => ({ day: addWeeks(end, i - s.length + 1), score }));
const ELEVEN = [41, 48, 44, 52, 49, 57, 54, 62, 59, 66, 64], IVY = [44, 51, 42, 48, 53, 43, 47, 52, 44, 50, 46, 48], WREN = [39, 47, 40, 50, 43, 52, 46, 54];
const DEC = "2026-12-15", MAR = "2027-03-23", on = (s: number[], target: number, steps: Step[] = [], end = DEC) => judge(goal({ goal: target, goal_day: MAR }), upTo(end, s), steps, DEC);
test("the reported cases get a question, or an answer that fits", () => {
  for (const bad of [530, 5]) { const j = on([...ELEVEN, bad], 74); expect(j.doubts).toEqual([{ day: DEC, score: bad }]); expect(j.state, String(bad)).toBe("on course"); expect(j.reading!.used).toBe(11); }
  expect(on([30, 38, 46, 54, 60, 62, 61, 62, 60, 62, 61, 62], 90).state).not.toBe("on course");
  const old = on([...ELEVEN, 53], 74, [], "2026-10-06"); expect(old).toMatchObject({ state: "unclear", why: "old" }); expect(old.text).toContain("10 weeks ago");
  expect(on(IVY, 80).reading!.growth).toBeCloseTo(0.126, 2);
});
test("Nico, Ivy and Wren keep their answers", () => {
  const nico = on([...ELEVEN, 53], 74); expect(nico.head).toBe("On course"); expect(nico.text).toContain("about 9 in 10"); expect(nico.doubts).toEqual([]); expect(Math.round(nico.reading!.fit.spread)).toBe(6);
  const ivy = on(IVY, 80); expect(ivy.head).toBe("Change something"); expect(ivy.text).toContain("under 1 in 20");
  const after = on(IVY, 80, [{ kind: "change", day: DEC, text: "x" }]); expect(after.head).toBe("Too early to say"); expect(after.text).toContain("6 more");
  const wren = judge(goal({ goal: 68, goal_day: MAR }), upTo(DEC, WREN), [], DEC); expect(wren.head).toBe("Not clear yet"); expect(wren.text).toContain("about 6 in 10"); expect(wren.text).toContain("About 4 more weekly checks should settle it.");
});
test("a date in another year than the goal's says its year, and old growth is called old whatever the answer", () => {
  const far = on([41, 47, 38, 44, 49, 40, 46, 43, 51, 45, 48, 44], 82); expect(far.state).toBe("change"); expect(far.text).toMatch(/around \w+ \d+, 2028, \d+ weeks late/);
  expect(on(IVY, 80, [], "2026-10-06").old).toBe(true); expect(on(IVY, 80).old).toBe(false);
});
