"use client";
import Link from "next/link";
import { useWorkspace } from "@/shared/Workspace";
export function Venues() {
  const {
    data: { venues },
  } = useWorkspace();
  return venues.map((v) => (
    <section key={v.id} className="row">
      <b>{v.name}</b>
      {v.city} · {v.layout.length} seats · v{v.version}
      <i />
      <Link href={`/venues/${v.id}/edit`}>Edit layout</Link>
    </section>
  ));
}
