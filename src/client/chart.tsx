import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";
import { addWeeks, shortDay } from "@/engine/days";
import { one } from "@/engine/judge";
import { aim } from "@/engine/rules";
import { read, type Check, type Plan } from "@/engine/trend";

export type ChartProps = {
  checks: Check[]; plan: Plan; first: string; unit: string; label: string; top?: number | null;
  notes?: { week: number; text: string }[];
  /** Keeps the scale still, for a chart that moves or one that is compared with another. */
  scale?: [number, number];
  className?: string;
};

/** Round steps for the pockets: five or six of them. */
function steps(lo: number, hi: number) {
  const raw = (hi - lo) / 5, unit = 10 ** Math.floor(Math.log10(raw)), size = [1, 2, 5, 10].map((m) => m * unit).find((s) => s >= raw)!;
  return Array.from({ length: 12 }, (_, i) => Math.ceil(lo / size) * size + i * size).filter((s) => s <= hi);
}

type Cards = (at: { x: (week: number) => number; y: (score: number) => number }) => ReactNode;
/** The pocket chart: a card for each check, the child's line, and the ribbon to the goal. Drawn by the same sums as the answer. It needs nothing in the browser. */
export function Chart({ checks, plan, first, unit, label, top, notes = [], scale, className = "", field, cards }: ChartProps & { field?: ComponentPropsWithRef<"div">; cards?: Cards }) {
  const last = checks.length ? checks[checks.length - 1].week : 0, end = Math.max(plan.goalWeek, last), r = read(checks, plan);
  const scores = checks.map((c) => c.score), min = Math.min(plan.goal, ...scores), max = Math.max(plan.goal, ...scores), room = Math.max((max - min) * 0.16, 2);
  // Room for where the line is heading, within reason.
  const high = Math.max(max + room, r ? Math.min(r.fit.at(end).middle + room / 2, max + room * 2.5) : 0);
  const [lo, hi] = scale ?? [Math.max(0, min - room), top ? Math.min(top * 1.08, high) : high];
  const x = (w: number) => (3 + (92 * (w + 0.5)) / (end + 1)), y = (s: number) => 100 - (100 * (s - lo)) / (hi - lo);
  const pt = (w: number, s: number) => `${x(w).toFixed(2)},${y(s).toFixed(2)}`;
  const bends = plan.changes.filter((c) => c > 0 && c < last), past = [0, ...bends, last], line = r && checks.length > 1 ? r.fit : null;
  const steady = Array.from({ length: 25 }, (_, i) => (last * i) / 24), ahead = plan.goalWeek > last ? Array.from({ length: 13 }, (_, i) => last + ((plan.goalWeek - last) * i) / 12) : [];
  const band = (ws: number[]) => line && ws.length ? [...ws.map((w) => pt(w, line.at(w).middle + 1.28 * line.at(w).error)), ...[...ws].reverse().map((w) => pt(w, line.at(w).middle - 1.28 * line.at(w).error))].join(" ") : "";
  const ribbon = checks.length ? aim(checks, plan) : null;
  const say = `${label}. ${checks.length} scores in ${unit}${checks.length ? `, from ${one(scores[0])} to ${one(scores[scores.length - 1])}` : ""}. Goal ${one(plan.goal)}${line ? `. The child's line is now at ${one(line.at(last).middle)}` : ""}.`;
  return (
    <div className={`pocket ${className}`} style={{ "--span": Math.max(end + 1, 8) } as CSSProperties} role={cards ? "group" : "img"} aria-label={say}>
      <div className="pocket-field" {...field}>
        {steps(lo, hi).filter((s) => y(s) < 93).map((s) => <span key={s} className="strip" style={{ top: `${y(s)}%` }} aria-hidden="true"><b>{one(s)}</b></span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {line && <polygon className="band" points={band(steady)} />}
          {line && ahead.length > 0 && <polygon className="band ahead" points={band(ahead)} />}
          {ribbon && <line className="ribbon" x1={x(ribbon.week)} y1={y(ribbon.score)} x2={x(plan.goalWeek)} y2={y(plan.goal)} />}
          {line && <polyline className="child" points={past.map((w) => pt(w, line.at(w).middle)).join(" ")} />}
          {line && ahead.length > 0 && <line className="child ahead" x1={x(last)} y1={y(line.at(last).middle)} x2={x(plan.goalWeek)} y2={y(line.at(plan.goalWeek).middle)} />}
        </svg>
        {notes.filter((n) => n.week >= 0 && n.week <= end).map((n, i) => <span key={i} className={n.week < end * 0.45 ? "pin right" : "pin"} style={{ left: `${x(n.week)}%` }} aria-hidden="true"><i>{n.text}</i></span>)}
        <span className="goal" style={{ left: `${x(plan.goalWeek)}%`, top: `${y(plan.goal)}%` }} aria-hidden="true"><b>{one(plan.goal)}</b></span>
        {cards ? cards({ x, y }) : checks.map((c, i) => <span key={i} className="card" aria-hidden="true" title={`${shortDay(addWeeks(first, c.week))}: ${one(c.score)}`} style={{ left: `${x(c.week)}%`, top: `${y(c.score)}%` }}><b>{one(c.score)}</b></span>)}
      </div>
      <p className="days" aria-hidden="true"><span style={{ left: `${x(0)}%` }}>{shortDay(first)}</span>{end > 0 && <span className="far" style={{ left: `${x(plan.goalWeek)}%` }}>{shortDay(addWeeks(first, plan.goalWeek))}</span>}</p>
    </div>
  );
}
export const Key = () => <p className="key"><span className="k-card">one check</span><span className="k-child">the child&apos;s line, and where it may lie</span><span className="k-ribbon">the way to the goal</span></p>;
