import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { env } from "@/server/env";
import "./style.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: { default: "probetrend: one bad week, or time to change the teaching?", template: "%s | probetrend" },
  description: "For dyslexia and reading tutors. Type in the weekly checks you already give. It says when to change the teaching, when to wait, and drafts the letter to the parents.",
  openGraph: { type: "website", siteName: "probetrend", images: [{ url: "/share.png", width: 1200, height: 630, alt: "One bad week, or time to change the teaching? A blue pocket chart with white score cards and an orange ribbon rising to the goal" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#86aeff" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><head><link rel="preload" as="font" type="font/woff2" crossOrigin="" href="/fonts/lexend.woff2" /></head><body>{children}</body></html>;
}
