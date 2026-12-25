alter table events add column if not exists general boolean not null default false;
create table if not exists covers(event int primary key references events, jpeg bytea not null);
