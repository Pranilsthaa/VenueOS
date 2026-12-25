import { Events } from "@/features/events/Events";
export const metadata = { title: "Discover" };
export default function Page() {
  return (
    <>
      <h1>Discover</h1>
      <Events discover />
    </>
  );
}
