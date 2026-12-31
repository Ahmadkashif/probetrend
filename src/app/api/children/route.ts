import { addChild, childrenOf, NewChild } from "@/product/children";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ children: childrenOf(ws) }));
export const POST = api(async ({ ws, body }) => ({ child: addChild(ws, await body(NewChild)) }));
