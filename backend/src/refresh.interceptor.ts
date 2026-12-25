import {
  Injectable,
  type ExecutionContext,
  type CallHandler,
  type NestInterceptor,
  type OnApplicationBootstrap,
  type BeforeApplicationShutdown,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { tap } from "rxjs";
import { Server } from "socket.io";

@Injectable()
export class RefreshInterceptor
  implements NestInterceptor, OnApplicationBootstrap, BeforeApplicationShutdown
{
  private readonly io = new Server();
  constructor(private readonly host: HttpAdapterHost) {}

  onApplicationBootstrap() {
    this.io.attach(this.host.httpAdapter.getHttpServer(), {
      path: "/api/live",
      addTrailingSlash: false,
      transports: ["websocket", "polling"],
    });
  }
  intercept(context: ExecutionContext, next: CallHandler) {
    if (context.switchToHttp().getRequest().method !== "POST")
      return next.handle();
    return next.handle().pipe(tap(() => this.io.emit("refresh")));
  }
  beforeApplicationShutdown() {
    this.io.disconnectSockets(true);
    this.io.engine.close();
  }
}
