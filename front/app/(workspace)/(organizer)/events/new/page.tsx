import { PublishEvent } from "@/features/events/PublishEvent";
export const metadata = { title: "New event" };
export default function Page() {
  return (
    <>
      <h1>New event</h1>
      <PublishEvent />
    </>
  );
}
