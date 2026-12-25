"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section>
      <h1>This page couldn’t load</h1>
      <button onClick={reset}>Try again</button>{" "}
      <Link href="/discover">Discover events</Link>
    </section>
  );
}
