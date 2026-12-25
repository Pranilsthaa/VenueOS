create table if not exists expenses(id serial primary key,event int references events,description text not null,amount integer check(amount>0));
create table if not exists promotions(event int references events,code text,discount int check(discount between 1 and 100),primary key(event,code));
alter table orders add column if not exists promotion text;
