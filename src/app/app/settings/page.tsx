import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Do, InviteForm, RenameForm } from "@/client/account-forms";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { pageWorkspace } from "@/server/page";
import { standing, usage } from "@/server/plans";
import { workspacesOf } from "@/server/workspace";
import { dayOf } from "@/server/zone";
import { Zone } from "./zone";

export const metadata: Metadata = { title: "Practice" };

type Person = { id: string; userId: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string };

export default async function Page() {
  const ws = await pageWorkspace();
  const owner = ws.role === "owner";
  const people = db().prepare("select m.id, m.userId, u.name, u.email, m.role from member m join user u on u.id = m.userId where m.organizationId = ? order by m.createdAt").all(ws.id) as Person[];
  const waiting = db().prepare("select id, email, role from invitation where organizationId = ? and status = 'pending' and expiresAt > ? order by createdAt").all(ws.id, new Date().toISOString()) as Invitation[];
  const s = standing(ws.id);
  const others = workspacesOf(ws.userId).filter((w) => w.id !== ws.id);
  if (ws.sample) return <><h1>Practice</h1><p>This is a sample practice. With an account you invite your tutors here, choose a plan, and download or delete everything.</p><p><Link className="button" href="/sign-up">Create an account</Link></p>
    <section aria-labelledby="people"><h2 id="people">People</h2><ul>{people.map((p) => <li key={p.id}>{p.name}, {p.role === "owner" ? "owner, sees every child" : "tutor, sees only their own children"}</li>)}</ul></section>
    <Zone ws={ws} />
    <section aria-labelledby="plan"><h2 id="plan">Plans</h2><ul>{product.plans.map((p) => <li key={p.id}><b>{p.name}</b>, ${p.monthly} a month: {p.limits.members === 1 ? "one person" : `${p.limits.members} people`}, {p.limits.children} children</li>)}</ul></section></>;
  return (
    <>
      <h1>Practice</h1>
      {owner && <RenameForm id={ws.id} name={ws.name} />}
      {others.length > 0 && <section aria-labelledby="sw"><h2 id="sw">Your other practices</h2><ul>{others.map((w) => <li key={w.id}>{w.name} <Do path="/api/auth/organization/set-active" body={{ organizationId: w.id }} then="/app">Open</Do></li>)}</ul></section>}

      <section aria-labelledby="people">
        <h2 id="people">People</h2>
        <p>A tutor sees only the children given to them. An owner sees every child, the history and the export.</p>
        <ul>{people.map((p) => (
          <li key={p.id}>
            {p.name} ({p.email}), {p.role === "owner" ? "owner" : "tutor"}{" "}
            {owner && p.userId !== ws.userId && <>
              <Do path="/api/auth/organization/update-member-role" body={{ memberId: p.id, role: p.role === "owner" ? "member" : "owner", organizationId: ws.id }}>{p.role === "owner" ? "Make tutor" : "Make owner"}</Do>
              <Do path="/api/auth/organization/remove-member" body={{ memberIdOrEmail: p.id, organizationId: ws.id }} confirm={`Remove ${p.name}?`}>Remove</Do>
            </>}
          </li>
        ))}</ul>
        {owner && waiting.length > 0 && <><h3>Invited</h3><ul>{waiting.map((i) => (
          <li key={i.id}>{i.email}, {i.role === "owner" ? "owner" : "tutor"}. Link to send them: <code>{env.appUrl}/invite/{i.id}</code> <Do path="/api/auth/organization/cancel-invitation" body={{ invitationId: i.id }}>Cancel</Do></li>
        ))}</ul></>}
        {owner && <InviteForm />}
      </section>

      <Zone ws={ws} />

      <section aria-labelledby="plan">
        <h2 id="plan">Plan</h2>
        <p>{s.plan.name}{s.state === "trial" && s.billing && ` until ${dayOf(ws, s.trialEndsAt)}`}{s.state === "ended" && ", ended"}</p>
        <ul>{usage(ws.id).filter((u) => u.name !== "storageMb").map((u) => <li key={u.name}>{u.name === "members" ? "People" : "Children, not counting finished ones"}: {Math.ceil(u.used)} of {u.max}</li>)}</ul>
        {!s.billing && <p>Your free trial goes on for now. We will write before anything has to be paid.</p>}
        {owner && s.billing && (s.state === "paid"
          ? <Do path="/api/billing/portal" then="url">Change plan or card</Do>
          : <ul>{product.plans.map((p) => <li key={p.id}>{p.name}, {p.monthly} {p.currency} a month <Do path="/api/billing/checkout" body={{ plan: p.id }} then="url">{`Choose ${p.name}`}</Do></li>)}</ul>)}
      </section>

      {owner && <section aria-labelledby="data">
        <h2 id="data">Data</h2>
        <p><a href="/api/workspace/export" download>Download everything in this practice</a></p>
        <Do path="/api/auth/organization/delete" body={{ organizationId: ws.id }} confirm={`Delete ${ws.name} and all its data for everyone? This can't be undone.`} then="/app">Delete practice</Do>
      </section>}
      {!owner && <Do path="/api/auth/organization/leave" body={{ organizationId: ws.id }} confirm={`Leave ${ws.name}?`} then="/app">Leave practice</Do>}
    </>
  );
}
