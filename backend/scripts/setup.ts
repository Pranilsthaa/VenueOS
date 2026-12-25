import { open } from "../src/database/database";
import { setup } from "../src/database/setup";
const db = open(process.env.VENUE_DATA || ".data");
setup(db, process.argv.includes("--seed")).finally(() => db.close());
