import { open, setup } from "./db";
const db = open(process.env.VENUE_DATA || ".data");
setup(db, process.argv.includes("--seed")).finally(() => db.close());
