import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Answers about checks, goals, changes, letters, spreadsheets and tutors in probetrend.", alternates: { canonical: "/help" } };
const Q: [string, [string, string][]][] = [
  ["Checks and goals", [
    ["Which checks can I use?", "Any short check that gives a number, where higher is better, and that you can repeat with material of equal difficulty. We supply no tests. Use the ones you have the right to use."],
    ["How do I choose a goal?", "Start from what the child needs, then look at the growth it asks for each week. For reading aloud there is a table of what children in special education gained. More than two words a week is rare."],
    ["Do I have to check every week?", "No. Missed weeks are fine, and so are two checks in a week. Fewer checks just mean a later answer."],
    ["A score was clearly wrong. The child was ill.", "Open the child, then All scores, then Edit. You can correct or delete it. The history keeps what was there before."],
    ["Why does it ask if a score is right?", "The score is so far from the others that it looks like a typing slip, such as 530 for 53. It doesn't count until you put the right one in, or say that it is right."],
  ]],
  ["The answer", [
    ["Why does it say nothing for so long?", "Before six checks the line can point almost anywhere. After a change in teaching it waits for six new ones."],
    ["Our school uses four in a row. Which do I follow?", "The child's page shows both, and so does the meeting page. If a school's plan names a rule, follow the plan."],
    ["It says change something. What should I change?", "That is your decision. More time, smaller steps, more practice of one thing, another way in. Write down what you did, so that the next answer is about that."],
    ["Why is a child who did well not on course?", "Either there was no check in the last four weeks, or growth over the last six checks looks slower than before. The answer says which. The next checks settle it."],
    ["What does it mean by the chance?", "How likely it is that the child's level will be at the goal on the goal date if growth goes on as it is now. It is not about the child's ability."],
  ]],
  ["Letters and spreadsheets", [
    ["Can parents log in?", "No. You print the letter, save it as a PDF from the print window, or copy the text into your own email."],
    ["How do I bring in old scores?", "Add the children and their goals first. Then paste cells with the headings child, date and score. Every line is checked before anything is saved."],
    ["Can I take everything out again?", "Yes. An owner can download the whole practice as spreadsheet files from the Practice page."],
  ]],
  ["People", [
    ["Who sees which child?", "A tutor sees only the children given to them. An owner sees all. An owner gives a child to a tutor on the child's page."],
    ["A tutor leaves. What happens to the children?", "Remove the tutor on the Practice page. They lose access at once. The children stay, and the owner gives them to someone else."],
  ]],
];
export default function Page() {
  return (
    <main className="help"><div className="help-head"><h1>Help</h1><p>Something else? <Link href="/contact">Write to us</Link>.</p><nav aria-label="Topics">{Q.map(([t], i) => <a key={t} href={`#h${i}`}>{t}</a>)}</nav></div>
      <div>{Q.map(([t, qs], i) => <section key={t} id={`h${i}`}><h2>{t}</h2>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>)}</div></main>
  );
}
