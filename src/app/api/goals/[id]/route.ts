import { GoalChange, goalOf, type GoalRow, type ScoreRow } from "@/product/children";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = goalOf(ws, params.id), given = await body(GoalChange);
  if (old.top !== null && given.goal > old.top) throw new Oops(400, `The goal can't be over the top score of ${old.top}.`);
  const first = ws.data.list<ScoreRow>("score", { where: { goal_id: old.id }, order: "day", limit: 1 })[0];
  if (first && given.goal_day <= first.day) throw new Oops(400, "The goal date must be after the first check.");
  const goal = ws.data.update<GoalRow>("goal", old.id, given);
  ws.record("goal.changed", `${old.child.name}, ${old.label}`, { goal: old.goal, by: old.goal_day }, { goal: goal.goal, by: goal.goal_day });
  return { goal };
});
export const DELETE = api(({ ws, params }) => { const g = goalOf(ws, params.id); ws.data.remove("goal", g.id); ws.record("goal.deleted", `${g.child.name}, ${g.label}`); });
