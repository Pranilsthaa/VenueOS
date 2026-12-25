import { signIn } from "../../shared/api";
import type { Message } from "../../shared/models";
export function SignIn({
  error,
  notice,
  say,
  onSuccess,
}: {
  error: string;
  notice: string;
  say: Message;
  onSuccess: () => void;
}) {
  return (
    <main>
      <h1>VenueOS</h1>
      {error === "Sign in" ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (await signIn(f)) onSuccess();
            else say("Sign-in failed");
          }}
        >
          <input aria-label="Email" type="email" name="email" required />
          <input
            aria-label="Password"
            type="password"
            name="password"
            required
          />
          <button>Sign in</button>
          {notice}
        </form>
      ) : (
        error || "Opening workspace…"
      )}
    </main>
  );
}
