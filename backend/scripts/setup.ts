import { databaseUrl } from "../src/config";
import { open } from "../src/database/database";
import { setup } from "../src/database/setup";

async function main() {
  const seed = process.argv.includes("--seed");
  const db = open(databaseUrl({ direct: true, local: seed }));
  try {
    await setup(db, seed);
    console.log(
      seed ? "Demo data ready." : "PostgreSQL migrations are up to date.",
    );
  } finally {
    await db.$client.end();
  }
}
void main();
