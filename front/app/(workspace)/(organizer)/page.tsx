import { Stats } from "@/features/finance/Stats";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Events } from "@/features/events/Events";
export const metadata = { title: "Overview" };
export default function Page() {
  return (
    <>
      <div className="row">
        <h1>Overview</h1>
        <i />
        <Link className="primary" href="/events/new">
          <Plus size={17} />
          Create event
        </Link>
      </div>
      <div className="row">
        <Link href="/finance">
          Finance &amp; promotions <ArrowRight size={15} />
        </Link>
      </div>
      <Stats />
      <Events />
    </>
  );
}
