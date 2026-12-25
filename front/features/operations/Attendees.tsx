"use client";
import { useWorkspace } from "@/shared/Workspace";
export function Attendees() {
  const {
    data: { bookings },
  } = useWorkspace();
  return (
    <section>
      <h2>{bookings.length} paid seats</h2>
      {bookings.map((b) => (
        <p key={b.id + b.label}>
          {b.email} · {b.title} · {b.label} ·{" "}
          {b.scanned ? "Checked in" : "Expected"}
        </p>
      ))}
    </section>
  );
}
