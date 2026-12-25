import { Pool } from "pg";
import { ConflictException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export function open(connectionString: string, options?: string) {
  const pool = new Pool({
    connectionString,
    options,
    enableChannelBinding: true,
    connectionTimeoutMillis: 15000,
  });
  return drizzle(pool, { schema });
}
export type DB = ReturnType<typeof open>;

// Conditional writes return no row for stale versions, lost holds and duplicate scans.
export async function one<T>(query: PromiseLike<T[]>): Promise<T> {
  try {
    const [row] = await query;
    if (!row) throw new ConflictException("Unavailable or already processed");
    return row;
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    if (cause instanceof Error && "code" in cause && cause.code === "23505")
      throw new ConflictException("That name or code is already in use.");
    throw error;
  }
}

export async function organization(db: DB, staff: string) {
  const { members } = schema;
  const [member] = await db
    .select({ org: members.org })
    .from(members)
    .where(eq(members.identity, staff));
  return member?.org ?? null;
}
