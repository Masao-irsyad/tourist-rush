create table if not exists public.rush_rooms (
 id text primary key, status text not null default 'lobby', started_at timestamptz,
 ends_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.rush_players (
 id uuid primary key default gen_random_uuid(), room_id text not null references public.rush_rooms(id) on delete cascade,
 nickname text not null, team text not null, token_hash text not null,
 score integer not null default 0, deliveries integer not null default 0,
 x integer not null default 1, y integer not null default 1,
 carrying boolean not null default false, updated_at timestamptz not null default now()
);
create index if not exists rush_players_room_idx on public.rush_players(room_id);
alter table public.rush_rooms enable row level security;
alter table public.rush_players enable row level security;
-- No public policies: all reads and writes go through authenticated Netlify functions.
