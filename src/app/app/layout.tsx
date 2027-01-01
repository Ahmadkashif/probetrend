import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top app-bar">
        <Link href="/app" aria-label="probetrend, this week"><Logo /></Link>
        <Menu><nav aria-label="Main">
          <Link href="/app">This week</Link> {ws.role === "owner" && <Link href="/app/history">History</Link>} <Link href="/app/settings">Practice</Link> {!ws.sample && <Link href="/app/account">Account</Link>}
        </nav>
        {!ws.sample && <Do path="/api/auth/sign-out" then="/">Sign out</Do>}</Menu>
      </header>
      {state === "sample" && <p role="note">Every child here is made up. This sample is deleted after 24 hours. <Link href="/sign-up">Create an account for your own practice</Link></p>}
      {state === "trial" && billing && <p role="note">Free trial until {dayOf(ws, trialEndsAt)}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note">Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main" className="page">{children}</main>
    </>
  );
}
