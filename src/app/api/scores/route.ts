import { goalOf, NewScores, notAhead, putScore } from "@/product/children";
import { api } from "@/server/api";
import { db } from "@/server/db";

/** One day's scores for many children. All are saved, or none. */
export const POST = api(async ({ ws, body }) => {
  const given = await body(NewScores);
  notAhead(ws, given.day);
  let added = 0, changed = 0;
  db().transaction(() => {
    for (const s of given.scores) {
      const g = goalOf(ws, s.goal_id), got = putScore(ws, g, given.day, s.score), who = `${g.child.name}, ${g.label}`;
      if (got === "new") { added++; ws.record("score.added", who, undefined, { day: given.day, score: s.score }); }
      else if (got !== "same") { changed++; ws.record("score.changed", who, { day: given.day, score: got.was }, { day: given.day, score: s.score }); }
    }
  })();
  return { added, changed };
});
