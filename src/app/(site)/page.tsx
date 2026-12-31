import type { Metadata } from "next";
import Link from "next/link";
import { Demo } from "@/client/demo";
import { Chart } from "@/client/chart";
import { addWeeks } from "@/engine/days";
import { judge, type Goal } from "@/engine/judge";
import { draft } from "@/engine/letter";
import { AFTER, RULES } from "@/product/facts";
import { KIDS } from "@/product/seed";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const FIRST = "2026-09-14";
/** Theo from the sample, with fixed days, so the page doesn't change with the calendar. */
function theo() {
  const c = KIDS.find((k) => k.name === "Theo")!.checks[0], n = c.scores.length, at = n - 1 - c.steps![0][0];
  const goal: Goal = { kind: "reading", label: "Reading aloud", unit: "words right in a minute", top: null, spread: 8, goal: c.goal, goal_day: addWeeks(FIRST, n - 1 + c.left) };
  const scores = c.scores.map((score, i) => ({ day: addWeeks(FIRST, i), score })), steps = [{ kind: "change" as const, day: addWeeks(FIRST, at), text: c.steps![0][2] }];
  return { goal, scores, steps, at, judged: judge(goal, scores, steps, addWeeks(FIRST, n - 1)), today: addWeeks(FIRST, n - 1) };
}

export default function Home() {
  const t = theo(), letter = draft("parents", "Theo", "Your practice", t.today, [t]).split("\n\n");
  return (
    <main>
      <Demo><h1>One bad week, or time to change the teaching?</h1><p>Type in the short checks you already give. probetrend tells you when to change, when to wait, and what to tell the parents.</p></Demo>

      <section className="strips" aria-labelledby="strips">
        <h2 id="strips">Children on course who were told to change</h2>
        <p>Scores jump by eight words from week to week for no reason. Look every Friday, and most rules will sooner or later see trouble that isn&apos;t there.</p>
        <ul>{RULES.map((r) => <li key={r.id} data-ours={r.id === "probetrend" || undefined}><i style={{ width: `${r.wrong}%` }} /><b>{r.wrong}%</b><span>{r.name}</span></li>)}</ul>
        <p className="fine">3,000 made-up children with growth and scatter from published studies, checked weekly to week 14. Rules that shout more also find more of the children who fall short: {RULES.map((r) => `${r.name.toLowerCase().replace("under the line", "")} ${r.caught}%`.replace("  ", " ")).join(", ")}. <Link href="/method">All results, and what they can&apos;t show</Link></p>
      </section>

      <section className="bend" aria-labelledby="bend">
        <div className="bend-chart"><Chart checks={t.judged.checks} plan={t.judged.plan!} first={FIRST} unit={t.goal.unit} label="Theo, a made-up child. The line bends where the teaching changed" notes={[{ week: t.at, text: "two sessions a week" }]} /></div>
        <div><h2 id="bend">Change the teaching and the line bends</h2>
          <p>Write down what you did and when. From that day only the new teaching is judged. The weeks that didn&apos;t work no longer drag the answer down.</p>
          <p>If the new plan doesn&apos;t work either, you hear it: {AFTER.ours}% of the time within nine weeks. Waiting for four in a row finds {AFTER.four}%.</p></div>
      </section>

      <section className="home-letter" aria-labelledby="paper">
        <div className="paper">{letter.map((p, i) => { const [h, ...rest] = p.split("\n"); return i === 0 ? <p key={i} className="paper-title">{p}</p> : <div key={i}>{rest.length ? <><b>{h}</b>{rest.map((l, k) => <p key={k}>{l}</p>)}</> : <p>{p}</p>}</div>; })}</div>
        <div className="beside"><h2 id="paper">&ldquo;Is it working?&rdquo;</h2><p>The question comes from a parent at the door, or from a school with a meeting on Thursday. This letter was drafted from the chart above. You change the words, print it, and send it yourself.</p><p>The meeting page has the numbers a school asks for, and what the three and four in a row rules say.</p></div>
      </section>

      <section className="friday" aria-labelledby="friday">
        <h2 id="friday">Friday afternoon, all your children, one screen</h2>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/shots/week.webp" width={1200} height={760} loading="lazy" alt="The screen called This week, with made-up children in groups: change something, not clear yet, on course. Each has a box for today's score" />
        <ul><li>Words read, made-up words, word lists, spelling, maths facts, accuracy, or a check of your own.</li><li>Tutors see only their own children.</li><li>Your old scores come in from a spreadsheet.</li><li>No tests are included. Use the ones you have the right to use.</li></ul>
      </section>

      <section className="end"><h2>Try it with three children for a term</h2><p>Free for 30 days, no card. Then $49 a month for a practice, or $15 if you work alone.</p><p><Link className="button" href="/sign-up">Create account</Link> <Link href="/pricing">See the plans</Link></p></section>
    </main>
  );
}
