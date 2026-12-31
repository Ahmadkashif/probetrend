import { isDay } from "./days.ts";

export type Line = { row: number; child: string; check: string; day: string; score: number };
export type Sheet = { lines: Line[]; faults: { row: number; text: string }[]; dayFirst: boolean };

/** Splits CSV, or cells copied from a spreadsheet, which come with tabs. */
export function cells(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, ""), head = clean.slice(0, clean.search(/[\r\n]|$/));
  const sep = [",", "\t", ";"].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [[]]; let cell = "", open = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (open) { if (c === '"' && clean[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') open = false; else cell += c; }
    else if (c === '"' && !cell.trim()) { open = true; cell = ""; }
    else if (c === sep) { rows[rows.length - 1].push(cell.trim()); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && clean[i + 1] === "\n") i++; rows[rows.length - 1].push(cell.trim()); rows.push([]); cell = ""; }
    else cell += c;
  }
  rows[rows.length - 1].push(cell.trim());
  return rows;
}

const NAMES = { child: ["child", "student", "name", "pupil", "learner"], check: ["check", "measure", "probe", "test", "skill", "assessment"], day: ["date", "day"], score: ["score", "result", "value", "wcpm"] };
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function readDay(s: string, dayFirst: boolean): string | null {
  const pad = (n: string | number) => String(n).padStart(2, "0"), year = (y: string) => (y.length === 2 ? `20${y}` : y);
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s), day: string | null = null;
  if (m) day = `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(s))) day = dayFirst ? `${year(m[3])}-${pad(m[2])}-${pad(m[1])}` : `${year(m[3])}-${pad(m[1])}-${pad(m[2])}`;
  else if ((m = /^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i.exec(s)) && MONTHS.includes(m[1].toLowerCase())) day = `${m[3]}-${pad(MONTHS.indexOf(m[1].toLowerCase()) + 1)}-${pad(m[2])}`;
  else if ((m = /^(\d{1,2})[ -]([a-z]{3})[a-z]*[ -](\d{4})$/i.exec(s)) && MONTHS.includes(m[2].toLowerCase())) day = `${m[3]}-${pad(MONTHS.indexOf(m[2].toLowerCase()) + 1)}-${pad(m[1])}`;
  return day && isDay(day) ? day : null;
}

/** Reads a sheet with a heading row and the columns child, check, date and score, in any order. */
export function readSheet(text: string, dates: "month" | "day" = "month"): Sheet {
  const rows = cells(text), top = rows.findIndex((r) => r.some(Boolean)), faults: Sheet["faults"] = [], lines: Line[] = [];
  if (top < 0) return { lines, faults: [{ row: 1, text: "The sheet is empty." }], dayFirst: false };
  const head = rows[top].map((c) => c.toLowerCase());
  const find = (k: keyof typeof NAMES) => { const exact = head.findIndex((h) => NAMES[k].includes(h)); return exact >= 0 ? exact : head.findIndex((h) => NAMES[k].some((n) => h.split(/[^a-z]+/).includes(n))); };
  const col = { child: find("child"), check: find("check"), day: find("day"), score: find("score") };
  const missing = (["child", "day", "score"] as const).filter((k) => col[k] < 0);
  if (missing.length) return { lines, faults: [{ row: top + 1, text: `The first line needs headings for child, date and score. Missing: ${missing.map((m) => (m === "day" ? "date" : m)).join(", ")}.` }], dayFirst: false };
  // 13/02/2027 can only be day first, so the whole sheet must be.
  const body = rows.slice(top + 1).map((r, i) => ({ r, row: top + 2 + i })).filter((x) => x.r.some(Boolean));
  const parts = body.map((x) => /^(\d{1,2})[/.-](\d{1,2})[/.-]\d/.exec(x.r[col.day] ?? "")).filter((m) => !!m);
  const dayFirst = parts.some((m) => +m[1] > 12) || (dates === "day" && !parts.some((m) => +m[2] > 12));
  for (const { r, row } of body) {
    const child = r[col.child] ?? "", check = col.check < 0 ? "" : (r[col.check] ?? ""), rawDay = r[col.day] ?? "", raw = (r[col.score] ?? "").replace(/%$/, "").trim(), day = readDay(rawDay, dayFirst);
    if (!child) faults.push({ row, text: "No child's name." });
    else if (!day) faults.push({ row, text: rawDay ? `"${rawDay.slice(0, 30)}" is not a date we can read. Use 2027-02-13.` : "No date." });
    else if (!/^\d+(\.\d+)?$/.test(raw)) faults.push({ row, text: raw ? `"${raw.slice(0, 30)}" is not a score.` : "No score." });
    else lines.push({ row, child, check, day, score: Number(raw) });
  }
  return { lines, faults, dayFirst };
}
