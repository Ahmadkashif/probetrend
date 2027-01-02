import { checkScore, notAhead, ScoreChange, type ScoreRow, under } from "@/product/children";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const { row, goal } = under(ws, "score", params.id), given = await body(ScoreChange);
  if (given.day !== row.day) notAhead(ws, given.day);
  checkScore(goal, given.score);
  if (ws.data.list<ScoreRow>("score", { where: { goal_id: goal.id, day: given.day } }).some((s) => s.id !== row.id)) throw new Oops(409, "There is already a score for that day.");
  const score = ws.data.update<ScoreRow>("score", row.id, { day: given.day, score: given.score, sure: given.sure || (row.sure && given.score === row.score) ? 1 : 0 });
  if (given.sure && row.day === score.day && row.score === score.score) ws.record("score.confirmed", `${goal.child.name}, ${goal.label}`, undefined, { day: score.day, score: score.score });
  else ws.record("score.changed", `${goal.child.name}, ${goal.label}`, { day: row.day, score: row.score }, { day: score.day, score: score.score });
  return { score };
});
export const DELETE = api(({ ws, params }) => { const { row, goal } = under(ws, "score", params.id); ws.data.remove("score", row.id); ws.record("score.deleted", `${goal.child.name}, ${goal.label}`, { day: row.day, score: row.score }); });
