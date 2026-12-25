import { EventDetails } from "@/features/booking/EventDetails";
import { notFound } from "next/navigation";
export const metadata = { title: "Book" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[1-9][0-9]*$/.test(id) || !Number.isSafeInteger(Number(id)))
    notFound();
  return (
    <>
      <EventDetails id={Number(id)} />
    </>
  );
}
