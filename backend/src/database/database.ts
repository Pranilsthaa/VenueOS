import { PGlite } from "@electric-sql/pglite";
import { ConflictException } from "@nestjs/common";
export const open = (path?: string) => new PGlite(path);
export type DB = ReturnType<typeof open>;
type Query = Pick<DB, "query">;
export async function rows<T = Record<string, unknown>>(
  db: Query,
  q: string,
  ...params: unknown[]
) {
  try {
    return (await db.query<T>(q, params)).rows;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "23505")
      throw new ConflictException("That name or code is already in use.");
    throw error;
  }
}
export async function one<T = Record<string, unknown>>(
  db: Query,
  q: string,
  ...params: unknown[]
) {
  const [row] = await rows<T>(db, q, ...params);
  if (!row) throw new ConflictException("Unavailable or already processed");
  return row;
}

export async function organization(db: DB, staff: string) {
  const [member] = await rows<{ org: number | null }>(
    db,
    "select org from members where identity=$1",
    staff,
  );
  return member?.org ?? null;
}
