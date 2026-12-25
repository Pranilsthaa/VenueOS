import { money } from "../../shared/format";
import type { Message, Mutation, State } from "../../shared/models";
export function Finance({
  data,
  act,
  pending,
  say,
}: Mutation & { data: State; say: Message }) {
  const mine = data.events.filter((e) => e.mine);
  const { sales, costs, orders, net, byEvent } = data.finance;
  return (
    <>
      <section>
        <h2>{money(net)} net</h2>
        <p>
          {money(sales)} sales · {money(costs)} expenses · {orders} orders
        </p>
        {mine.map((e) => {
          return (
            <article key={e.id}>
              <div className="row">
                <b>{e.title}</b>
                <i />
                {money(byEvent[e.id]?.net ?? 0)} net ·{" "}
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
      {(["expense", "promo"] as const).map((action) => (
        <section key={action}>
          <h2>
            {action === "expense" ? "Record expense" : "Create promo code"}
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
                  <input name="code" required pattern="[A-Za-z0-9]{3,30}" />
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
  );
}
