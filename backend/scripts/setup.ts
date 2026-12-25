import { connect } from "../src/database/setup";
import { config } from "../src/config";
async function main() {
  const db = await connect(config.data, process.argv.includes("--seed"));
  await db.$client.close();
}
void main();
