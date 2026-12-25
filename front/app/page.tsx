"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Plus, ArrowRight } from "lucide-react";
import type { Order, Page } from "./shared/models";
import { money } from "./shared/format";
import { Shell } from "./shared/Shell";
import { useWorkspace } from "./shared/useWorkspace";
import { SignIn } from "./features/auth/SignIn";
import { EventList } from "./features/events/EventList";
import { PublishEvent } from "./features/events/PublishEvent";
import { Finance } from "./features/finance/Finance";
import { Checkout } from "./features/booking/Checkout";
import { CheckIn } from "./features/operations/CheckIn";
import { Tickets } from "./features/tickets/Tickets";
const Designer = dynamic(() => import("./features/venues/Designer"), {
  ssr: false,
});

export default function Home() {
  const { data, act, pending, error, notice, warn, say, load } = useWorkspace();
  const [page, go] = useState<Page>("Overview");
  const [id, select] = useState(0);
  const [order, reserve] = useState<Order>();
  function nav(next: Page, key = 0) {
    select(key);
    go(next);
    warn("");
    say("");
  }
  if (!data)
    return (
      <SignIn
        error={error}
        notice={notice}
        say={say}
        onSuccess={() => {
          nav("Discover");
          void load();
        }}
      />
    );
  const { org, venues, events, tickets, bookings } = data;
  const mine = events.filter((e) => e.mine),
    show = events.find((e) => e.id === id);
  const overview = page === "Overview",
    browse = ["Overview", "Events", "Discover"].includes(page);

  const heading = page === "Book" ? (show?.title ?? "Event unavailable") : page;
  const mutation = { act, pending };
  return (
    <Shell
      org={org}
      demo={data.demo}
      page={page}
      nav={nav}
      locked={!!order || pending}
    >
      <main>
        <div className="row">
          <h1>{heading}</h1>
          <i />
          {(overview || page === "Events") && (
            <button className="primary" onClick={() => nav("New event")}>
              <Plus size={17} />
              Create event
            </button>
          )}
          {page === "Venues" && (
            <button className="primary" onClick={() => nav("Designer")}>
              New venue
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {overview && (
          <div className="row">
            <button onClick={() => nav("Finance")}>
              Finance & promotions <ArrowRight size={15} />
            </button>
          </div>
        )}
        {page === "Finance" && <Finance data={data} {...mutation} say={say} />}
        {overview && (
          <section className="stats">
            {[
              ["Gross sales", money(data.finance.sales)],
              ["Tickets sold", bookings.length],
              ["Checked in", bookings.filter((b) => b.scanned).length],
              ["Events published", mine.length],
            ].map(([k, v]) => (
              <div key={k}>
                <p>{k}</p>
                <strong>{v}</strong>
              </div>
            ))}
          </section>
        )}

        {browse && (
          <EventList
            key={page}
            events={page === "Discover" ? events : mine}
            discover={page === "Discover"}
            nav={nav}
          />
        )}
        {page === "Venues" &&
          venues.map((v) => (
            <section key={v.id} className="row">
              <b>{v.name}</b>
              {v.city} · {v.layout.length} seats · v{v.version}
              <i />
              <button onClick={() => nav("Designer", v.id)}>Edit layout</button>
            </section>
          ))}
        {page === "Designer" && (
          <Designer
            venue={venues.find((v) => v.id === id)}
            save={(v) => act("venue", v, () => nav("Venues"))}
          />
        )}

        {page === "New event" && (
          <PublishEvent venues={venues} {...mutation} warn={warn} nav={nav} />
        )}
        {page === "Book" && show && (
          <Checkout
            key={show.id}
            show={show}
            order={order}
            reserve={reserve}
            nav={nav}
            {...mutation}
          />
        )}
        {page === "My tickets" && <Tickets events={events} tickets={tickets} />}
        {page === "Attendees" && (
          <section>
            <h2>{bookings.length} paid seats</h2>
            {bookings.map((b) => (
              <p key={b.id + b.label}>
                {b.email} · {b.title} · {b.label} ·{" "}
                {b.scanned ? "Checked in" : "Expected"}
              </p>
            ))}
          </section>
        )}

        {page === "Check-in" && <CheckIn {...mutation} warn={warn} say={say} />}
      </main>
    </Shell>
  );
}
