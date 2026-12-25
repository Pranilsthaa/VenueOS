import { useState, type ReactNode } from "react";
import { signOut } from "./api";
import type { Navigate, Page } from "./models";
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
  PanelLeft,
  ChevronRight,
} from "lucide-react";
const links = [
  ["Overview", LayoutDashboard],
  ["Events", CalendarDays],
  ["Venues", Armchair],
  ["Attendees", Users],
  ["Check-in", ScanLine],
  ["Discover", Compass],
  ["My tickets", Ticket],
] as const;

export function Shell({
  org,
  demo,
  page,
  nav,
  locked,
  children,
}: {
  org: string | null;
  demo: boolean;
  page: Page;
  nav: Navigate;
  locked: boolean;
  children: ReactNode;
}) {
  const [dark, theme] = useState(false),
    [small, collapse] = useState(false);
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
                disabled={locked}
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
          <p>{demo ? "Local demo" : "Connected"}</p>
          {!demo && <button onClick={signOut}>Sign out</button>}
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
        {children}{" "}
      </div>
    </div>
  );
}
