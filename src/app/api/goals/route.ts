import { childOf, goalFrom, type GoalRow, NewGoal, notAhead, putScore } from "@/product/children";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { today } from "@/server/zone";

export const POST = api(async ({ ws, body }) => {
  const given = await body(NewGoal), child = childOf(ws, given.child_id), start = given.start_day ?? today(ws);
  notAhead(ws, start);
  if (given.goal_day <= start) throw new Oops(400, "The goal date must be after the first check.");
  const row = goalFrom(given);
  if (ws.data.list<GoalRow>("goal", { where: { child_id: child.id } }).some((g) => g.label.toLowerCase() === row.label.toLowerCase())) throw new Oops(409, `${child.name} already has a check called ${row.label}. Give this one another name.`);
  const goal = db().transaction(() => {
    const g = ws.data.insert<GoalRow>("goal", { ...row, child_id: child.id });
    if (given.start !== null && given.start !== undefined) putScore(ws, g, start, given.start);
    ws.record("goal.set", `${child.name}, ${g.label}`, undefined, { goal: g.goal, by: g.goal_day });
    return g;
  })();
  return { goal };
});
