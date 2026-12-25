import { Events } from "@/features/events/Events";
import Link from "next/link";
import { Plus } from "lucide-react";
export const metadata = { title: "Events" };
export default function Page() {
  return (
    <>
      <div className="row">
        <h1>Events</h1>
        <i />
        <Link className="primary" href="/events/new">
          <Plus size={17} />
          Create event
        </Link>
      </div>
      <Events />
    </>
  );
}
