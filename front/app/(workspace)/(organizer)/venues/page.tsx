import { Venues } from "@/features/venues/Venues";
import Link from "next/link";
export const metadata = { title: "Venues" };
export default function Page() {
  return (
    <>
      <div className="row">
        <h1>Venues</h1>
        <i />
        <Link className="primary" href="/venues/new">
          New venue
        </Link>
      </div>
      <Venues />
    </>
  );
}
