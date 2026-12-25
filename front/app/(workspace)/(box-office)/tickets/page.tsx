import { Tickets } from "@/features/tickets/Tickets";
export const metadata = { title: "My tickets" };
export default function Page() {
  return (
    <>
      <h1>My tickets</h1>
      <Tickets />
    </>
  );
}
