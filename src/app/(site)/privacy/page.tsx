import type { Metadata } from "next";
import Link from "next/link";
/* DRAFT. A lawyer must read this page before launch, with FERPA, state student privacy laws, and UK and EU GDPR in mind. */
export const metadata: Metadata = { title: "Privacy", description: "What probetrend keeps about children and tutors, who sees it, and how to delete it.", alternates: { canonical: "/privacy" } };
export default function Page() {
  return (
    <main className="words page">
      <h1>Privacy</h1>
      <p>These are records about children, so we keep as little as we can. Adults type them in. Children don&apos;t use probetrend.</p>
      <h2>About a child</h2>
      <ul><li>A first name or nickname, and a note if you write one.</li><li>What you check, the goal, and each score with its day.</li><li>What you wrote about the teaching, and the letters you made.</li></ul>
      <p>We don&apos;t ask for a surname, birthday, school, address, photo or diagnosis. Please don&apos;t type them in.</p>
      <h2>About you</h2>
      <ul><li>Your name, email address and a scrambled password.</li><li>A history of who changed what in your practice.</li><li>If you pay, our payment company handles the card. We never see its number.</li></ul>
      <h2>Who sees it</h2>
      <p>A tutor sees the children given to them. An owner of the practice sees all. Other practices see nothing. There are no public links to a child. We look only when you ask us for help, or when the law makes us.</p>
      <h2>What we use it for</h2>
      <p>To show you the charts and letters, and to keep the service safe. No advertising, no tracking by other companies, no sale of data, and no training of models with it.</p>
      <h2>Cookies</h2><p>One, to keep you signed in.</p>
      <h2>How long</h2>
      <ul><li>Until you delete the score, the child or the practice. Deleting a child deletes everything kept with them, and takes their name and scores out of the history. Only if another child has the same name do those history lines stay.</li><li>Sample practices: 24 hours.</li><li>Backups are replaced on a schedule, so deleted data leaves them later.</li></ul>
      <h2>Your rights</h2><p>You can see, correct, download and delete your data in the app. A parent should ask the practice first. If that doesn&apos;t help, <Link href="/contact">write to us</Link>.</p>
    </main>
  );
}
