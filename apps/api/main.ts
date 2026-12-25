import "reflect-metadata";
import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Res,
  Module,
  ForbiddenException,
  UnauthorizedException,
  Param,
  BadRequestException,
  HttpException,
} from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { Request, Response } from "express";
import { Server } from "socket.io";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import {
  open,
  setup,
  rows,
  one,
  venue,
  publish,
  membership,
  hold,
  pay,
  scan,
} from "./db";
const db = open(process.env.VENUE_DATA || ".data");
const demo = process.env.VENUE_DEMO === "1";
const io = new Server();
async function identity(req: Request, res: Response) {
  if (demo) {
    let sid = req.headers.cookie?.match(
      /(?:^|; )venue=([a-f0-9-]{36})(?:;|$)/,
    )?.[1];
    if (!sid) {
      sid = crypto.randomUUID();
      res.cookie("venue", sid, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 86400000 * 30,
      });
    }
    return { buyer: sid, staff: "demo0" };
  }
  const url = z.url().parse(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const auth = createClient(
    url,
    z.string().min(1).parse(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  ).auth;
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) throw new UnauthorizedException();
  const { data } = await auth.getClaims(token);
  if (
    !data ||
    data.claims.iss !== url + "/auth/v1" ||
    data.claims.aud !== "authenticated" ||
    !data.claims.exp ||
    data.claims.exp <= Date.now() / 1000
  )
    throw new UnauthorizedException();
  return { staff: data.claims.sub, buyer: data.claims.sub };
}
@Controller("api")
class Api {
  @Get("health") health() {
    return one(db, "select true as ready");
  }
  @Get("cover/:id") async cover(@Param("id") id: string, @Res() res: Response) {
    const { jpeg } = await one(
      db,
      "select jpeg from covers where event=$1",
      Number(id),
    );
    res
      .type("image/jpeg")
      .set("X-Content-Type-Options", "nosniff")
      .send(Buffer.from(z.instanceof(Uint8Array).parse(jpeg)));
  }
  @Get("state") async state(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader("Cache-Control", "private, no-store");
    const { staff, buyer } = await identity(req, res);
    const org = (
      await rows(db, "select org from members where identity=$1", staff)
    )[0]?.org;
    const events = await rows(
      db,
      `select e.*,exists(select 1 from covers where event=e.id) as cover,v.name,v.city,e.org=$1 as mine,
 (select json_agg(s.label) from seats s join orders o on o.id=s.booking where s.event=e.id and (o.paid is not null or o.expires>now())) busy,
 (select count(*)::int from seats s where s.event=e.id and s.code is not null) sold
 from events e join venues v on v.id=e.venue order by e.starts`,
      org ?? null,
    );
    const tickets = await rows(
      db,
      "select s.code,s.label,s.event,s.scanned from seats s join orders o on o.id=s.booking where o.buyer=$1 and o.paid is not null",
      buyer,
    );
    const venues = await rows(
      db,
      "select * from venues where org=$1 order by id",
      org ?? null,
    );
    const bookings = await rows(
      db,
      "select o.email,o.paid,o.total,e.title,s.label,s.scanned,o.id from orders o join events e on e.id=o.event join seats s on s.booking=o.id where e.org=$1 and o.paid is not null order by paid desc",
      org ?? null,
    );
    return {
      events,
      tickets,
      venues,
      bookings,
      expenses: await rows(
        db,
        "select x.* from expenses x join events e on x.event=e.id where e.org=$1",
        org ?? null,
      ),
      promotions: await rows(
        db,
        "select x.* from promotions x join events e on x.event=e.id where e.org=$1",
        org ?? null,
      ),
      demo,
      org: org
        ? (await one(db, "select name from organizations where id=$1", org))
            .name
        : null,
    };
  }
  @Post(":action") async act(
    @Param("action") action: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (
      !req.is("application/json") ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      throw new ForbiddenException();
    const { staff, buyer } = await identity(req, res);
    try {
      let result;
      if (action === "hold") result = await hold(db, buyer, body);
      else if (action === "pay") result = await pay(db, buyer, body);
      else if (action === "release")
        result = await one(
          db,
          "update orders set expires=now() where id=$1 and buyer=$2 and paid is null returning id",
          z.uuid().parse(body.id),
          buyer,
        );
      else {
        const org = await membership(db, staff);
        if (action === "expense")
          result = await one(
            db,
            "insert into expenses(event,description,amount) select id,$3,$4 from events where org=$1 and id=$2 returning id",
            org,
            z.int().parse(body.event),
            z.string().trim().min(2).max(80).parse(body.description),
            z.int().positive().parse(body.amount),
          );
        else if (action === "promo")
          result = await one(
            db,
            "insert into promotions(event,code,discount) select id,$3,$4 from events where org=$1 and id=$2 returning code",
            org,
            z.int().parse(body.event),
            z
              .string()
              .trim()
              .toUpperCase()
              .regex(/^[A-Z0-9]{3,30}$/)
              .parse(body.code),
            z.int().min(1).max(100).parse(body.discount),
          );
        else if (action === "scan") result = await scan(db, org, body.code);
        else if (action === "publish") result = await publish(db, org, body);
        else if (action === "venue") {
          const v = venue.parse(body);
          const args = [org, v.name, v.city, JSON.stringify(v.layout)];
          result = v.id
            ? await one(
                db,
                "update venues set name=$2,city=$3,layout=$4,version=version+1 where org=$1 and id=$5 and version=$6 returning id",
                ...args,
                v.id,
                v.version,
              )
            : await one(
                db,
                "insert into venues(org,name,city,layout) values($1,$2,$3,$4) returning id",
                ...args,
              );
        } else throw new BadRequestException();
      }
      io.emit("refresh");
      return result;
    } catch (e) {
      if (e instanceof HttpException) throw e;
      throw new BadRequestException(
        "Check your details and use a unique name.",
      );
    }
  }
}
@Module({ controllers: [Api] })
class App {}
async function main() {
  await setup(db, demo);
  const app = await NestFactory.create(App);
  io.attach(app.getHttpServer(), {
    addTrailingSlash: false,
    transports: ["websocket", "polling"],
    path: "/api/live",
  });
  await app.listen(4000, "127.0.0.1");
}
main();
