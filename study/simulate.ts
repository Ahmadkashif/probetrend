// Made-up children with known growth, to compare ways of deciding. Numbers for growth and spread come from published studies (see README.md).
// node study/simulate.ts check | choose | test
import { addWeeks } from "../src/engine/days.ts";
import { doubtful } from "../src/engine/judge.ts";
import { inARow, middleOfThree, plainTrend } from "../src/engine/rules.ts";
import { median } from "../src/engine/stats.ts";
import { chanceOf, fit, read, SETTINGS, type Check, type Plan, type Settings } from "../src/engine/trend.ts";

function random(seed: number) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return { u, n };
}

export type World = { name: string; weeks: number; growth: number; growthSd: number; spread: number; goalRate: number; missed?: number; odd?: number; carry?: number; stall?: boolean };
export function child(r: ReturnType<typeof random>, w: World) {
  const start = Math.max(5, 40 + 15 * r.n()), b = w.growth + w.growthSd * r.n(), bend = w.stall ? 4 + r.u() * 6 : Infinity;
  const truth = (t: number) => start + b * Math.min(t, bend) + 0.2 * b * Math.max(0, t - bend);
  const checks: Check[] = []; let e = 0;
  for (let t = 0; t <= w.weeks; t++) {
    e = (w.carry ?? 0) * e + Math.sqrt(1 - (w.carry ?? 0) ** 2) * r.n();
    if (t > 2 && w.missed && r.u() < w.missed) continue;
    const slip = w.odd && r.u() < w.odd ? (r.u() < 0.5 ? -2.5 : 2.5) : 0;
    checks.push({ week: t, score: Math.max(0, Math.round(truth(t) + w.spread * (e + slip))) });
  }
  const goal = Math.round(median(checks.slice(0, 3).map((c) => c.score)) + w.goalRate * w.weeks);
  const end = truth(w.weeks);
  return { checks, truth, plan: { goal, goalWeek: w.weeks, changes: [], spread: 8 } as Plan, onCourse: end >= goal, gap: (end - goal) / w.weeks };
}

const RULES: Record<string, (c: Check[], p: Plan) => boolean> = {
  "3 in a row": (c, p) => inARow(c, p, 3) === "change",
  "4 in a row": (c, p) => inARow(c, p, 4) === "change",
  "middle of last 3": (c, p) => middleOfThree(c, p) === "change",
  "plain trend line": (c, p) => plainTrend(c, p) === "change",
};
const ours = (set: Settings) => (c: Check[], p: Plan) => c.length >= set.least && chanceOf(fit(c, p, set), p) < set.short;

const base: World = { name: "usual", weeks: 24, growth: 1.3, growthSd: 0.7, spread: 8, goalRate: 1.3 };
export const WORLDS: World[] = [
  base,
  { ...base, name: "steady scores", spread: 5 },
  { ...base, name: "jumpy scores", spread: 12 },
  { ...base, name: "short plan", weeks: 16 },
  { ...base, name: "school year", weeks: 34 },
  { ...base, name: "slow growth", growth: 0.8, growthSd: 0.5, goalRate: 1.2 },
  { ...base, name: "one in five missed", missed: 0.2 },
  { ...base, name: "one in twelve odd", odd: 1 / 12 },
  { ...base, name: "good and bad spells", carry: 0.4 },
  { ...base, name: "stops growing", stall: true },
];

/** Checked after every score, as a tutor would, up to `until` weeks. */
function run(w: World, rule: (c: Check[], p: Plan) => boolean, seed: number, n: number, until = 14) {
  const r = random(seed); let on = 0, falsely = 0, off = 0, caught = 0, by8 = 0, clear = 0, clearFalse = 0; const when: number[] = [];
  for (let k = 0; k < n; k++) {
    const c = child(r, w); let told: number | null = null;
    for (let i = 3; i <= c.checks.length; i++) {
      const at = c.checks[i - 1].week; if (at > until) break;
      if (rule(c.checks.slice(0, i), c.plan)) { told = at; break; }
    }
    if (c.onCourse) { on++; if (told !== null) falsely++; if (c.gap > 0.25) { clear++; if (told !== null) clearFalse++; } }
    else { off++; if (told !== null) { caught++; when.push(told); if (told <= 8) by8++; } }
  }
  return { wrong: falsely / on, wrongClear: clearFalse / clear, caught: caught / off, by8: by8 / off, week: when.length ? median(when) : NaN };
}
/**
 * Children whose teaching changed at some week from 7 to 12, and whose growth afterwards is anyone's guess: a new draw, 1.5 give or take 0.8.
 * The goal stays the first one, so many now need more than they did at the start.
 */
function changed(set: Settings, seed: number, n: number) {
  const r = random(seed), bins = Array.from({ length: 5 }, () => [0, 0, 0]); let on = 0, wrong = 0, off = 0, caught = 0, reach = 0, reachRight = 0;
  for (let k = 0; k < n; k++) {
    const at = 7 + Math.floor(r.u() * 6), start = 40 + 15 * r.n(), a = 0.5 + 0.5 * r.n(), b = 1.5 + 0.8 * r.n(), weeks = 24 + Math.floor(r.u() * 11);
    const truth = (t: number) => start + a * Math.min(t, at) + b * Math.max(0, t - at);
    const checks = Array.from({ length: at + 13 }, (_, t) => ({ week: t, score: Math.max(0, Math.round(truth(t) + 8 * r.n())) }));
    const plan = { goal: Math.round(median(checks.slice(0, 3).map((c) => c.score)) + 1.3 * weeks), goalWeek: weeks, changes: [at], spread: 8 }, good = truth(weeks) >= plan.goal;
    let told = 0;
    for (let used = 6; used <= 12; used++) {
      const p = chanceOf(fit(checks.slice(0, at + 1 + used), plan, set), plan);
      if (used === 6 || used === 12) { const q = bins[Math.min(4, Math.floor(p * 5))]; q[0]++; q[1] += p; if (good) q[2]++; }
      if (!told && p < set.short) told = 1; else if (!told && p > set.reach) { told = 2; reach++; if (good) reachRight++; }
    }
    if (good) { on++; if (told === 1) wrong++; } else { off++; if (told === 1) caught++; }
  }
  return { wrong: wrong / on, caught: caught / off, reach: reachRight / reach, bins };
}
const pc = (x: number) => `${(100 * x).toFixed(0)}%`.padStart(5);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

const mode = process.argv[2];
if (mode === "check") {
  // Repeats the published simulation of Van Norman and others (Remedial and Special Education 45(2), Table 3, oral reading) to see that this one is built the same way.
  const table: [number, number[]][] = [[6, [54, 79, 79, 62, 83, 59]], [8, [64, 80, 86, 55, 90, 62]], [12, [80, 82, 91, 61, 95, 74]], [16, [85, 89, 94, 71, 95, 72]]];
  console.log("weeks  ours: 3 in a row (caught, left alone), middle of 3, trend   |  published");
  for (const [weeks, pub] of table) {
    const r = random(7), hit = [0, 0, 0, 0, 0, 0]; let sick = 0, well = 0;
    for (let k = 0; k < 20000; k++) {
      const a = r.n(), i = 25.022 + 14.477 * a, s = 1.511 + 0.908 * (0.427 * a + Math.sqrt(1 - 0.427 ** 2) * r.n());
      const y = Array.from({ length: weeks }, (_, t) => i + s * t + 6.92 * r.n()), g = (70 - y[0]) / 16, line = (t: number) => y[0] + g * t, bad = s < g;
      const l3 = [weeks - 3, weeks - 2, weeks - 1], mw = (weeks - 1) / 2, slope = y.reduce((q, v, t) => q + v * (t - mw), 0) / y.reduce((q, _, t) => q + (t - mw) ** 2, 0);
      const say = [l3.every((t) => y[t] < line(t)), median(l3.map((t) => y[t])) < line(weeks - 1), slope < g];
      if (bad) sick++; else well++;
      say.forEach((v, j) => { if (bad && v) hit[2 * j]++; if (!bad && !v) hit[2 * j + 1]++; });
    }
    console.log(String(weeks).padStart(5), hit.map((h, j) => pc(h / (j % 2 ? well : sick))).join(""), "  | ", pub.map((p) => `${p}%`.padStart(5)).join(""));
  }
} else if (mode === "choose") {
  console.log("After a change in teaching:");
  for (const changedSpread of [0.08, 0.12, 0.16, 0.2, 0.3]) { const c = changed({ ...SETTINGS, changedSpread }, 77, 3000); console.log(changedSpread, "wrongly told", pc(c.wrong), "caught", pc(c.caught), "on course right", pc(c.reach), "said and came true", c.bins.map((b) => `${pc(b[1] / b[0])}/${pc(b[2] / b[0]).trim()}`).join(" ")); }
  console.log();
  for (const least of [6]) for (const short of [0.1, 0.15, 0.2]) for (const growthSpread of [0.08, 0.12, 0.2]) {
    const set = { ...SETTINGS, least, short, growthSpread }, rs = WORLDS.map((w, i) => run(w, ours(set), 100 + i, 400));
    console.log(least, short, growthSpread, "wrongly told", pc(mean(rs.map((r) => r.wrong))), "worst", pc(Math.max(...rs.map((r) => r.wrong))), "caught", pc(mean(rs.map((r) => r.caught))), "by week 8", pc(mean(rs.map((r) => r.by8))), "week", mean(rs.map((r) => r.week)).toFixed(1));
  }
  for (const [n, f] of Object.entries(RULES)) { const rs = WORLDS.map((w, i) => run(w, f, 100 + i, 400)); console.log(n.padEnd(18), "wrongly told", pc(mean(rs.map((r) => r.wrong))), "caught", pc(mean(rs.map((r) => r.caught))), "by week 8", pc(mean(rs.map((r) => r.by8))), "week", mean(rs.map((r) => r.week)).toFixed(1)); }
} else if (mode === "test") {
  const all = { probetrend: ours(SETTINGS), ...RULES };
  for (const [i, w] of WORLDS.entries()) {
    console.log(`\n${w.name}: ${w.weeks} weeks, growth ${w.growth} give or take ${w.growthSd}, spread ${w.spread}`);
    console.log("".padEnd(20), "wrongly told to change | of those clearly on course | caught by week 14 | by week 8 | middle week");
    for (const [n, f] of Object.entries(all)) { const r = run(w, f, 9000 + i, 3000); console.log(n.padEnd(20), pc(r.wrong), pc(r.wrongClear), pc(r.caught), pc(r.by8), r.week.toFixed(0).padStart(5)); }
  }

  console.log("\nIs the stated chance right? Usual, slow, jumpy and missed-week children, after 8 and 14 weeks");
  const bins = Array.from({ length: 5 }, () => [0, 0, 0]);
  for (const [i, w] of [WORLDS[0], WORLDS[2], WORLDS[5], WORLDS[6]].entries()) for (const wk of [8, 14]) { const r = random(9100 + i * 10 + wk); for (let k = 0; k < 2000; k++) { const c = child(r, w), p = chanceOf(fit(c.checks.filter((x) => x.week <= wk), c.plan), c.plan), b = bins[Math.min(4, Math.floor(p * 5))]; b[0]++; b[1] += p; if (c.onCourse) b[2]++; } }
  bins.forEach((b, i) => console.log(`${i * 20} to ${i * 20 + 20}%`.padEnd(12), "said", pc(b[1] / b[0]), " came true", pc(b[2] / b[0]), ` (${b[0]})`));

  console.log("\nWeekly from week 6 to 14: children told 'on course' who were");
  { const r = random(9200); let told = 0, right = 0, moreN = 0, moreOff: number[] = [];
    for (let k = 0; k < 3000; k++) { const c = child(r, base); for (let t = 6; t <= 14; t++) { const v = read(c.checks.slice(0, t), c.plan)!; if (v.verdict === "on course") { told++; if (c.onCourse) right++; break; } if (v.verdict === "change") break; } 
      const v = read(c.checks.slice(0, 6), c.plan)!; if (v.verdict === "unclear" && v.more) { let t = 7; while (t <= c.checks.length && read(c.checks.slice(0, t), c.plan)!.verdict === "unclear") t++; moreN++; moreOff.push(t - 6 - v.more); } }
    console.log("told", told, "right", pc(right / told)); const q = moreOff.sort((a, b) => a - b); console.log(`'About N more checks', said after 6 checks (${moreN} children): the real wait minus N, tenth ${q[Math.floor(.1 * moreN)]}, middle ${q[moreN >> 1]}, ninetieth ${q[Math.floor(.9 * moreN)]}`); }

  console.log("\nTeaching changed at week 9, slow before (0.5 a week). Weekly until 9 weeks after the change");
  for (const [name, after] of [["now works (2.4 a week)", 2.4], ["still doesn't (0.5 a week)", 0.5]] as const) {
    const r = random(9300), out: Record<string, number> = { "bent line (ours)": 0, "one line, change ignored": 0, "4 in a row": 0, "3 in a row": 0 }; const n = 2000;
    for (let k = 0; k < n; k++) {
      const start = 40 + 15 * r.n(), checks = Array.from({ length: 19 }, (_, t) => ({ week: t, score: Math.max(0, Math.round(start + 0.5 * Math.min(t, 9) + after * Math.max(0, t - 9) + 8 * r.n())) }));
      const goal = Math.round(start + 0.5 * 9 + 1.6 * 21), plan = { goal, goalWeek: 30, changes: [9], spread: 8 }, flat = { ...plan, changes: [] };
      const ever = (f: (c: Check[]) => boolean, from: number) => { for (let i = from; i <= 19; i++) if (f(checks.slice(0, i))) return 1; return 0; };
      out["bent line (ours)"] += ever((c) => read(c, plan)!.verdict === "change", 11); out["one line, change ignored"] += ever((c) => read(c, flat)!.verdict === "change", 16);
      // As handbooks say: a new aim line from the first three checks after the change.
      for (const m of [3, 4] as const) out[`${m} in a row`] += ever((c) => inARow(c.filter((x) => x.week > 9).map((x) => ({ ...x, week: x.week - 9 })), { ...plan, goalWeek: 21 }, m) === "change", 12);
    }
    console.log(`${name}: told to change again:`, Object.entries(out).map(([a, b]) => `${a} ${pc(b / n).trim()}`).join(", "));
  }

  console.log("\nTeaching changed at a week from 7 to 12, growth afterwards 1.5 give or take 0.8, weekly from 6 to 12 checks after the change");
  const c = changed(SETTINGS, 9400, 6000);
  console.log("wrongly told", pc(c.wrong), " caught", pc(c.caught), " 'on course' right", pc(c.reach));
  c.bins.forEach((b, i) => console.log(`${i * 20} to ${i * 20 + 20}%`.padEnd(12), "said", pc(b[1] / b[0]), " came true", pc(b[2] / b[0]), ` (${b[0]})`));

  // Added on January 2, 2027. "Before" is the same rule without the look at the last checks.
  const before = (c: Check[], p: Plan) => c.length >= SETTINGS.least && chanceOf(fit(c, p), p) > SETTINGS.reach, now = (c: Check[], p: Plan) => read(c, p)!.verdict === "on course";
  console.log("\nClimbed, then stood still for 8 weeks: still told 'on course'. The goal is 8 over the level, 24 weeks, 3000 children each");
  for (const [up, k] of [[2, 8], [3, 8], [4, 8], [2.5, 10]]) {
    const r = random(9500); let a = 0, b = 0;
    for (let i = 0; i < 3000; i++) { const checks = Array.from({ length: k + 9 }, (_, t) => ({ week: t, score: Math.max(0, Math.round(40 + up * Math.min(t, k) + 8 * r.n())) })), plan = { goal: Math.round(48 + up * k), goalWeek: 24, changes: [], spread: 8 }; if (before(checks, plan)) a++; if (now(checks, plan)) b++; }
    console.log(`${up} a week for ${k} weeks`.padEnd(24), "before", pc(a / 3000), " now", pc(b / 3000));
  }
  console.log("\nOne look after 15 weeks: children on course who are told so, and how often 'on course' is right");
  for (const [i, w] of WORLDS.entries()) {
    const r = random(9600 + i), n = { on: 0, a: 0, ar: 0, b: 0, br: 0 };
    for (let k = 0; k < 3000; k++) { const c = child(r, w), checks = c.checks.filter((x) => x.week <= 15); if (c.onCourse) n.on++; if (before(checks, c.plan)) { n.a++; if (c.onCourse) n.ar++; } if (now(checks, c.plan)) { n.b++; if (c.onCourse) n.br++; } }
    console.log(w.name.padEnd(20), "told: before", pc(n.ar / n.on), " now", pc(n.br / n.on), " right: before", pc(n.ar / n.a), " now", pc(n.br / n.b));
  }
  console.log("\nGrowth now, after 12 checks. Goal 1.3 a week, spread 8, 3000 children each: the middle of what was shown, and how far it usually was from the truth");
  for (const truth of [0, 0.5, 1.3, 2.5]) {
    const r = random(9700), a: number[] = [], b: number[] = [];
    for (let i = 0; i < 3000; i++) { const checks = Array.from({ length: 12 }, (_, t) => ({ week: t, score: Math.max(0, Math.round(45 + truth * t + 8 * r.n())) })), v = read(checks, { goal: 76, goalWeek: 24, changes: [], spread: 8 })!; a.push(v.fit.growth); b.push(v.growth); }
    const say = (x: number[]) => `${(median(x) + 0.0001).toFixed(1).replace("-0.0", "0.0")} give or take ${median(x.map((g) => Math.abs(g - truth))).toFixed(1)}`;
    console.log(`really ${truth} a week`.padEnd(20), "before", say(a), "  now", say(b));
  }
  console.log("\nScores asked about, and slips caught. One score of the first 15 is mistyped");
  for (const [i, w] of WORLDS.entries()) {
    const r = random(9800 + i); let seen = 0, asked = 0, kids = 0, kidsAsked = 0; const slips = { "a digit twice": [0, 0], "a digit lost": [0, 0], "two digits swapped": [0, 0] };
    for (let k = 0; k < 1000; k++) {
      const c = child(r, w), s = c.checks.filter((x) => x.week <= 14).map((x) => ({ day: addWeeks("2026-09-07", x.week), score: x.score })), g = { goal: c.plan.goal, spread: 8 }, q = doubtful(s, g).length;
      seen += s.length; asked += q; kids++; if (q) kidsAsked++;
      const at = Math.floor(r.u() * s.length), t = String(s[at].score); if (t.length !== 2) continue;
      for (const [n, bad] of [["a digit twice", `${t}${t[1]}`], ["a digit lost", t[0]], ["two digits swapped", t[1] + t[0]]] as const) { if (+bad === s[at].score) continue; slips[n][0]++; const x = s.map((o, j) => (j === at ? { ...o, score: +bad } : o)); if (doubtful(x, g).includes(x[at])) slips[n][1]++; }
    }
    console.log(w.name.padEnd(20), `true scores asked about ${(100 * asked / seen).toFixed(2)}%, children asked about ${(100 * kidsAsked / kids).toFixed(1)}%. Caught:`, Object.entries(slips).map(([n, [a, b]]) => `${n} ${pc(b / a).trim()}`).join(", "));
  }
}
