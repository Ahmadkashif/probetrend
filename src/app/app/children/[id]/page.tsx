import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { Chart, Key } from "@/client/chart";
import { AddScore, ChildForm, Doubt, GoalChangeForm, GoalForm, MakeLetter, ScoreRow, StepForm } from "@/client/practice-forms";
import { addWeeks, sayDay, weeksBetween } from "@/engine/days";
import { one } from "@/engine/judge";
import { GROWTH } from "@/engine/kinds";
import { childOf, type LetterRow, type Track, tracks, tutorsOf } from "@/product/children";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Child" };

function Check({ t, day }: { t: Track; day: string }) {
  const { goal: g, judged: j, scores, steps } = t, r = j.reading, id = `c-${g.id}`, live = r && r.used >= 6;
  return (
    <section className="check" aria-labelledby={id} data-state={j.state}>
      <div className="check-top"><h2 id={id}>{g.label}</h2><p>{g.unit}. Goal {one(g.goal)} by {sayDay(g.goal_day, true)}.</p></div>
      <div className="answer" data-state={j.state}><h3>{j.head}</h3><p>{j.text}</p>
        {scores.filter((s) => j.doubts.includes(s)).map((s) => <Doubt key={s.id} id={s.id} day={s.day} score={s.score} says={sayDay(s.day, true)} />)}
        {live && <dl><div><dt>{j.old ? "Growth until then" : "Growth now"}</dt><dd>{one(r.growth)} a week</dd></div>{!["past", "reached"].includes(j.state) && <div><dt>Growth needed</dt><dd>{one(r.needed)} a week</dd></div>}<div><dt>One score jumps about</dt><dd>{one(r.fit.spread)} either way</dd></div></dl>}
        {live && !j.why && !j.old && Math.abs(r.fit.growth - r.growth) >= 0.3 && <p className="other">The line on the chart leans toward what the goal needs while checks are few. &quot;Growth now&quot; is from the scores alone.</p>}
        {j.rules && r!.used >= 6 && <p className="other">By the handbook rules: three in a row says {j.rules.three}, four in a row says {j.rules.four}.</p>}
      </div>
      {j.plan && <div className="chart"><Chart checks={j.checks} plan={j.plan} first={j.first!} unit={g.unit} label={g.label} top={g.top} notes={steps.filter((s) => s.kind === "change").map((s) => ({ week: weeksBetween(j.first!, s.day), text: "teaching changed" }))} /><Key /></div>}
      <div className="work">
        <div><h3>Add a score</h3><AddScore goalId={g.id} today={day} top={g.top} /></div>
        {scores.length > 0 && <div><h3>Write down what you decide</h3><StepForm goalId={g.id} today={day} pressing={j.state === "change"} /></div>}
        {steps.length > 0 && <div><h3>Decisions</h3><ul className="steps">{[...steps].reverse().map((s) => <li key={s.id}><b>{sayDay(s.day)}, {s.kind === "change" ? "teaching changed" : "carried on"}</b> {s.text} <small>{s.by_name}</small> <Do path={`/api/steps/${s.id}`} method="DELETE" confirm="Delete this note? The line will be worked out again.">Delete</Do></li>)}</ul></div>}
      </div>
      <details><summary>All {scores.length} scores</summary><table className="scores"><caption className="hide">Scores for {g.label}</caption><thead><tr><th scope="col">Day</th><th scope="col">Score</th><th scope="col"><span className="hide">Change</span></th></tr></thead><tbody>{[...scores].reverse().map((s) => <ScoreRow key={s.id} id={s.id} day={s.day} score={s.score} says={sayDay(s.day, true)} asked={j.doubts.includes(s)} />)}</tbody></table></details>
      <details open={j.state === "past" || j.state === "reached"}><summary>Change the goal</summary><GoalChangeForm id={g.id} goal={g.goal} day={g.goal_day} /><Do path={`/api/goals/${g.id}`} method="DELETE" confirm={`Delete ${g.label} with all its scores?`}>Delete this check</Do></details>
    </section>
  );
}

export default async function Page({ params }: PageProps<"/app/children/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  const child = (() => { try { return childOf(ws, id); } catch { return null; } })();
  if (!child) notFound();
  const day = today(ws), all = tracks(ws, child.id, day), letters = ws.data.list<LetterRow>("letter", { where: { child_id: child.id }, desc: true }), people = tutorsOf(ws), tutor = people.find((p) => p.id === child.tutor_id)?.name;
  return (
    <>
      <p className="back"><Link href="/app">This week</Link></p>
      <div className="head"><div><h1>{child.name}</h1><p>{child.finished ? "Finished. " : ""}{tutor ? `With ${tutor}. ` : "No tutor yet. "}{child.note}</p></div></div>
      {all.map((t) => <Check key={t.goal.id} t={t} day={day} />)}
      <section className="set-goal">
        {all.length ? <details><summary>Add another check</summary><Setup childId={child.id} day={day} /></details> : <><h2>What will you check, and what is the goal?</h2><Setup childId={child.id} day={day} /></>}
      </section>
      <section className="letters" aria-labelledby="letters"><div><h2 id="letters">Letters</h2><p>Drafted from the chart. You read it, change it, and send it yourself.</p><p className="do-row"><MakeLetter childId={child.id} kind="parents">Write to the parents</MakeLetter> <MakeLetter childId={child.id} kind="meeting">Write a meeting page</MakeLetter></p></div>
        {letters.length > 0 ? <ul>{letters.map((l) => <li key={l.id}><Link href={`/app/letters/${l.id}`}>{l.kind === "parents" ? "Letter to the parents" : "Meeting page"}</Link> <small>{sayDay(l.day, true)}</small></li>)}</ul> : <p>None yet.</p>}
      </section>
      <section className="tidy"><details><summary>Change name, note{ws.role === "owner" ? " or tutor" : ""}</summary><ChildForm child={child} tutors={ws.role === "owner" ? people : undefined} /></details>
        <p className="do-row">{child.finished ? <Do path={`/api/children/${child.id}`} method="PATCH" body={{ finished: false }}>Bring back</Do> : <Do path={`/api/children/${child.id}`} method="PATCH" body={{ finished: true }}>Mark as finished</Do>} <Do path={`/api/children/${child.id}`} method="DELETE" confirm={`Delete ${child.name} with every score, note and letter? This can't be undone.`} then="/app">Delete child</Do></p></section>
    </>
  );
}
function Setup({ childId, day }: { childId: string; day: string }) {
  return <><GoalForm childId={childId} today={day} in16={addWeeks(day, 16)} />
    <table className="growth"><caption>What children in special education gained in reading aloud, words more each week. <a href="https://www.readnaturally.com/userfiles/ckfiles/files/christ-silberglitt-yeo-cormier.pdf" rel="noreferrer">Christ and others, 2010</a></caption><thead><tr><th scope="col">US grade</th>{GROWTH.map(([g]) => <th scope="col" key={g}>{g}</th>)}</tr></thead><tbody><tr><th scope="row">Fall</th>{GROWTH.map(([g, a]) => <td key={g}>{a}</td>)}</tr><tr><th scope="row">Spring</th>{GROWTH.map(([g, , b]) => <td key={g}>{b}</td>)}</tr></tbody></table></>;
}
