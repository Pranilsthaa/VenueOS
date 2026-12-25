import { VenueEditor } from "@/features/venues/VenueEditor";
import { notFound } from "next/navigation";
export const metadata = { title: "Edit venue" };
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
      <h1>Edit venue</h1>
      <VenueEditor id={Number(id)} />
    </>
  );
}
