"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  CalendarDays,
  Armchair,
  ScanLine,
  Compass,
  Ticket,
  Users,
  Sun,
  Moon,
  Plus,
  ArrowRight,
  Search,
  PanelLeft,
  MapPin,
  ChevronRight,
} from "lucide-react";
import { io } from "socket.io-client";
import { cover, decode } from "./media";
import QR from "qrcode";
import { createBrowserClient } from "@supabase/ssr";
import type { Venue, Seat } from "./designer";
const Designer = dynamic(() => import("./designer"), { ssr: false });
type Show = {
  general: boolean;
  cover: boolean;
  id: number;
  title: string;
  city: string;
  name: string;
  starts: string;
  layout: Seat[];
  price: number;
  mine: boolean;
  sold: number;
  busy: string[] | null;
};
type TicketData = {
  code: string;
  event: number;
  label: string;
  scanned: string;
};
type State = {
  expenses: {
    event: number;
    description: string;
    amount: number;
    id: number;
  }[];
  promotions: { event: number; code: string; discount: number }[];
  demo: boolean;
  org: string;
  venues: Venue[];
  events: Show[];
  tickets: TicketData[];
  bookings: {
    id: string;
    total: number;
    email: string;
    title: string;
    label: string;
    scanned: string;
  }[];
};
type Order = { id: string; total: number; expires: string };
const money = (n: number) => "NPR " + (n / 100).toLocaleString("en-US");
const date = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " NPT";
const links = [
  ["Overview", LayoutDashboard],
  ["Events", CalendarDays],
  ["Venues", Armchair],
  ["Attendees", Users],
  ["Check-in", ScanLine],
  ["Discover", Compass],
  ["My tickets", Ticket],
] as const;
function Poster({ show }: { show: Show }) {
  if (show.cover)
    return (
      <img
        className="poster"
        alt=""
        style={{ aspectRatio: "320/164", objectFit: "cover" }}
        src={"/api/cover/" + show.id}
      />
    );
  const colors = [
    ["#201728", "#ff8d5b"],
    ["#f04b31", "#ffe990"],
    ["#292067", "#c9baff"],
    ["#092e30", "#a2f6d9"],
    ["#23387e", "#83ccff"],
    ["#632942", "#ffb7ab"],
  ];
  const [bg, ink] = colors[(show.id - 1) % 6];
  return (
    <svg
      className="poster"
      viewBox="0 0 320 164"
      style={{ background: bg, color: ink }}
      aria-hidden
    >
      <defs>
        <linearGradient id={"g" + show.id} x2="0" y2="1">
          <stop stopColor={ink} />
          <stop offset="1" stopColor={bg} />
        </linearGradient>
      </defs>
      {show.id % 3 === 1 ? (
        <>
          <circle cx="220" cy="87" r="78" fill={"url(#g" + show.id + ")"} />
          {Array.from({ length: 26 }, (_, i) => (
            <path
              key={i}
              d={[
                "M-10",
                60 + i * 5,
                "Q75",
                180 + i * 2,
                160,
                98 + i * 4,
                "T330",
                62 + i * 6,
              ].join(" ")}
              stroke={ink}
              fill="none"
            />
          ))}
        </>
      ) : (
        Array.from({ length: 28 }, (_, i) => (
          <rect
            key={i}
            x={105 + i * 3}
            y={-12 + i}
            width="120"
            height="164"
            rx={show.id % 3 ? 0 : 60}
            transform={"rotate(" + i * 3 + " 200 86)"}
            stroke={ink}
            fill={bg}
          />
        ))
      )}
      <text x="16" y="32" fontSize="20" fontWeight="700" fill={ink}>
        {new Date(show.starts)
          .toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            timeZone: "Asia/Kathmandu",
          })
          .toUpperCase()}
      </text>
    </svg>
  );
}
function Pass({ ticket, show }: { ticket: TicketData; show: Show }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    QR.toCanvas(ref.current, ticket.code, { width: 160 });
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
const auth = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
let token = "";
async function request(action: string, body?: unknown) {
  const res = await fetch("/api/" + action, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw Error("Sign in");
  const data = await res.json();
  if (!res.ok) throw Error(data.message || "Service unavailable");
  return data;
}
export default function Home() {
  const [data, set] = useState<State>(),
    [page, go] = useState("Overview"),
    [query, search] = useState(""),
    [error, warn] = useState(""),
    [dark, theme] = useState(false),
    [small, collapse] = useState(false);
  const [id, select] = useState(0),
    [seats, pick] = useState<string[]>([]),
    [order, reserve] = useState<Order>(),
    [now, time] = useState(Date.now()),
    [pending, lock] = useState(false),
    [notice, say] = useState("");
  const [promo, coupon] = useState("");
  const input = useRef<HTMLInputElement>(null);
  async function load() {
    try {
      set(await request("state"));
    } catch (e) {
      warn((e as Error).message);
    }
  }
  useEffect(() => {
    load();
    const socket = io({
      path: "/api/live",
      addTrailingSlash: false,
      transports: ["polling", "websocket"],
    });
    socket.on("refresh", load);
    const timer = setInterval(load, 15000);
    function keyboard(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => {
      socket.disconnect();
      clearInterval(timer);
      window.removeEventListener("keydown", keyboard);
    };
  }, []);
  useEffect(() => {
    if (order) {
      const t = setInterval(() => time(Date.now()), 1000);
      return () => clearInterval(t);
    }
  }, [order]);
  function nav(next: string, key = 0) {
    coupon("");
    select(key);
    go(next);
    search("");
    warn("");
    say("");
    pick([]);
  }
  async function act<T = unknown>(
    action: string,
    body: unknown,
    done: (r: T) => void,
  ) {
    lock(true);
    warn("");
    say("");
    try {
      const result = await request(action, body);
      done(result);
      await load();
    } catch (e) {
      warn((e as Error).message);
      await load();
    } finally {
      lock(false);
    }
  }
  if (!data)
    return (
      <main>
        <h1>VenueOS</h1>
        {error === "Sign in" ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const r = await auth().auth.signInWithPassword({
                email: String(f.get("email")),
                password: String(f.get("password")),
              });
              if (r.data.session) {
                token = r.data.session.access_token;
                warn("");
                load();
                nav("Discover");
              } else say("Sign-in failed");
            }}
          >
            <input aria-label="Email" type="email" name="email" required />
            <input
              aria-label="Password"
              type="password"
              name="password"
              required
            />
            <button>Sign in</button>
            {notice}
          </form>
        ) : (
          error || "Opening workspace…"
        )}
      </main>
    );
  const { org, venues, events, tickets, bookings } = data;
  const mine = events.filter((e) => e.mine),
    show = events.find((e) => e.id === id)!;
  const matches = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  const list = (page === "Discover" ? events : mine).filter((e) =>
    matches([e.title, e.name, e.city].join(" ")),
  );
  const ledger = [...new Map(bookings.map((b) => [b.id, b])).values()];
  const sales = ledger.reduce((n, b) => n + b.total, 0);
  const costs = data.expenses.reduce((n, b) => n + b.amount, 0);
  const overview = page === "Overview",
    browse = ["Overview", "Events", "Discover"].includes(page);
  const remaining = order
    ? Math.max(0, Math.ceil((Date.parse(order.expires) - now) / 1000))
    : 0;
  const heading = page === "Book" ? show.title : page;
  return (
    <div className={(dark ? "dark " : "") + (small ? "compact" : "")}>
      <aside>
        <strong>
          <svg width="31" height="31" viewBox="0 0 40 40">
            <rect width="40" height="40" rx="11" fill="#6554e8" />
            <path d="M6 10h10l9 20H15z" fill="#fff" />
            <path d="M34 10H24l-5 11 5 10z" fill="#c7beff" />
          </svg>
          <span>VenueOS</span>
        </strong>
        {links.map(([name, Icon], i) =>
          i < 5 && !org ? null : (
            <div key={name}>
              {(i === 0 || i === 5) && (
                <small>{i ? "Box office" : "Workspace"}</small>
              )}
              <button
                title={name}
                disabled={!!order}
                className={page === name ? "active" : ""}
                onClick={() => nav(name)}
              >
                <Icon size={18} />
                <span>{name}</span>
              </button>
            </div>
          ),
        )}
        <footer>
          <b>{org || "Guest"}</b>
          <p>{data.demo ? "Local demo" : "Connected"}</p>
          {!data.demo && (
            <button
              onClick={async () => {
                await auth().auth.signOut();
                location.reload();
              }}
            >
              Sign out
            </button>
          )}
        </footer>
      </aside>
      <div className="body">
        <header>
          <button
            className="toggle"
            aria-label="Toggle sidebar"
            onClick={() => collapse(!small)}
          >
            <PanelLeft size={17} />
          </button>
          {org || "VenueOS"}
          <ChevronRight size={14} />
          {page}
          <i />
          <button aria-label="Change theme" onClick={() => theme(!dark)}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </header>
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
          {page === "Finance" && (
            <>
              <section>
                <h2>{money(sales - costs)} net</h2>
                <p>
                  {money(sales)} sales · {money(costs)} expenses ·{" "}
                  {ledger.length} orders
                </p>
                {mine.map((e) => {
                  const sold = ledger
                    .filter((b) => b.title === e.title)
                    .reduce((n, b) => n + b.total, 0);
                  const spent = data.expenses
                    .filter((x) => x.event === e.id)
                    .reduce((n, x) => n + x.amount, 0);
                  return (
                    <article key={e.id}>
                      <div className="row">
                        <b>{e.title}</b>
                        <i />
                        {money(sold - spent)} net ·{" "}
                        {Math.round((e.sold / e.layout.length) * 100)}% sold
                      </div>
                      <progress max={e.layout.length} value={e.sold} />
                      {data.expenses
                        .filter((x) => x.event === e.id)
                        .map((x) => (
                          <p key={x.id}>
                            {x.description} · {money(x.amount)}
                          </p>
                        ))}
                      {data.promotions
                        .filter((x) => x.event === e.id)
                        .map((x) => (
                          <p key={x.code}>
                            {x.code} · {x.discount}% off
                          </p>
                        ))}
                    </article>
                  );
                })}
              </section>
              {["expense", "promo"].map((action) => (
                <section key={action}>
                  <h2>
                    {action === "expense"
                      ? "Record expense"
                      : "Create promo code"}
                  </h2>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const f = new FormData(form);
                      act(
                        action,
                        {
                          event: Number(f.get("event")),
                          description: f.get("description"),
                          amount: 100 * Number(f.get("amount")),
                          code: f.get("code"),
                          discount: Number(f.get("discount")),
                        },
                        () => {
                          form.reset();
                          say("Saved");
                        },
                      );
                    }}
                  >
                    <label>
                      Event
                      <select name="event" required>
                        {mine.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {action === "expense" ? (
                      <>
                        <label>
                          Description
                          <input name="description" required />
                        </label>
                        <label>
                          Amount (NPR)
                          <input name="amount" type="number" min="1" required />
                        </label>
                      </>
                    ) : (
                      <>
                        <label>
                          Code
                          <input
                            name="code"
                            required
                            pattern="[A-Za-z0-9]{3,30}"
                          />
                        </label>
                        <label>
                          Discount (%)
                          <input
                            type="number"
                            name="discount"
                            min="1"
                            max="100"
                            required
                          />
                        </label>
                      </>
                    )}
                    <button className="primary" disabled={pending}>
                      Save {action}
                    </button>
                  </form>
                </section>
              ))}
            </>
          )}
          {overview && (
            <section className="stats">
              {[
                ["Gross sales", money(sales)],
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
            <>
              <div className="row">
                <h2>
                  {page === "Discover" ? "Explore Nepal" : "Published events"}
                </h2>
                <i />
                <label className="search">
                  <Search size={16} />
                  <input
                    ref={input}
                    type="search"
                    placeholder="Search events    ⌘ K"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              </div>
              <div className="grid">
                {list.map((e) => (
                  <button
                    key={e.id}
                    className="card"
                    onClick={() => nav("Book", e.id)}
                  >
                    <Poster show={e} />
                    <article>
                      <h3>{e.title}</h3>
                      <p>{date(e.starts)}</p>
                      <p>
                        <MapPin size={14} /> {e.name}, {e.city}
                      </p>
                      {page !== "Discover" && (
                        <progress value={e.sold} max={e.layout.length} />
                      )}
                      <div className="row">
                        {page === "Discover"
                          ? money(e.price)
                          : e.sold + " / " + e.layout.length + " sold"}
                        <i />
                        <ArrowRight size={16} />
                      </div>
                    </article>
                  </button>
                ))}
              </div>
              {!list.length && <p>No matching events</p>}
            </>
          )}
          {page === "Venues" &&
            venues.map((v) => (
              <section key={v.id} className="row">
                <b>{v.name}</b>
                {v.city} · {v.layout.length} seats · v{v.version}
                <i />
                <button onClick={() => nav("Designer", v.id)}>
                  Edit layout
                </button>
              </section>
            ))}
          {page === "Designer" && (
            <Designer
              venue={venues.find((v) => v.id === id)}
              save={(v) => act("venue", v, () => nav("Venues"))}
            />
          )}
          {page === "New event" && (
            <section>
              <p>
                Publishing snapshots the current venue layout. Future edits
                apply to new events only.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  let jpeg;
                  try {
                    jpeg = await cover(f.get("cover") as File);
                  } catch (e) {
                    warn((e as Error).message);
                    return;
                  }
                  act(
                    "publish",
                    {
                      title: f.get("title"),
                      cover: jpeg,
                      general: f.has("general"),
                      venue: Number(f.get("venue")),
                      starts: new Date(
                        f.get("starts") + ":00+05:45",
                      ).toISOString(),
                      price: 100 * Number(f.get("price")),
                    },
                    () => nav("Events"),
                  );
                }}
              >
                <label>
                  Event title
                  <input name="title" required />
                </label>
                <label>
                  Venue
                  <select name="venue" required>
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Starts in Nepal
                  <input type="datetime-local" name="starts" required />
                </label>
                <label>
                  Cover image
                  <input type="file" name="cover" accept="image/*" />
                </label>
                <label>
                  General admission
                  <input name="general" type="checkbox" />
                </label>
                <label>
                  Price (NPR)
                  <input type="number" min="1" name="price" required />
                </label>
                <button className="primary" disabled={pending}>
                  Publish event
                </button>
              </form>
            </section>
          )}
          {page === "Book" && (
            <section>
              <h2>
                {show.name}, {show.city}
              </h2>
              <p>
                {date(show.starts)} · {money(show.price)} per seat
              </p>
              {!order ? (
                <>
                  {show.general ? (
                    <label>
                      General admission ·{" "}
                      {show.layout.length - (show.busy?.length || 0)} remaining
                      <select
                        value={seats.length}
                        onChange={(e) =>
                          pick(
                            Array.from(
                              { length: Number(e.target.value) },
                              (_, i) => "GA " + (i + 1),
                            ),
                          )
                        }
                      >
                        {Array.from({ length: 11 }, (_, n) => (
                          <option key={n} value={n}>
                            {n} tickets
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div className="canvas">
                      <div className="map">
                        S T A G E
                        {show.layout.map((s) => (
                          <button
                            key={s.label}
                            disabled={show.busy?.includes(s.label)}
                            className={seats.includes(s.label) ? "primary" : ""}
                            style={{ left: s.x + 4, top: s.y + 4 }}
                            onClick={() =>
                              pick(
                                seats.includes(s.label)
                                  ? seats.filter((a) => a !== s.label)
                                  : [...seats, s.label],
                              )
                            }
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="row">
                    <label>
                      Promo code
                      <input
                        value={promo}
                        onChange={(e) => coupon(e.target.value)}
                      />
                    </label>
                    {seats.join(", ") || "Choose up to 10 seats"}
                    <i />
                    {money(seats.length * show.price)}
                    <button
                      className="primary"
                      disabled={pending || !seats.length || seats.length > 10}
                      onClick={() =>
                        act(
                          "hold",
                          show.general
                            ? { id, promo, quantity: seats.length }
                            : { id, promo, labels: seats },
                          (r) => {
                            time(Date.now());
                            reserve(r as Order);
                          },
                        )
                      }
                    >
                      Reserve seats
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2>
                    {seats.join(", ")} · {money(order.total)}
                  </h2>
                  <p>
                    {remaining
                      ? "Held for " +
                        Math.floor(remaining / 60) +
                        ":" +
                        String(remaining % 60).padStart(2, "0")
                      : "Hold expired"}
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act(
                        "pay",
                        {
                          id: order.id,
                          email: new FormData(e.currentTarget).get("email"),
                        },
                        () => {
                          reserve(undefined);
                          nav("My tickets");
                        },
                      );
                    }}
                  >
                    <label>
                      Email
                      <input name="email" type="email" required />
                    </label>
                    <button
                      disabled={!remaining || pending}
                      className="primary"
                    >
                      Simulate payment
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() =>
                        act("release", { id: order.id }, () => {
                          reserve(undefined);
                          pick([]);
                        })
                      }
                    >
                      Release seats
                    </button>
                  </form>
                </>
              )}
            </section>
          )}
          {page === "My tickets" &&
            (tickets.length ? (
              tickets.map((t) => (
                <Pass
                  ticket={t}
                  key={t.code}
                  show={events.find((e) => e.id === t.event)!}
                />
              ))
            ) : (
              <p>Your purchased tickets will appear here.</p>
            ))}
          {page === "Attendees" && (
            <section>
              <h2>{bookings.length} paid seats</h2>
              {bookings.map((b) => (
                <p key={b.title + b.label}>
                  {b.email} · {b.title} · {b.label} ·{" "}
                  {b.scanned ? "Checked in" : "Expected"}
                </p>
              ))}
            </section>
          )}
          {page === "Check-in" && (
            <section>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  act<{ title: string; label: string }>(
                    "scan",
                    { code: new FormData(f).get("code") },
                    (r) => {
                      say("Admitted · " + r.title + " · " + r.label);
                      f.reset();
                    },
                  );
                }}
              >
                <label>
                  QR photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      const field = e.target.form?.elements.namedItem(
                        "code",
                      ) as HTMLInputElement;
                      field.value = "";
                      if (file)
                        try {
                          field.value = await decode(file);
                          warn("");
                        } catch (e) {
                          warn((e as Error).message);
                        }
                    }}
                  />
                </label>
                <label>
                  Ticket code
                  <input
                    name="code"
                    placeholder="Scan or paste ticket code"
                    required
                  />
                </label>
                <button className="primary" disabled={pending}>
                  Admit guest
                </button>
              </form>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
