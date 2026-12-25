import { Module } from "@nestjs/common";
import { DatabaseModule } from "../database/database.module";
import { OrganizerController } from "./organizer.controller";
import { OrganizerService } from "./organizer.service";
@Module({
  imports: [DatabaseModule],
  controllers: [OrganizerController],
  providers: [OrganizerService],
})
export class OrganizerModule {}
