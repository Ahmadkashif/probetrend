import Link from "next/link";
import { one } from "@/engine/judge";
import type { Track } from "@/product/children";

export const STATES = [
  ["change", "Change something"], ["past", "Set the next goal"], ["reached", "Goal reached"], ["unclear", "Not clear yet"], ["on course", "On course"], ["early", "Too early to say"], ["none", "No scores yet"],
] as const;

/** One check of one child, with its box for today's score. */
export function Row({ child, tutor, track: t }: { child: { id: string; name: string }; tutor: string | null; track: Track }) {
  const last = t.judged.last;
  return (
    <li className="kid">
      <Link href={`/app/children/${child.id}`}><b>{child.name}</b> <span>{t.goal.label}</span></Link>
      <p>{t.judged.text}{tutor && <small> With {tutor}.</small>}</p>
      <label><span className="hide">{child.name}, {t.goal.label}, new score</span><input name={`g:${t.goal.id}`} type="number" min={0} max={t.goal.top ?? undefined} step="any" inputMode="decimal" autoComplete="off" /><small>{last ? `last ${one(last.score)}` : "first"}</small></label>
    </li>
  );
}
