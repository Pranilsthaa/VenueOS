import { useEffect, useState } from "react";
import { date, money } from "@/shared/format";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/shared/Workspace";
import type { Show } from "@/shared/models";
export function Checkout({ show }: { show: Show }) {
  const { act, pending, data } = useWorkspace();
  const router = useRouter();
  const id = show.id;
  const order = data.holds.find((hold) => hold.event === id);
  const [selected, pick] = useState<string[]>([]);
  const available = show.layout.length - (show.busy?.length ?? 0);
  // Keep the buyer's own seats visible while the hold is active.
  const seats = order
    ? show.general
      ? order.labels.map((_, i) => "GA " + (i + 1))
      : order.labels
    : show.general
      ? selected.slice(0, available)
      : selected.filter((label) => !show.busy?.includes(label));
  const [now, time] = useState(Date.now);
  const [promo, coupon] = useState("");
  useEffect(() => {
    if (order) {
      const t = setInterval(() => time(Date.now()), 1000);
      return () => clearInterval(t);
    }
  }, [order?.id]);
  const remaining = order
    ? Math.max(0, Math.ceil((Date.parse(order.expires) - now) / 1000))
    : 0;
  return (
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
              General admission · {available} remaining
              <select
                disabled={pending}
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
                {Array.from({ length: Math.min(10, available) + 1 }, (_, n) => (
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
                    aria-pressed={seats.includes(s.label)}
                    disabled={
                      pending ||
                      show.busy?.includes(s.label) ||
                      (seats.length >= 10 && !seats.includes(s.label))
                    }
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
              <input value={promo} onChange={(e) => coupon(e.target.value)} />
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
                  () => {
                    time(Date.now());
                    pick([]);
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
                  router.replace("/tickets");
                },
              );
            }}
          >
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <button disabled={!remaining || pending} className="primary">
              Simulate payment
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                act("release", { id: order.id }, () => {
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
  );
}
