import { draft } from "@/engine/letter";
import { childOf, type LetterRow, NewLetter, tracks } from "@/product/children";
import { api } from "@/server/api";
import { today } from "@/server/zone";

export const POST = api(async ({ ws, body }) => {
  const given = await body(NewLetter), child = childOf(ws, given.child_id), day = today(ws);
  const letter = ws.data.insert<LetterRow>("letter", { child_id: child.id, kind: given.kind, day, body: draft(given.kind, child.name, ws.name, day, tracks(ws, child.id, day)) });
  ws.record("letter.written", child.name);
  return { letter };
});
