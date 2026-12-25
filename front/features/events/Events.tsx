"use client";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { date, money } from "@/shared/format";
import Link from "next/link";
import { useWorkspace } from "@/shared/Workspace";
import { Poster } from "./Poster";
export function Events({ discover = false }: { discover?: boolean }) {
  const { data } = useWorkspace();
  const events = discover
    ? data.events
    : data.events.filter((event) => event.mine);
  const [query, search] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function keyboard(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, []);
  const matches = (s: string) => s.toLowerCase().includes(query.toLowerCase());
  const list = events.filter((e) =>
    matches([e.title, e.name, e.city].join(" ")),
  );
  return (
    <>
      <div className="row">
        <h2>{discover ? "Explore Nepal" : "Published events"}</h2>
        <i />
        <label className="search">
          <Search size={16} />
          <input
            ref={input}
            type="search"
            placeholder="Search events    ⌘ K"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      </div>
      <div className="grid">
        {list.map((e) => (
          <Link key={e.id} className="card" href={`/discover/${e.id}`}>
            <Poster show={e} />
            <article>
              <h3>{e.title}</h3>
              <p>{date(e.starts)}</p>
              <p>
                <MapPin size={14} /> {e.name}, {e.city}
              </p>
              {!discover && <progress value={e.sold} max={e.layout.length} />}
              <div className="row">
                {discover
                  ? money(e.price)
                  : e.sold + " / " + e.layout.length + " sold"}
                <i />
                <ArrowRight size={16} />
              </div>
            </article>
          </Link>
        ))}
      </div>
      {!list.length && <p>No matching events</p>}
    </>
  );
}
