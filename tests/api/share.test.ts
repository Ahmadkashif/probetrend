import { expect, test } from "vitest";
import { shareable } from "@/product/shares";
import { db } from "@/server/db";
import { signUp } from "./helpers";

test("nothing about a child can be opened by a link", async () => {
  expect(shareable).toEqual([]);
  const p = await signUp(), { child } = await p.ok("POST", "/api/children", { name: "Maya" });
  for (const kind of ["child", "goal", "score", "letter"]) expect([kind, (await p.post("/api/shares", { kind, id: child.id, do: "make" })).status]).toEqual([kind, 400]);
  expect(db().prepare("select count(*) n from share").get()).toEqual({ n: 0 });
});
