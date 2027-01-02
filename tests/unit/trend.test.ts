import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { addWeeks, isDay, weeksBetween } from "@/engine/days";
import { chanceText, judge, type Goal, type Score, type Step } from "@/engine/judge";
import { KINDS, spreadFor } from "@/engine/kinds";
import { draft } from "@/engine/letter";
import { aim, inARow } from "@/engine/rules";
import { tAt, tBelow } from "@/engine/stats";
import { fit, read, type Plan } from "@/engine/trend";
import { AFTER, ASKS, HARD, ON_COURSE_RIGHT, RULES, SAID, STILL } from "@/product/facts";
import { KIDS } from "@/product/seed";

const day0 = "2026-09-07";
const goal = (more: Partial<Goal> = {}): Goal => ({ kind: "reading", label: "Reading aloud", unit: "words right in a minute", top: null, spread: 8, goal: 80, goal_day: addWeeks(day0, 24), ...more });
const weekly = (s: number[], from = 0): Score[] => s.map((score, i) => ({ day: addWeeks(day0, from + i), score }));
const wobble = [3, -5, 6, -2, -6, 4, 1, -4, 5, -3, 2, -1, 4, -5, 3, 0, -2, 5];
const line = (start: number, growth: number, n: number, size = 1) => wobble.slice(0, n).map((w, i) => Math.round(start + growth * i + w * size));
const plan = (more: Partial<Plan> = {}): Plan => ({ goal: 80, goalWeek: 24, changes: [], spread: 8, ...more });
const checks = (s: number[]) => s.map((score, week) => ({ week, score }));
const at = (n: number) => addWeeks(day0, n - 1);

test("the t distribution matches printed tables", () => {
  for (const [t, df, p] of [[1.812, 10, 0.95], [2.571, 5, 0.975], [2.764, 10, 0.99], [1.282, 1e6, 0.9]]) expect(tBelow(t, df)).toBeCloseTo(p, 3);
  expect(tAt(0.95, 10)).toBeCloseTo(1.812, 3);
  expect(tBelow(-1, 7) + tBelow(1, 7)).toBeCloseTo(1, 10);
});

test("a line through many steady scores is the plain line", () => {
  const f = fit(checks(Array.from({ length: 40 }, (_, i) => 30 + 1.5 * i)), plan({ goal: 90, goalWeek: 40 }));
  expect(f.growth).toBeCloseTo(1.5, 1);
  expect(f.at(20).middle).toBeCloseTo(60, 0);
});

test("nothing is said before six checks, then a flat child is found and a growing one is not", () => {
  for (let n = 1; n < 6; n++) expect(judge(goal(), weekly(line(40, 0, n)), [], at(n)).state).toBe("early");
  expect(judge(goal(), weekly(line(40, 0, 12)), [], at(12))).toMatchObject({ state: "change", head: "Change something" });
  expect(judge(goal(), weekly(line(40, 2.4, 14)), [], at(14)).state).toBe("on course");
});

test("one bad week does not turn a child on course into a change", () => {
  const s = line(40, 1.8, 11); s[10] = s[10] - 16;
  expect(judge(goal(), weekly(s), [], at(11)).state).not.toBe("change");
});

test("one bad week moves the chance less when a child's scores always jump about", () => {
  const drop = (size: number) => { const s = line(40, 1.8, 12, size), before = read(checks(s), plan())!.chance; s[11] -= 15; return before - read(checks(s), plan())!.chance; };
  expect(drop(2)).toBeLessThan(drop(0.5) + 0.25);
  expect(fit(checks(line(40, 1.8, 12, 3)), plan()).spread).toBeGreaterThan(fit(checks(line(40, 1.8, 12, 0.3)), plan()).spread);
});

test("after a change only the new teaching is judged", () => {
  const s = [...line(40, 0, 9), ...line(43, 4.5, 8)], steps: Step[] = [{ kind: "change", day: addWeeks(day0, 8), text: "Smaller steps." }];
  expect(judge(goal(), weekly(s.slice(0, 12)), steps, at(12)).state).toBe("early");
  const after = judge(goal(), weekly(s), steps, at(17));
  expect(after.state).toBe("on course");
  expect(after.reading!.growth).toBeGreaterThan(2);
  expect(after.reading!.used).toBe(8);
  expect(judge(goal(), weekly(s), [{ ...steps[0], kind: "keep" }], at(17)).reading!.used).toBe(17);
});

test("a change before the first score or after the last one is safe", () => {
  const s = weekly(line(40, 1.5, 10));
  expect(judge(goal(), s, [{ kind: "change", day: "2026-08-01", text: "x" }], at(10)).reading!.used).toBe(10);
  const later = judge(goal(), s, [{ kind: "change", day: addWeeks(day0, 9), text: "x" }], at(10));
  expect(later).toMatchObject({ state: "early", rules: null });
  expect(later.reading!.used).toBe(0);
});

test("missed weeks, two checks in one week and scores out of order give the same kind of answer", () => {
  const s = [0, 1, 1.5, 4, 5, 9, 10, 12, 13].map((w, i) => ({ day: addWeeks(day0, w), score: 40 + wobble[i] }));
  const a = judge(goal(), s, [], addWeeks(day0, 13)), b = judge(goal(), [...s].reverse(), [], addWeeks(day0, 13));
  expect(a.state).toBe("change");
  expect(b.reading!.chance).toBe(a.reading!.chance);
});

test("the goal can be reached early, and the date can pass", () => {
  expect(judge(goal({ goal: 55 }), weekly(line(40, 3, 12)), [], at(12))).toMatchObject({ state: "reached", arrives: null });
  const s = weekly(line(40, 0.5, 12));
  expect(judge(goal({ goal_day: addWeeks(day0, 12) }), s, [], addWeeks(day0, 13)).head).toBe("The goal date has passed");
  expect(judge(goal({ goal: 41, goal_day: addWeeks(day0, 12) }), s, [], addWeeks(day0, 13)).head).toBe("Goal reached");
});

test("strange but legal input gives finite answers", () => {
  for (const s of [[0, 0, 0, 0, 0, 0, 0], [5], [100, 0, 100, 0, 100, 0, 100], [9999, 1, 2, 3, 4, 5, 6]]) {
    const j = judge(goal(), weekly(s), [], at(s.length)), r = j.reading!;
    for (const x of [r.chance, r.growth, r.growthLow, r.growthHigh, r.needed, r.fit.spread]) expect(Number.isFinite(x)).toBe(true);
    expect(r.chance).toBeGreaterThanOrEqual(0); expect(r.chance).toBeLessThanOrEqual(1);
    expect(j.text).not.toMatch(/NaN|Infinity|undefined/);
  }
  expect(judge(goal(), [], [], day0).state).toBe("none");
});

test("the handbook rules do what the handbooks say", () => {
  const p = plan({ goal: 64, goalWeek: 24 }), base = [40, 40, 40]; // aim line rises about one a week
  expect(aim(checks(base), p).at(1)).toBeCloseTo(40, 5);
  expect(inARow(checks([...base, 38, 38, 38]), p, 3)).toBe("change");
  expect(inARow(checks([...base, 38, 38, 38]), p, 4)).not.toBe("change");
  expect(inARow(checks([...base, 38, 38, 38, 38]), p, 4)).toBe("change");
  expect(inARow(checks([...base, 60, 60, 60, 60]), p, 4)).toBe("raise");
  expect(inARow(checks([...base, 38, 60, 38, 38]), p, 3)).toBe("keep");
  expect(inARow(checks([...base, 38, 38]), p, 3)).toBe("keep");
});

// Every kind of check on offer, with a child who grows well and one who stands still.
test.each(KINDS)("$label works from the first score to the letter", (k) => {
  const target = k.top ? 90 : 60, from = k.top ? 50 : 30, spread = spreadFor(k.id, target), size = spread / 8;
  const g = goal({ kind: k.id, label: k.label, unit: k.unit || "points", top: k.top ?? null, spread, goal: target });
  const flat = weekly(line(from, 0, 14, size)), grows = weekly(line(from, (target - from) / 15, 14, size));
  expect(spread).toBeGreaterThan(0);
  expect(judge(g, flat, [], at(14)).state).toBe("change");
  expect(judge(g, grows, [], at(14)).state).toBe("on course");
  for (const kind of ["parents", "meeting"] as const) for (const scores of [flat, grows, flat.slice(0, 3), []]) {
    const text = draft(kind, "Maya", "Corner Reading", at(14), [{ goal: g, judged: judge(g, scores, [], at(14)), scores, steps: [] }]);
    if (scores.length) expect(text).toContain(k.label);
    expect(text).not.toMatch(/NaN|undefined|null|Infinity|[–—]/);
  }
});

test("a letter for parents says it plainly, with the numbers of the chart", () => {
  const scores = weekly(line(40, 0, 12)), steps: Step[] = [{ kind: "keep", day: addWeeks(day0, 6), text: "Not clear yet." }], judged = judge(goal(), scores, steps, at(12));
  const p = [{ goal: goal(), judged, scores, steps }], letter = draft("parents", "Maya", "Corner Reading", at(12), p), page = draft("meeting", "Maya", "Corner Reading", at(12), p);
  expect(letter).toContain("Maya is not likely to reach 80 by February 22, so the teaching needs to change");
  expect(letter).toContain("taken this check 12 times. The first score was 43 and the latest, on November 23, was 39");
  expect(letter).not.toMatch(/chance|trend|probab|Not clear yet\./);
  expect(page).toContain("Finding: Change something. Chance of reaching the goal: under 1 in 20.");
  expect(page).toContain("reviewed and kept. Not clear yet.");
  expect(page).toContain("three in a row says");
});

test("chances are said in tens", () => {
  expect([0.01, 0.07, 0.5, 0.92, 0.96].map(chanceText)).toEqual(["under 1 in 20", "about 1 in 10", "about 5 in 10", "about 9 in 10", "over 19 in 20"]);
});

test("days", () => {
  expect(addWeeks("2026-12-28", 1)).toBe("2027-01-04");
  expect(weeksBetween("2026-03-01", "2026-03-15")).toBe(2);
  expect(["2026-02-30", "2026-2-3", "x", "2028-02-29"].map(isDay)).toEqual([false, false, false, true]);
});

test("the sample shows every answer once or more", () => {
  const states = KIDS.flatMap((k) => k.checks.map((c) => {
    const n = c.scores.length, scores = weekly(c.scores), g = goal({ kind: c.kind, goal: c.goal, spread: spreadFor(c.kind, c.goal), goal_day: addWeeks(at(n), c.left) });
    return `${k.name} ${c.kind}: ${judge(g, scores, (c.steps ?? []).map(([ago, kind, text]) => ({ kind, day: addWeeks(at(n), -ago), text })), at(n)).state}`;
  }));
  expect(states).toEqual(["Maya reading: change", "Maya madeup: on course", "Theo reading: on course", "Ines reading: early", "Omar spelling: unclear", "Priya percent: reached", "Jonah maths: unclear", "Jonah wordlist: change", "Lucy reading: early", "Finn reading: reached"]);
});

test("figures on the website are the ones in the study's results", () => {
  const text = readFileSync("study/results/test.txt", "utf8"), usual = text.split("\n\n")[0].split("\n").length > 3 ? text.split("\n\n")[0] : text.split("\n\n")[1];
  const nums = (l: string) => [...l.matchAll(/(\d+)%/g)].map((m) => +m[1]);
  expect(usual).toContain("usual: 24 weeks");
  for (const r of RULES) { const [wrong, , caught] = nums(usual.split("\n").find((l) => l.startsWith(r.id))!); expect([r.id, wrong, caught]).toEqual([r.id, r.wrong, r.caught]); }
  const [first, second] = text.split("Is the stated chance right?")[1].split("Teaching changed at week 9").map((t) => t);
  for (const [name, said, came] of SAID) expect(nums(first.split("\n").find((l) => l.startsWith(name))!).slice(1)).toEqual([said, came]);
  expect(first).toMatch(new RegExp(`told \\d+ right +${ON_COURSE_RIGHT}%`));
  const works = nums(second.split("\n").find((l) => l.startsWith("now works"))!), fails = nums(second.split("\n").find((l) => l.startsWith("still doesn't"))!);
  expect([works[0], works[2], works[3], fails[0], fails[2], fails[3]]).toEqual([AFTER.oursWrong, AFTER.fourWrong, AFTER.threeWrong, AFTER.ours, AFTER.four, AFTER.three]);
  const hard = text.split("Teaching changed at a week from")[1].split("\n");
  expect(nums(hard[1]).slice(0, 2)).toEqual([HARD.wrong, HARD.caught]);
  expect(nums(hard.find((l) => l.startsWith("40 to 60%"))!)[2]).toBe(HARD.fifty);
  const find = (s: string) => nums(text.split("\n").filter((l) => l.startsWith(s)).at(-1)!);
  expect(find("3 a week for 8 weeks")).toEqual([STILL.before, STILL.now]);
  expect(text.split("slips caught")[1].split("\n").find((l) => l.startsWith("usual"))).toMatch(new RegExp(`children asked about ${ASKS.children}\\.0%.*twice ${ASKS.twice}%.*lost ${ASKS.lost}%.*swapped ${ASKS.swapped}%`));
});
