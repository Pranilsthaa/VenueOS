import type { Results, State } from "./models";
const auth = async () =>
  (await import("@supabase/ssr")).createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
export async function signIn(f: FormData) {
  const r = await (
    await auth()
  ).auth.signInWithPassword({
    email: String(f.get("email")),
    password: String(f.get("password")),
  });

  return Boolean(r.data.session);
}
export async function signOut() {
  await (await auth()).auth.signOut();
  location.reload();
}
export function request(action: "state"): Promise<State>;
export function request<K extends keyof Results>(
  action: K,
  body: unknown,
): Promise<Results[K]>;
export async function request(action: string, body?: unknown) {
  const session =
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      ? (await (await auth()).auth.getSession()).data.session
      : null;
  const token = session?.access_token;
  const res = await fetch("/api/" + action, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw Error("Sign in");
  const data = await res.json();
  if (!res.ok) throw Error(data.message || "Service unavailable");
  return data;
}
