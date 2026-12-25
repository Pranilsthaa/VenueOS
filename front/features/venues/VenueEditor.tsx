"use client";
import dynamic from "next/dynamic";
import { notFound, useRouter } from "next/navigation";
import { useWorkspace } from "@/shared/Workspace";
const Designer = dynamic(() => import("./Designer"), {
  ssr: false,
  loading: () => <p>Loading venue editor…</p>,
});
export function VenueEditor({ id }: { id?: number }) {
  const { data, act } = useWorkspace();
  const router = useRouter();
  const venue = data.venues.find((venue) => venue.id === id);
  if (id !== undefined && !venue) notFound();
  return (
    <Designer
      key={id ?? "new"}
      venue={venue}
      save={(input) => act("venue", input, () => router.replace("/venues"))}
    />
  );
}
