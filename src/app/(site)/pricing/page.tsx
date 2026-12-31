import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
export const metadata: Metadata = { title: "Pricing", description: "$15 a month for one tutor, $49 for a practice, $129 for a centre. 30 days free, no card.", alternates: { canonical: "/pricing" } };
const WHO: Record<string, string> = { tutor: "You work alone.", practice: "A few tutors and their children.", centre: "A learning centre or a small school." };
export default function Page() {
  return (
    <main className="prices">
      <div className="prices-head"><h1>Pay for the practice, not for each child</h1><p>Every plan does everything. They differ only in size. Children who have finished don&apos;t count.</p></div>
      <div className="rack">{product.plans.map((p) => <section key={p.id} data-plan={p.id} aria-labelledby={`p-${p.id}`}><h2 id={`p-${p.id}`}>{p.name}</h2><p className="amount"><b>${p.monthly}</b> a month</p><p>{WHO[p.id]}</p><ul><li>Up to {p.limits.children} children</li><li>{p.limits.members === 1 ? "One person" : `Up to ${p.limits.members} people`}</li></ul></section>)}</div>
      <div className="prices-foot">
        <section><h2>Free for 30 days</h2><p>With room for {product.trial.limits.children} children and {product.trial.limits.members} people. We don&apos;t ask for a card.</p><p><Link className="button" href="/sign-up">Create account</Link></p></section>
        <section><h2>If you stop</h2><p>You can still open every chart and letter and download everything. You just can&apos;t add scores until you choose a plan.</p></section>
        <section><h2>More than {product.plans[2].limits.children} children?</h2><p><Link href="/contact">Write to us</Link> with the number of children and tutors.</p></section>
      </div>
    </main>
  );
}
