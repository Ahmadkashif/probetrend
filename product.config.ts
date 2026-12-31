/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "probetrend",
  /** Short, lower case. Used for cookies and file names. */
  slug: "probetrend",
  port: 5216,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 8, children: 60, storageMb: 1 } } as Plan,
  plans: [
    { id: "tutor", name: "Tutor", monthly: 15, currency: "USD", stripePriceEnv: "STRIPE_PRICE_TUTOR", limits: { members: 1, children: 12, storageMb: 1 } },
    { id: "practice", name: "Practice", monthly: 49, currency: "USD", stripePriceEnv: "STRIPE_PRICE_PRACTICE", limits: { members: 8, children: 60, storageMb: 1 } },
    { id: "centre", name: "Centre", monthly: 129, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CENTRE", limits: { members: 40, children: 300, storageMb: 1 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
