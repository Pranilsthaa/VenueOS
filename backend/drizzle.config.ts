import { defineConfig } from "drizzle-kit";
import { databaseUrl } from "./src/config";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/database/schema.ts",
  out: "./database/drizzle",
  ...(process.env.DATABASE_URL && {
    dbCredentials: { url: databaseUrl({ direct: true }) },
  }),
});
