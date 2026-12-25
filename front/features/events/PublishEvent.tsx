"use client";
import { cover } from "@/shared/media";
import { useRouter } from "next/navigation";
import { useWorkspace } from "@/shared/Workspace";
export function PublishEvent() {
  const {
    data: { venues },
    pending,
    act,
    warn,
  } = useWorkspace();
  const router = useRouter();
  return (
    <section>
      <p>
        Publishing snapshots the current venue layout. Future edits apply to new
        events only.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          let jpeg;
          try {
            jpeg = await cover(f.get("cover") as File);
          } catch (e) {
            warn((e as Error).message);
            return;
          }
          act(
            "publish",
            {
              title: f.get("title"),
              cover: jpeg,
              general: f.has("general"),
              venue: Number(f.get("venue")),
              starts: new Date(f.get("starts") + ":00+05:45").toISOString(),
              price: 100 * Number(f.get("price")),
            },
            () => router.replace("/events"),
          );
        }}
      >
        <label>
          Event title
          <input name="title" required />
        </label>
        <label>
          Venue
          <select name="venue" required>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Starts in Nepal
          <input type="datetime-local" name="starts" required />
        </label>
        <label>
          Cover image
          <input type="file" name="cover" accept="image/*" />
        </label>
        <label>
          General admission
          <input name="general" type="checkbox" />
        </label>
        <label>
          Price (NPR)
          <input type="number" min="1" name="price" required />
        </label>
        <button className="primary" disabled={pending}>
          Publish event
        </button>
      </form>
    </section>
  );
}
