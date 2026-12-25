export type Seat = { label: string; x: number; y: number };
export type Venue = {
  id: number;
  name: string;
  city: string;
  layout: Seat[];
  version: number;
};
export type Show = {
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
export type TicketData = {
  code: string;
  event: number;
  label: string;
  scanned: string | null;
};
type Totals = { orders: number; sales: number; costs: number; net: number };
export type State = {
  expenses: {
    event: number;
    description: string;
    amount: number;
    id: number;
  }[];
  promotions: { event: number; code: string; discount: number }[];
  demo: boolean;
  org: string | null;
  finance: Totals & { byEvent: Partial<Record<number, Totals>> };
  venues: Venue[];
  events: Show[];
  tickets: TicketData[];
  bookings: {
    id: string;
    total: number;
    email: string;
    title: string;
    label: string;
    scanned: string | null;
  }[];
};
export type Order = { id: string; total: number; expires: string };

export type Page =
  | "Overview"
  | "Events"
  | "Venues"
  | "Attendees"
  | "Check-in"
  | "Discover"
  | "My tickets"
  | "Finance"
  | "Designer"
  | "New event"
  | "Book";
export type Navigate = (page: Page, id?: number) => void;
export type Results = {
  hold: Order;
  scan: { title: string; label: string };
  pay: unknown;
  release: unknown;
  expense: unknown;
  promo: unknown;
  publish: unknown;
  venue: unknown;
};
export type Mutation = {
  pending: boolean;
  act: <K extends keyof Results>(
    action: K,
    body: unknown,
    done: (value: Results[K]) => void,
  ) => Promise<void>;
};
export type Message = (value: string) => void;
