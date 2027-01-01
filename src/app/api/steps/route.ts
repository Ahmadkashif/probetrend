import { goalOf, NewStep, notAhead, type StepRow } from "@/product/children";
import { api } from "@/server/api";

export const POST = api(async ({ ws, body }) => {
  const given = await body(NewStep), goal = goalOf(ws, given.goal_id);
  notAhead(ws, given.day);
  const step = ws.data.insert<StepRow>("step", { ...given, by_name: ws.user.name });
  ws.record(given.kind === "change" ? "teaching.changed" : "teaching.kept", `${goal.child.name}, ${goal.label}`, undefined, { day: given.day, text: given.text });
  return { step };
});
