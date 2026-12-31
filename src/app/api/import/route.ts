import { z } from "zod";
import { readSheet } from "@/engine/sheet";
import { goalOf, matchSheet, putScore } from "@/product/children";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";

const Sheet = z.object({ text: z.string().min(1, "Paste your scores or choose a file").max(1_000_000), dates: z.enum(["month", "day"]).default("month"), save: z.boolean().default(false) });

/** Looks first. With `save`, stores every line, and refuses if any line is wrong, so nothing is half done. */
export const POST = api(async ({ ws, body }) => {
  const { text, dates, save } = await body(Sheet), sheet = readSheet(text, dates);
  if (sheet.lines.length > 5000) throw new Oops(400, "That is more than 5,000 lines. Bring them in in parts.");
  const plan = matchSheet(ws, sheet.lines), faults = [...sheet.faults, ...plan.faults].sort((a, b) => a.row - b.row);
  if (!save) return { ...plan, faults, dayFirst: sheet.dayFirst };
  if (faults.length) throw new Oops(400, `Nothing was saved. ${faults.length} ${faults.length === 1 ? "line needs" : "lines need"} a fix.`);
  db().transaction(() => { for (const r of plan.ready) putScore(ws, goalOf(ws, r.goal_id), r.day, r.score); })();
  if (plan.ready.length) ws.record("scores.brought in", `${plan.ready.length} scores`);
  return { saved: plan.ready.length };
});
