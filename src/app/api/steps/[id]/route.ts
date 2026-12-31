import { under } from "@/product/children";
import { api } from "@/server/api";

export const DELETE = api(({ ws, params }) => { const { row, goal } = under(ws, "step", params.id); ws.data.remove("step", row.id); ws.record("teaching.note deleted", `${goal.child.name}, ${goal.label}`, { day: row.day, text: row.text }); });
