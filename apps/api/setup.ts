import { open, setup } from "./db";
const db = open(".data");
setup(db, process.argv.includes("--seed")).finally(() => db.close());
