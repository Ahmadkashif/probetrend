"use client";
import { type ReactNode, useState } from "react";
import { addWeeks } from "@/engine/days";
import { judge, type Goal } from "@/engine/judge";
import { Pocket } from "./pocket";
import { Do } from "./account-forms";

const FIRST = "2026-09-14", START = [38, 45, 41, 51, 49, 58, 50, 52, 51];
const GOAL: Goal = { kind: "reading", label: "Reading aloud", unit: "words right in a minute", top: null, spread: 8, goal: 65, goal_day: addWeeks(FIRST, 12) };
const PLAN = { goal: 65, goalWeek: 12, changes: [], spread: 8 };

/** The first screen: a pocket chart the visitor can move, answered by the engine the product uses. */
export function Demo({ children }: { children: ReactNode }) {
  const [scores, set] = useState(START);
  const j = judge(GOAL, scores.map((score, i) => ({ day: addWeeks(FIRST, i), score })), [], addWeeks(FIRST, scores.length - 1));
  const moved = scores.some((s, i) => s !== START[i]), p = j.reading!.chance;
  return (
    <section className="hero" aria-label="Try it">
      <div className="hero-words">{children}<div className="hero-do"><Do path="/api/sample" then="/app">Open the sample practice</Do></div></div>
      <Pocket className="big" checks={scores.map((score, week) => ({ week, score }))} plan={PLAN} first={FIRST} unit={GOAL.unit} label="A made-up child, nine weeks of reading aloud" scale={[30, 82]} onMove={(i, s) => set((old) => old.map((v, k) => (k === i ? s : v)))} />
      <div className="answer" data-state={j.state}>
        <p className="tip">{moved ? <button type="button" className="plain" onClick={() => set(START)}>Put the cards back</button> : "Drag a card up or down. The scores are made up."}</p>
        <div role="status"><h2>{j.head}</h2><p>{j.text}</p></div>
        <div className="meter" aria-hidden="true"><i style={{ left: `${Math.min(98, Math.max(2, p * 100))}%` }} /><span>falls short</span><span>reaches it</span></div>
        <p className="other">The usual three in a row rule says: <b>{j.rules!.three}</b>.</p>
      </div>
    </section>
  );
}
