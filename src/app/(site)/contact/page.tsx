import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Write to the people behind probetrend.", alternates: { canonical: "/contact" } };
export default function Page() {
  return <main className="page desk"><h1>Contact</h1><p>Please don&apos;t send names or scores of children here.</p><ContactForm /></main>;
}
