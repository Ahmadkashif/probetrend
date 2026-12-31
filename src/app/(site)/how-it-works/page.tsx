import type { Metadata } from "next";
import Link from "next/link";
import { Chart, Key } from "@/client/chart";
import { addWeeks } from "@/engine/days";
import { judge, type Goal, type Step } from "@/engine/judge";
export const metadata: Metadata = { title: "How it works", description: "One child's term with probetrend: the first check, six quiet weeks, the answer, a change in teaching, and the letter.", alternates: { canonical: "/how-it-works" } };

const FIRST = "2026-09-14", SCORES = [42, 48, 39, 45, 41, 47, 43, 40, 46, 44, 49, 46, 55, 53, 60, 58, 66, 70, 71, 77, 76];
const GOAL: Goal = { kind: "reading", label: "Reading aloud", unit: "words right in a minute", top: null, spread: 8, goal: 82, goal_day: addWeeks(FIRST, 24) };
const CHANGE: Step = { kind: "change", day: addWeeks(FIRST, 10), text: "Letter tiles before every passage." };
const at = (n: number, steps: Step[] = []) => judge(GOAL, SCORES.slice(0, n).map((score, i) => ({ day: addWeeks(FIRST, i), score })), steps, addWeeks(FIRST, n - 1));
const WEEKS: { when: string; title: string; n: number; steps?: Step[]; text: string }[] = [
  { when: "September 14", title: "Set the goal", n: 1, text: "Add the child by first name or nickname. Choose what you check, type the first score, the goal and its date. You see how much growth that needs each week, next to what children in special education gained in a published study." },
  { when: "The first weeks", title: "Hear nothing", n: 4, text: "Give your usual check once a week and type in the score. Before six checks probetrend says it is too early. That is on purpose: at this point any answer would be a guess." },
  { when: "November 23", title: "Get an answer", n: 11, text: "The line through eleven scores rises too slowly. A single high week doesn't hide it, just as a single low one doesn't cause alarm." },
  { when: "The same day", title: "Write down the change", n: 11, steps: [CHANGE], text: "You decide what to do. probetrend doesn't choose a method. Write one line about it, and the count starts again for the new teaching." },
  { when: "February 1", title: "See whether it worked", n: 21, steps: [CHANGE], text: "Ten checks later the line has bent upward. Draft the letter to the parents from the chart, change what you like, and print it." },
];
export default function Page() {
  return (
    <main className="how">
      <div className="how-head"><h1>One child, one term</h1><p>The scores below are made up. The answers under them are what probetrend says at each point, worked out as this page was made.</p><Key /></div>
      <ol className="term">{WEEKS.map((w, i) => { const j = at(w.n, w.steps); return (
        <li key={i}><div><p className="when">{w.when}</p><h2>{w.title}</h2><p>{w.text}</p></div>
          <figure><Chart checks={j.checks} plan={j.plan!} first={FIRST} unit={GOAL.unit} label={`${w.when}: ${j.head}`} scale={[28, 90]} notes={w.steps ? [{ week: 10, text: "teaching changed" }] : []} /><figcaption data-state={j.state}><b>{j.head}.</b> {j.text}</figcaption></figure></li>); })}</ol>
      <section className="after"><div><h2>What it won&apos;t do</h2><ul><li>Give you tests, passages or norms.</li><li>Compare one child with another.</li><li>Diagnose, or say which method to use.</li><li>Send anything to parents for you.</li></ul></div>
        <div><h2>What you need</h2><ul><li>A short check you can repeat with material of equal difficulty.</li><li>About a minute for each child and check, once a week.</li><li>A goal you believe in. The answer is only as sensible as the goal.</li></ul><p><Link className="button" href="/sign-up">Create account</Link></p></div></section>
    </main>
  );
}
