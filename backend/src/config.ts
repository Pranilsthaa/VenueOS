import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile();

export const config = {
  demo: process.env.VENUE_DEMO === "1",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};

export function databaseUrl({
  direct = false,
  local = false,
  test = false,
} = {}) {
  const key = test ? "TEST_DATABASE_URL" : "DATABASE_URL";
  const value = process.env[key];
  if (!value || !URL.canParse(value) || !/^postgres(ql)?:\/\//.test(value))
    throw new Error(`Set ${key} to a PostgreSQL URI in backend/.env`);
  const url = new URL(value);
  if (
    (local || test) &&
    (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.searchParams.has("host"))
  )
    throw new Error("Demo, seed and tests require a local PostgreSQL database");
  if (url.hostname.endsWith(".neon.tech")) {
    if (direct) url.hostname = url.hostname.replace(/-pooler\./, ".");
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.href;
}
