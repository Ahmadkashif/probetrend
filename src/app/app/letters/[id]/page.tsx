import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { Chart, Key } from "@/client/chart";
import { LetterForm } from "@/client/practice-forms";
import { weeksBetween } from "@/engine/days";
import { judge } from "@/engine/judge";
import { letterOf, tracks } from "@/product/children";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Letter" };

export default async function Page({ params }: PageProps<"/app/letters/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, got = (() => { try { return letterOf(ws, id); } catch { return null; } })();
  if (!got) notFound();
  const { letter, child } = got;
  // The charts stop at the day of the letter, so an old letter still matches its words.
  const all = tracks(ws, child.id, letter.day).map((t) => { const scores = t.scores.filter((s) => s.day <= letter.day), steps = t.steps.filter((s) => s.day <= letter.day); return { ...t, steps, judged: judge(t.goal, scores, steps, letter.day) }; }).filter((t) => t.judged.plan);
  return (
    <>
      <div className="no-print"><p className="back"><Link href={`/app/children/${child.id}`}>{child.name}</Link></p><h1>{letter.kind === "parents" ? "Letter to the parents" : "Meeting page"}</h1><p>This is a draft from the chart. Read it before you send it.</p></div>
      <div className="letter">
        <LetterForm id={letter.id} body={letter.body} />
        <div className="letter-charts">{all.map((t) => <figure key={t.goal.id}><figcaption>{t.goal.label}, {t.goal.unit}</figcaption><Chart checks={t.judged.checks} plan={t.judged.plan!} first={t.judged.first!} unit={t.goal.unit} label={t.goal.label} top={t.goal.top} notes={t.steps.filter((s) => s.kind === "change").map((s) => ({ week: weeksBetween(t.judged.first!, s.day), text: "teaching changed" }))} /></figure>)}{all.length > 0 && <Key />}</div>
      </div>
      <p className="no-print"><Do path={`/api/letters/${letter.id}`} method="DELETE" confirm="Delete this letter?" then={`/app/children/${child.id}`}>Delete letter</Do></p>
    </>
  );
}
