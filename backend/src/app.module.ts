import { Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { IdentityGuard } from "./auth/identity.guard";
import { RefreshInterceptor } from "./refresh.interceptor";
import { BookingModule } from "./booking/booking.module";
import { OrganizerModule } from "./organizer/organizer.module";
import { WorkspaceModule } from "./workspace/workspace.module";

@Module({
  imports: [BookingModule, OrganizerModule, WorkspaceModule],
  providers: [
    { provide: APP_GUARD, useClass: IdentityGuard },
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: RefreshInterceptor },
  ],
})
export class AppModule {}
