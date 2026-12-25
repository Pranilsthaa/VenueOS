import { VenueEditor } from "@/features/venues/VenueEditor";
export const metadata = { title: "New venue" };
export default function Page() {
  return (
    <>
      <h1>New venue</h1>
      <VenueEditor />
    </>
  );
}
