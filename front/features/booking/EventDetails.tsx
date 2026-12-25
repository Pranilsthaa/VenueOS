"use client";
import { notFound } from "next/navigation";
import { useWorkspace } from "@/shared/Workspace";
import { Checkout } from "./Checkout";
export function EventDetails({ id }: { id: number }) {
  const { data } = useWorkspace();
  const show = data.events.find((event) => event.id === id);
  if (!show) notFound();
  return (
    <>
      <h1>{show.title}</h1>
      <Checkout key={id} show={show} />
    </>
  );
}
