export type PaidSeat = { id: string; event: number; total: number };
export type ExpenseEntry = { event: number; amount: number };

function emptyTotals() {
  return { sales: 0, costs: 0, orders: 0, net: 0 };
}

export function summarizeFinance(
  bookings: PaidSeat[],
  expenses: ExpenseEntry[],
) {
  const events = new Map<number, ReturnType<typeof emptyTotals>>();
  function forEvent(id: number) {
    const totals = events.get(id) ?? emptyTotals();
    events.set(id, totals);
    return totals;
  }

  // Attendee rows repeat the order total for every seat in a group.
  const counted = new Set<string>();
  for (const booking of bookings) {
    if (counted.has(booking.id)) continue;
    counted.add(booking.id);
    const totals = forEvent(booking.event);
    totals.orders++;
    totals.sales += booking.total;
  }
  for (const expense of expenses)
    forEvent(expense.event).costs += expense.amount;
  const summary = emptyTotals();
  for (const totals of events.values()) {
    totals.net = totals.sales - totals.costs;
    summary.sales += totals.sales;
    summary.orders += totals.orders;
    summary.costs += totals.costs;
    summary.net += totals.net;
  }
  return { ...summary, byEvent: Object.fromEntries(events) };
}
