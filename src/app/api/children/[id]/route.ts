import { type Child, ChildChange, childOf, removeChild, tracks, tutorFor, tutorsOf } from "@/product/children";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";
import { today } from "@/server/zone";

export const GET = api(({ ws, params }) => { const child = childOf(ws, params.id); return { child, checks: tracks(ws, child.id, today(ws)).map(({ goal, scores, steps, judged }) => ({ goal, scores, steps, answer: { state: judged.state, head: judged.head, text: judged.text, chance: judged.reading?.chance ?? null } })) }; });

export const PATCH = api(async ({ ws, params, body }) => {
  const old = childOf(ws, params.id), given = await body(ChildChange), { tutor_id, finished, ...rest } = given;
  if (finished === false && old.finished) assertRoom(ws.id, "children");
  const child = ws.data.update<Child>("child", old.id, { ...rest, ...(finished === undefined ? {} : { finished }), ...(tutor_id !== undefined && ws.role === "owner" ? { tutor_id: tutorFor(ws, tutor_id) } : {}) });
  const who = (id: string | null) => tutorsOf(ws).find((t) => t.id === id)?.name ?? "nobody";
  if (child.tutor_id !== old.tutor_id) ws.record("child.given", child.name, who(old.tutor_id), who(child.tutor_id));
  if (child.finished !== old.finished) ws.record(child.finished ? "child.finished" : "child.back", child.name);
  if (child.name !== old.name || child.note !== old.note) ws.record("child.changed", child.name, { name: old.name, note: old.note }, { name: child.name, note: child.note });
  return { child };
});

export const DELETE = api(({ ws, params }) => { removeChild(ws, childOf(ws, params.id)); });
