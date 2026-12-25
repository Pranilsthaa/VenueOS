import { useEffect, useRef } from "react";
import { date } from "../../shared/format";
import type { Show, TicketData } from "../../shared/models";
function Pass({ ticket, show }: { ticket: TicketData; show: Show }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (canvas)
      void import("qrcode").then(({ default: QR }) =>
        QR.toCanvas(canvas, ticket.code, { width: 160 }),
      );
  }, [ticket.code]);
  return (
    <section>
      <canvas ref={ref} />
      <h2>{show.title}</h2>
      {date(show.starts)}
      <p>
        {show.name} · Seat {ticket.label} ·{" "}
        {ticket.scanned ? "Checked in" : "Valid"}
      </p>
      <code>{ticket.code}</code>
      <p>
        <button onClick={() => navigator.clipboard.writeText(ticket.code)}>
          Copy code
        </button>{" "}
        <button onClick={() => window.print()}>Print</button>
      </p>
    </section>
  );
}

export function Tickets({
  tickets,
  events,
}: {
  tickets: TicketData[];
  events: Show[];
}) {
  const shows = new Map(events.map((e) => [e.id, e]));
  return tickets.length ? (
    tickets.map((ticket) => {
      const show = shows.get(ticket.event);
      return show && <Pass key={ticket.code} ticket={ticket} show={show} />;
    })
  ) : (
    <p>Your purchased tickets will appear here.</p>
  );
}
