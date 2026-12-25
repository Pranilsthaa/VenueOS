import { CheckIn } from "@/features/operations/CheckIn";
export const metadata = { title: "Check-in" };
export default function Page() {
  return (
    <>
      <h1>Check-in</h1>
      <CheckIn />
    </>
  );
}
