import type { Metadata } from "next";
import { sayDay } from "@/engine/days";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "History" };

/** "score 44, day 2026-10-05" from what was stored. */
function plain(text: string | null): string {
  if (!text) return "";
  try { const v = JSON.parse(text) as unknown; return v && typeof v === "object" ? Object.entries(v).filter(([, x]) => x !== "" && x !== null).map(([k, x]) => (k === "text" ? String(x) : `${k} ${x}`)).join(", ") : String(v); } catch { return text; }
}

export default async function Page() {
  const ws = await pageWorkspace();
  if (ws.role !== "owner") return <><h1>History</h1><p>The history covers every child, so only an owner can read it.</p></>;
  const rows = history(ws.id, { count: 200 }), days = [...new Set(rows.map((h) => h.at.slice(0, 10)))];
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes. The full record is in the export. Times are in UTC.</p>
      {days.map((d) => <section key={d} className="day"><h2>{sayDay(d, true)}</h2><ul>{rows.filter((h) => h.at.startsWith(d)).map((h) => (
        <li key={h.id}><time dateTime={h.at}>{h.at.slice(11, 16)}</time> <span><b>{h.action.replace(".", " ")}{h.subject && `, ${h.subject}`}</b> {h.before && h.after ? `${plain(h.before)} became ${plain(h.after)}` : plain(h.after ?? h.before)} <small>{h.user_name}</small></span></li>
      ))}</ul></section>)}
      {!rows.length && <p>Nothing yet.</p>}
    </>
  );
}
