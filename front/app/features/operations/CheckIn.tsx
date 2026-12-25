import { decode } from "../../shared/media";
import type { Message, Mutation } from "../../shared/models";
export function CheckIn({
  act,
  pending,
  warn,
  say,
}: Mutation & { warn: Message; say: Message }) {
  return (
    <section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget;
          act("scan", { code: new FormData(f).get("code") }, (r) => {
            say("Admitted · " + r.title + " · " + r.label);
            f.reset();
          });
        }}
      >
        <label>
          QR photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              const field = e.target.form?.elements.namedItem(
                "code",
              ) as HTMLInputElement;
              field.value = "";
              if (file)
                try {
                  field.value = await decode(file);
                  warn("");
                } catch (e) {
                  warn((e as Error).message);
                }
            }}
          />
        </label>
        <label>
          Ticket code
          <input name="code" placeholder="Scan or paste ticket code" required />
        </label>
        <button className="primary" disabled={pending}>
          Admit guest
        </button>
      </form>
    </section>
  );
}
