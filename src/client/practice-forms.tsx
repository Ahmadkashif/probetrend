"use client";
import { type ReactNode, useId, useState } from "react";
import { KINDS, kindOf } from "@/engine/kinds";
import { Field, Form } from "./form";
import { send } from "./send";

const go = (path: string) => { window.location.assign(path); };
const reload = () => window.location.reload();
/** The day where the reader is, not in Greenwich. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
type Tutor = { id: string; name: string };

export function Text({ label, name, value, rows = 3, max = 500, hint, required = true }: { label: string; name: string; value?: string; rows?: number; max?: number; hint?: string; required?: boolean }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><textarea id={id} name={name} defaultValue={value} rows={rows} maxLength={max} required={required} aria-describedby={hint ? `${id}-hint` : undefined} />{hint && <small id={`${id}-hint`}>{hint}</small>}</p>;
}
function Tutors({ tutors, value }: { tutors: Tutor[]; value?: string | null }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>Tutor</label><select id={id} name="tutor_id" defaultValue={value ?? ""}><option value="">Nobody yet</option>{tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></p>;
}

export function ChildForm({ child, tutors }: { child?: { id: string; name: string; note: string; tutor_id: string | null }; tutors?: Tutor[] }) {
  return (
    <Form button={child ? "Save" : "Add child"} action={async (v) => {
      const body = { name: v.name, note: v.note, ...(tutors ? { tutor_id: v.tutor_id || null } : {}) };
      if (child) { await send(`/api/children/${child.id}`, body, "PATCH"); reload(); }
      else go(`/app/children/${(await send<{ child: { id: string } }>("/api/children", body)).child.id}`);
    }}>
      <Field label="First name or nickname" name="name" defaultValue={child?.name} maxLength={60} hint="No surname needed. It appears in letters." />
      <Text label="Note for yourself" name="note" value={child?.note} rows={2} required={false} hint="Not shown in letters." />
      {tutors && <Tutors tutors={tutors} value={child?.tutor_id} />}
    </Form>
  );
}

export function GoalForm({ childId, today, in16 }: { childId: string; today: string; in16: string }) {
  const [kind, setKind] = useState(KINDS[0].id), [start, setStart] = useState(""), [goal, setGoal] = useState(""), [from, setFrom] = useState(today), [to, setTo] = useState(in16);
  const k = kindOf(kind), own = kind === "own", weeks = (Date.parse(to) - Date.parse(from)) / 604800_000, need = start !== "" && goal !== "" && weeks > 0 ? (Number(goal) - Number(start)) / weeks : null;
  return (
    <Form button="Set goal" className="grid" action={async (v) => {
      await send("/api/goals", { child_id: childId, kind, label: v.label ?? "", unit: v.unit ?? "", top: v.top ? Number(v.top) : null, goal: Number(goal), goal_day: to, start: start === "" ? null : Number(start), start_day: from });
      reload();
    }}>
      <fieldset className="kinds"><legend>What do you check?</legend>{KINDS.map((o) => <label key={o.id}><input type="radio" name="kind" value={o.id} checked={kind === o.id} onChange={() => setKind(o.id)} /><span><b>{o.label}</b><small>{o.hint}</small></span></label>)}</fieldset>
      {own ? <><Field label="Name of the check" name="label" maxLength={60} /><Field label="One point is" name="unit" maxLength={60} hint="Such as letters named" /></>
        : <Field label="Name, if you use another" name="label" maxLength={60} required={false} placeholder={k.label} />}
      {(own || kind === "spelling") && <Field label="Top score, if there is one" name="top" type="number" min={1} step="any" required={false} />}
      <Field label="First score" name="start" type="number" min={0} step="any" max={k.top} value={start} onChange={(e) => setStart(e.target.value)} required={false} hint="Leave empty if you haven't checked yet." />
      <Field label="Day of the first check" name="from" type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
      <Field label="Goal" name="goal" type="number" min={1} step="any" max={k.top} value={goal} onChange={(e) => setGoal(e.target.value)} />
      <Field label="Goal date" name="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      <p className="need" role="status">{need !== null && Number.isFinite(need) ? need > 0 ? `That needs about ${need.toFixed(1)} more each week for ${Math.round(weeks)} weeks.${kind === "reading" ? need > 2 ? " Few children grow that fast. See the table below." : " Compare it with the table below." : ""}` : "The goal is not over the first score." : ""}</p>
    </Form>
  );
}
export function GoalChangeForm({ id, goal, day }: { id: string; goal: number; day: string }) {
  return <Form button="Save goal" className="row" action={async (v) => { await send(`/api/goals/${id}`, { goal: Number(v.goal), goal_day: v.day }, "PATCH"); reload(); }}>
    <Field label="Goal" name="goal" type="number" min={0.1} step="any" defaultValue={goal} /><Field label="Goal date" name="day" type="date" defaultValue={day} />
  </Form>;
}

export type Entry = { id: string; child: string; check: string; top: number | null };
/** This week's scores for every child, on one screen. Empty boxes are left out. */
export function TodayForm({ today, children }: { today: string; children: ReactNode }) {
  return (
    <Form button="Save scores" className="today" action={async (v, form) => {
      const scores = Object.entries(v).filter(([k, x]) => k.startsWith("g:") && x !== "").map(([k, x]) => ({ goal_id: k.slice(2), score: Number(x) }));
      if (!scores.length) throw new Error("Type at least one score.");
      await send("/api/scores", { day: v.day, scores });
      form.reset(); reload();
    }}>
      <Field label="Day of the checks" name="day" type="date" defaultValue={today} />
      {children}
    </Form>
  );
}
export function AddScore({ goalId, today, top }: { goalId: string; today: string; top: number | null }) {
  return <Form button="Add score" className="row" action={async (v) => { await send("/api/scores", { day: v.day, scores: [{ goal_id: goalId, score: Number(v.score) }] }); reload(); }}>
    <Field label="Score" name="score" type="number" min={0} max={top ?? undefined} step="any" inputMode="decimal" /><Field label="Day" name="day" type="date" defaultValue={today} />
  </Form>;
}
/** A score that can hardly be right: say that it is, or put the right one in. */
export function Doubt({ id, day, score, says }: { id: string; day: string; score: number; says: string }) {
  const [error, setError] = useState("");
  return <div className="doubt"><h3>Is {score} right?</h3><p>The score of {says} is far from the others, so it is not counted yet.</p>
    <Form button="Save the right score" className="row" action={async (v) => { await send(`/api/scores/${id}`, { day, score: Number(v.score) }, "PATCH"); reload(); }}><Field label="The right score" name="score" type="number" min={0} step="any" inputMode="decimal" /></Form>
    <p><button type="button" className="plain" onClick={async () => { try { await send(`/api/scores/${id}`, { day, score, sure: true }, "PATCH"); reload(); } catch (e) { setError((e as Error).message); } }}>Yes, {score} is right</button><span role="alert">{error}</span></p></div>;
}
export function ScoreRow({ id, day, score, says, asked }: { id: string; day: string; score: number; says: string; asked?: boolean }) {
  const [edit, setEdit] = useState(false), [error, setError] = useState("");
  if (edit) return <tr><td colSpan={3}><Form button="Save" className="row" action={async (v) => { await send(`/api/scores/${id}`, { day: v.day, score: Number(v.score) }, "PATCH"); reload(); }}>
    <Field label="Day" name="day" type="date" defaultValue={day} /><Field label="Score" name="score" type="number" min={0} step="any" defaultValue={score} /></Form>
    <button type="button" className="plain" onClick={async () => { try { await send(`/api/scores/${id}`, undefined, "DELETE"); reload(); } catch (e) { setError((e as Error).message); } }}>Delete this score</button> <button type="button" className="plain" onClick={() => setEdit(false)}>Close</button><span role="alert">{error}</span></td></tr>;
  return <tr><th scope="row">{says}</th><td>{score}{asked && <small> not counted</small>}</td><td><button type="button" className="plain" onClick={() => setEdit(true)}>Edit<span className="hide"> score of {says}</span></button></td></tr>;
}

export function StepForm({ goalId, today, pressing }: { goalId: string; today: string; pressing: boolean }) {
  const [kind, setKind] = useState<"change" | "keep">(pressing ? "change" : "keep"), name = useId();
  return (
    <Form button={kind === "change" ? "Save the change" : "Save the note"} action={async (v) => { await send("/api/steps", { goal_id: goalId, kind, day: v.day, text: v.text }); reload(); }}>
      <fieldset className="two"><legend>What did you decide?</legend>
        <label><input type="radio" name={name} checked={kind === "change"} onChange={() => setKind("change")} /> <span>The teaching changed</span></label>
        <label><input type="radio" name={name} checked={kind === "keep"} onChange={() => setKind("keep")} /> <span>We carry on</span></label></fieldset>
      <Text key={kind} label={kind === "change" ? "What changed?" : "Why?"} name="text" rows={2} hint={kind === "change" ? "The line bends on this day and the count starts again. Parents see this in their letter." : "Kept with the chart. Not shown to parents."} />
      <Field label="From" name="day" type="date" defaultValue={today} />
    </Form>
  );
}

export function LetterForm({ id, body }: { id: string; body: string }) {
  const [text, setText] = useState(body), [say, setSay] = useState("");
  const parts = text.split(/\n{2,}/);
  return (
    <>
      <div className="no-print letter-edit">
        <Form button="Save letter" action={async () => { await send(`/api/letters/${id}`, { body: text }, "PATCH"); return "Saved."; }}>
          <p data-part="field"><label htmlFor="body">Text of the letter</label><textarea id="body" value={text} onChange={(e) => setText(e.target.value)} rows={20} maxLength={20000} required /></p>
        </Form>
        <p className="do-row"><button type="button" onClick={() => window.print()}>Print or save as PDF</button> <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setSay("Copied."); } catch { setSay("Select the text and copy it."); } }}>Copy the text</button> <span role="status">{say}</span></p>
      </div>
      <div className="letter-text" aria-label="How it will look" role="region">{parts.map((p, i) => { const [head, ...rest] = p.split("\n"); return i === 0 ? <h2 key={i}>{p}</h2> : rest.length ? <section key={i}><h3>{head}</h3>{rest.map((l, k) => <p key={k}>{l}</p>)}</section> : <p key={i}>{p}</p>; })}</div>
    </>
  );
}
export function MakeLetter({ childId, kind, children }: { childId: string; kind: "parents" | "meeting"; children: string }) {
  const [error, setError] = useState("");
  return <span><button type="button" onClick={async () => { try { go(`/app/letters/${(await send<{ letter: { id: string } }>("/api/letters", { child_id: childId, kind })).letter.id}`); } catch (e) { setError((e as Error).message); } }}>{children}</button><span role="alert">{error}</span></span>;
}

type Look = { ready: { row: number; child: string; check: string; day: string; score: number; was: number | null; far: boolean }[]; same: number; faults: { row: number; text: string }[]; dayFirst: boolean };
export function ImportForm() {
  const [text, setText] = useState(""), [look, setLook] = useState<Look | null>(null), [done, setDone] = useState(""), dates = useId(), [order, setOrder] = useState("month");
  const change = (t: string) => { setText(t); setLook(null); setDone(""); };
  return (
    <>
      <Form button="Check the sheet" action={async () => { setDone(""); setLook(await send<Look>("/api/import", { text, dates: order })); }}>
        <p data-part="field"><label htmlFor="sheet-file">Choose a CSV file</label><input id="sheet-file" type="file" accept=".csv,.tsv,.txt,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) change(await f.text()); }} /></p>
        <p data-part="field"><label htmlFor="sheet">Or paste cells from your spreadsheet</label><textarea id="sheet" rows={8} value={text} onChange={(e) => change(e.target.value)} required placeholder={"child,check,date,score\nMaya,Reading aloud,2026-10-05,44"} /></p>
        <fieldset className="two"><legend>How are dates like 3/4/2027 written?</legend>
          <label><input type="radio" name={dates} checked={order === "month"} onChange={() => { setOrder("month"); setLook(null); }} /> <span>Month first</span></label><label><input type="radio" name={dates} checked={order === "day"} onChange={() => { setOrder("day"); setLook(null); }} /> <span>Day first</span></label></fieldset>
      </Form>
      {look && <section aria-live="polite" className="sheet">
        <h2>{look.faults.length ? `${look.faults.length} ${look.faults.length === 1 ? "line needs" : "lines need"} a fix` : look.ready.length ? "Ready to save" : "Nothing new here"}</h2>
        {look.faults.length > 0 && <><ul className="faults">{look.faults.slice(0, 50).map((f, i) => <li key={i}><b>Line {f.row}.</b> {f.text}</li>)}</ul><p>Nothing is saved until every line is right. Fix them above or in your sheet.</p></>}
        {look.same > 0 && <p>{look.same} {look.same === 1 ? "score is" : "scores are"} already here.</p>}
        {look.dayFirst && <p>Read with the day first.</p>}
        {look.ready.length > 0 && <div className="scroll"><table><caption>{look.ready.length} {look.ready.length === 1 ? "score" : "scores"} to save</caption><thead><tr><th>Child</th><th>Check</th><th>Day</th><th>Score</th></tr></thead><tbody>{look.ready.slice(0, 200).map((r) => <tr key={r.row}><td>{r.child}</td><td>{r.check}</td><td>{r.day}</td><td>{r.score}{r.was !== null && ` (was ${r.was})`}{r.far && <b> Is this right?</b>}</td></tr>)}</tbody></table></div>}
        {look.ready.some((r) => r.far) && <p>A score marked &quot;Is this right?&quot; is far from the child&apos;s others. Fix it above, or save it and answer on the child&apos;s page. Until then it is not counted.</p>}
        {look.ready.length > 0 && !look.faults.length && <Form button={`Save ${look.ready.length} ${look.ready.length === 1 ? "score" : "scores"}`} action={async () => { const { saved } = await send<{ saved: number }>("/api/import", { text, dates: order, save: true }); change(""); setDone(`${saved} ${saved === 1 ? "score" : "scores"} saved.`); }} />}
      </section>}
      <p role="status" className="saved">{done}</p>
    </>
  );
}
