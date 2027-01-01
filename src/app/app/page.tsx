import type { Metadata } from "next";
import Link from "next/link";
import { Row, STATES } from "@/client/child-row";
import { TodayForm } from "@/client/practice-forms";
import { childrenOf, tracks, tutorsOf } from "@/product/children";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "This week" };

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), { tutor } = await searchParams, day = today(ws);
  const people = tutorsOf(ws), many = ws.role === "owner" && people.length > 1, all = childrenOf(ws), mine = all.filter((c) => !c.finished && (!tutor || c.tutor_id === tutor)), done = all.filter((c) => c.finished);
  const rows = mine.map((child) => ({ child, tracks: tracks(ws, child.id, day) })), flat = rows.flatMap((r) => r.tracks.map((track) => ({ child: r.child, track }))), bare = rows.filter((r) => !r.tracks.length);
  return (
    <>
      <div className="head"><h1>This week</h1><p className="do-row"><Link className="button" href="/app/children/new">Add a child</Link> <Link href="/app/import">Bring in scores from a spreadsheet</Link></p></div>
      {many && <nav className="tutors" aria-label="Children of one tutor"><Link href="/app" aria-current={!tutor ? "page" : undefined}>Everyone</Link>{people.map((p) => <Link key={p.id} href={`/app?tutor=${p.id}`} aria-current={tutor === p.id ? "page" : undefined}>{p.name}</Link>)}</nav>}
      {!all.length && <div className="empty"><h2>Start with one child</h2><p>Add a first name, choose what you check, and set a goal. Then type in the scores you already have. Six are enough for a first answer.</p><p><Link className="button" href="/app/children/new">Add your first child</Link></p></div>}
      {bare.length > 0 && <section className="bare"><h2>Needs a goal</h2><ul>{bare.map((r) => <li key={r.child.id}><Link href={`/app/children/${r.child.id}`}>{r.child.name}</Link></li>)}</ul></section>}
      {flat.length > 0 && <TodayForm today={day}>{STATES.map(([state, title]) => {
        const some = flat.filter((f) => f.track.judged.state === state);
        return some.length > 0 && <section key={state} className="group" data-state={state} aria-labelledby={`g-${state.replace(" ", "-")}`}><h2 id={`g-${state.replace(" ", "-")}`}>{title} <span>{some.length}</span></h2><ul>{some.map((f) => <Row key={f.track.goal.id} child={f.child} track={f.track} tutor={many && !tutor ? people.find((p) => p.id === f.child.tutor_id)?.name ?? "nobody yet" : null} />)}</ul></section>;
      })}</TodayForm>}
      {done.length > 0 && <section className="bare"><h2>Finished</h2><ul>{done.map((c) => <li key={c.id}><Link href={`/app/children/${c.id}`}>{c.name}</Link></li>)}</ul></section>}
    </>
  );
}
