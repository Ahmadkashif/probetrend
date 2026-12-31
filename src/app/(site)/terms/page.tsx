import type { Metadata } from "next";
import Link from "next/link";
/* DRAFT. A lawyer must read this page before launch. */
export const metadata: Metadata = { title: "Terms", description: "The agreement between probetrend and the practices that use it.", alternates: { canonical: "/terms" } };
export default function Page() {
  return (
    <main className="words page">
      <h1>Terms</h1>
      <h2>Who this is for</h2><p>Adults who teach children, and the practices and schools they work for. The practice holds the account.</p>
      <h2>What you agree to do</h2>
      <ul><li>Have the right to keep records about each child, and ask the parents where your law says so.</li><li>Use only checks and passages you have the right to use.</li><li>Give a child only to a tutor who works with them.</li><li>Read a letter before you send it.</li></ul>
      <h2>What the answers mean</h2><p>They are worked out from the scores you type in. They can be wrong. They help you decide when to look again. They are not a diagnosis, and they shouldn&apos;t be the only reason for any decision about a child.</p>
      <h2>Paying</h2><p>Plans are paid by the month and renew until you cancel. When a trial or plan ends you can still read, export and delete your data.</p>
      <h2>Your work stays yours</h2><p>Scores, notes and letters belong to you. We store them only to run the service. See the <Link href="/privacy">privacy page</Link>.</p>
      <h2>Ending</h2><p>You can delete your practice at any time. We may close an account that breaks these terms, after telling you why.</p>
      <h2>Our responsibility</h2><p>We work to keep the service running and your data safe, but we can&apos;t promise it will never stop or make a mistake. Nothing here takes away rights the law gives you.</p>
    </main>
  );
}
