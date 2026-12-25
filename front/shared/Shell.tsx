import { useState, type ReactNode } from "react";
import { signOut } from "./api";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  { href: "/", name: "Overview", icon: LayoutDashboard },
  { href: "/events", name: "Events", icon: CalendarDays },
  { href: "/venues", name: "Venues", icon: Armchair },
  { href: "/attendees", name: "Attendees", icon: Users },
  { href: "/check-in", name: "Check-in", icon: ScanLine },
  { href: "/discover", name: "Discover", icon: Compass },
  { href: "/tickets", name: "My tickets", icon: Ticket },
] as const;
export function Shell({
  org,
  demo,
  children,
}: {
  org: string | null;
  demo: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const section = links.find(
    ({ href }) => pathname === href || pathname.startsWith(href + "/"),
  );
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
        {links.map(({ name, icon: Icon, href }) =>
          !org && href !== "/discover" && href !== "/tickets" ? null : (
            <div key={name}>
              {(href === "/" || href === "/discover") && (
                <small>
                  {href === "/discover" ? "Box office" : "Workspace"}
                </small>
              )}
              <Link
                href={href}
                title={name}
                aria-label={name}
                aria-current={pathname === href ? "page" : undefined}
                className={section?.href === href ? "active" : ""}
              >
                <Icon size={18} />
                <span>{name}</span>
              </Link>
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
          {section?.name ?? "Finance"}
          <i />
          <button aria-label="Change theme" onClick={() => theme(!dark)}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
