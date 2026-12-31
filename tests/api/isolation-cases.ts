import { pdf, type Person, upload } from "./helpers";

/** A child with a check, for tests. */
export async function childWithCheck(p: Person, name = "SECRET-A", more: Record<string, unknown> = {}) {
  const { child } = await p.ok("POST", "/api/children", { name });
  const { goal } = await p.ok("POST", "/api/goals", { child_id: child.id, kind: "reading", goal: 80, goal_day: "2027-06-04", start: 40, start_day: "2026-09-04", ...more });
  return { child, goal, detail: await p.ok("GET", `/api/children/${child.id}`) };
}

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/children/[id]": { make: async (p) => `/api/children/${(await childWithCheck(p)).child.id}`, change: { name: "stolen" } },
  "/api/goals/[id]": { make: async (p) => `/api/goals/${(await childWithCheck(p)).goal.id}`, change: { goal: 1, goal_day: "2027-07-01" } },
  "/api/scores/[id]": { make: async (p) => `/api/scores/${(await childWithCheck(p)).detail.checks[0].scores[0].id}`, change: { day: "2026-09-05", score: 1 } },
  "/api/steps/[id]": { make: async (p) => `/api/steps/${(await p.ok("POST", "/api/steps", { goal_id: (await childWithCheck(p)).goal.id, kind: "change", day: "2026-10-01", text: "SECRET-A" })).step.id}` },
  "/api/letters/[id]": { make: async (p) => `/api/letters/${(await p.ok("POST", "/api/letters", { child_id: (await childWithCheck(p)).child.id, kind: "parents" })).letter.id}`, change: { body: "stolen" } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/contact"];
