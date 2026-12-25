import { Module, type OnApplicationShutdown } from "@nestjs/common";
import { PGlite } from "@electric-sql/pglite";
import { config } from "../config";
import { open } from "./database";
import { setup } from "./setup";

@Module({
  providers: [
    {
      provide: PGlite,
      useFactory: async () => {
        const db = open(config.data);
        await setup(db, config.demo);
        return db;
      },
    },
  ],
  exports: [PGlite],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(private readonly db: PGlite) {}

  async onApplicationShutdown() {
    await this.db.close();
  }
}
