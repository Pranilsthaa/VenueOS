import {
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  StreamableFile,
} from "@nestjs/common";
import { Public, CurrentActor, type Actor } from "../auth/identity.guard";
import { WorkspaceService } from "./workspace.service";

@Controller()
export class WorkspaceController {
  constructor(private readonly workspace: WorkspaceService) {}

  @Public()
  @Get("health")
  health() {
    return this.workspace.health();
  }

  @Public()
  @Get("cover/:id")
  @Header("X-Content-Type-Options", "nosniff")
  async cover(@Param("id", ParseIntPipe) id: number) {
    return new StreamableFile(await this.workspace.cover(id), {
      type: "image/jpeg",
    });
  }

  @Get("state")
  @Header("Cache-Control", "private, no-store")
  state(@CurrentActor() actor: Actor) {
    return this.workspace.state(actor.staff, actor.buyer);
  }
}
