import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top site-top">
        <Link href="/" aria-label="probetrend, home"><Logo /></Link>
        <Menu><nav aria-label="Main"><Link href="/how-it-works">How it works</Link> <Link href="/method">How often it is right</Link> <Link href="/pricing">Pricing</Link> <Link href="/sign-in">Sign in</Link> <Link href="/sign-up" className="button">Create account</Link></nav></Menu>
      </header>
      <div id="main">{children}</div>
      <footer className="foot">
        <Logo />
        <p>For people who teach children with dyslexia and other learning differences.</p>
        <nav aria-label="More"><Link href="/help">Help</Link> <Link href="/contact">Contact</Link> <Link href="/privacy">Privacy</Link> <Link href="/terms">Terms</Link></nav>
      </footer>
    </>
  );
}
