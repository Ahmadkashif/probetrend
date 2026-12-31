"use client";
import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import { Chart, type ChartProps } from "./chart";

/** The chart with cards that move up and down by pointer or arrow keys. */
export function Pocket({ scale: [lo, hi], onMove, ...chart }: ChartProps & { scale: [number, number]; onMove: (index: number, score: number) => void }) {
  const { checks, unit } = chart, box = useRef<HTMLDivElement>(null), held = useRef<number | null>(null);
  const clamp = (n: number) => Math.round(Math.min(hi, Math.max(lo, n)));
  const move = (e: PointerEvent) => {
    if (held.current === null || !box.current) return;
    const b = box.current.getBoundingClientRect();
    onMove(held.current, clamp(hi - ((e.clientY - b.top) / b.height) * (hi - lo)));
  };
  const drop = () => { held.current = null; };
  const key = (i: number) => (e: KeyboardEvent) => {
    const by = ({ ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 } as Record<string, number>)[e.key];
    if (!by) return;
    e.preventDefault(); onMove(i, clamp(checks[i].score + by));
  };
  return <Chart {...chart} scale={[lo, hi]} field={{ ref: box, onPointerMove: move, onPointerUp: drop, onPointerCancel: drop }} cards={({ x, y }) => checks.map((c, i) => (
    <span key={i} className="card" role="slider" tabIndex={0} aria-label={`Week ${Math.round(c.week) + 1}`} aria-orientation="vertical" aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={c.score} aria-valuetext={`${c.score} ${unit}`} style={{ left: `${x(c.week)}%`, top: `${y(c.score)}%` }}
      onKeyDown={key(i)} onPointerDown={(e) => { held.current = i; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus(); }}><b>{c.score}</b></span>))} />;
}
