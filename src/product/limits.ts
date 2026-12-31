import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. Finished children don't count. */
export const counters: Record<string, (workspaceId: string) => number> = {
  children: (id) => (db().prepare("select count(*) n from child where workspace_id = ? and finished = 0").get(id) as { n: number }).n,
};
