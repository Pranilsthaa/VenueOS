create table if not exists organizations(id serial primary key,name text unique not null);
create table if not exists members(identity text primary key,org int references organizations);
create table if not exists venues(id serial primary key,org int references organizations,name text not null,city text not null,layout jsonb not null,version int default 1,unique(org,name),unique(org,id));
create table if not exists events(id serial primary key,org int references organizations,venue int,title text not null,starts timestamptz not null,price int check(price>0),layout jsonb not null,foreign key(org,venue) references venues(org,id),unique(org,title));
create table if not exists orders(id uuid primary key,event int references events,buyer text,expires timestamptz,paid timestamptz,email text,total int);
create table if not exists seats(event int references events,label text,booking uuid references orders,code uuid unique,scanned timestamptz,primary key(event,label));
create index if not exists seats_booking on seats(booking);
