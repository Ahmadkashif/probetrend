import type { Metadata } from "next";
import { ChildForm } from "@/client/practice-forms";
import { tutorsOf } from "@/product/children";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Add a child" };
export default async function Page() {
  const ws = await pageWorkspace();
  return <><h1>Add a child</h1><div className="aside"><div><p>Next you choose what to check and set the goal.</p><ChildForm tutors={ws.role === "owner" ? tutorsOf(ws) : undefined} /></div>
    <aside><h2>What to have ready</h2><ul><li>The short check you give this child, such as one minute of reading aloud.</li><li>The score you want, and by when.</li><li>Old scores with their days, if you have them. Six are enough for a first answer.</li></ul></aside></div></>;
}
