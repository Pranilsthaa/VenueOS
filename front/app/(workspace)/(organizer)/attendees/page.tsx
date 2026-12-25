import { Attendees } from "@/features/operations/Attendees";
export const metadata = { title: "Attendees" };
export default function Page() {
  return (
    <>
      <h1>Attendees</h1>
      <Attendees />
    </>
  );
}
