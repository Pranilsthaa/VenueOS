"use client";
import { redirect } from "next/navigation";
import { useWorkspace } from "@/shared/Workspace";
export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!useWorkspace().data.org) redirect("/discover");
  return children;
}
