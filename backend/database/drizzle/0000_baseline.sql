-- Adopt legacy migrations 001-003 on both fresh and existing databases.
create table if not exists organizations(id serial primary key,name text unique not null);
--> statement-breakpoint
create table if not exists members(identity text primary key,org int references organizations);
--> statement-breakpoint
create table if not exists venues(id serial primary key,org int references organizations,name text not null,city text not null,layout jsonb not null,version int default 1,unique(org,name),unique(org,id));
--> statement-breakpoint
create table if not exists events(id serial primary key,org int references organizations,venue int,title text not null,starts timestamptz not null,price int check(price>0),layout jsonb not null,foreign key(org,venue) references venues(org,id),unique(org,title));
--> statement-breakpoint
create table if not exists orders(id uuid primary key,event int references events,buyer text,expires timestamptz,paid timestamptz,email text,total int);
--> statement-breakpoint
create table if not exists seats(event int references events,label text,booking uuid references orders,code uuid unique,scanned timestamptz,primary key(event,label));
--> statement-breakpoint
create index if not exists seats_booking on seats(booking);
--> statement-breakpoint
alter table events add column if not exists general boolean not null default false;
--> statement-breakpoint
create table if not exists covers(event int primary key references events, jpeg bytea not null);
--> statement-breakpoint
create table if not exists expenses(id serial primary key,event int references events,description text not null,amount integer check(amount>0));
--> statement-breakpoint
create table if not exists promotions(event int references events,code text,discount int check(discount between 1 and 100),primary key(event,code));
--> statement-breakpoint
alter table orders add column if not exists promotion text;
