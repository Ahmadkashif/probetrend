import { LetterChange, letterOf, type LetterRow } from "@/product/children";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const { letter: old, child } = letterOf(ws, params.id), letter = ws.data.update<LetterRow>("letter", old.id, await body(LetterChange));
  ws.record("letter.changed", child.name);
  return { letter };
});
export const DELETE = api(({ ws, params }) => { const { letter, child } = letterOf(ws, params.id); ws.data.remove("letter", letter.id); ws.record("letter.deleted", child.name); });
