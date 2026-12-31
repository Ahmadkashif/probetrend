import type { Metadata } from "next";
import Link from "next/link";
import { ImportForm } from "@/client/practice-forms";
export const metadata: Metadata = { title: "Bring in scores" };
export default function Page() {
  return <><p className="back"><Link href="/app">This week</Link></p><h1>Bring in scores</h1><div className="aside"><div><p>One line for each score, with the headings child, date and score. Add a column called check if a child has more than one. Children and their goals must be here first.</p><ImportForm /></div>
    <aside><table><caption>A sheet that works</caption><thead><tr><th>child</th><th>check</th><th>date</th><th>score</th></tr></thead><tbody>{[["Maya", "Reading aloud", "10/15/2026", 41], ["Maya", "Reading aloud", "10/22/2026", 47], ["Maya", "Made-up words", "10/22/2026", 29], ["Omar", "Spelling", "10/22/2026", 30]].map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></aside></div></>;
}
