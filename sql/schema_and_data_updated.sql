-- PostgreSQL schema and seed data for Pokemon battle application
-- This script is designed to run on Supabase (PostgreSQL).

-- ======================================
-- 1. Basic lookup tables
-- ======================================

create table if not exists pokemon_type (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table if not exists pokemon (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type uuid not null references pokemon_type (id) on delete restrict,
  image text,
  power integer not null check (power between 10 and 100),
  life integer not null check (life between 50 and 100)
);

create table if not exists weakness (
  id uuid primary key default gen_random_uuid(),
  type1 uuid not null references pokemon_type (id) on delete cascade,
  type2 uuid not null references pokemon_type (id) on delete cascade,
  factor numeric(3, 1) not null,
  constraint weakness_unique_pair unique (type1, type2)
);

-- ======================================
-- 2. Team related tables (Requirement 4)
-- ======================================

create table if not exists team (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists team_pokemon (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references team (id) on delete cascade,
  pokemon_id uuid not null references pokemon (id) on delete restrict,
  slot integer not null check (slot between 1 and 6),
  constraint team_pokemon_unique_slot unique (team_id, slot)
);

-- ======================================
-- 3. Seed data for types
-- ======================================

insert into pokemon_type (name)
values ('fire'), ('water'), ('grass')
on conflict (name) do nothing;

-- Helper CTEs for type ids
with fire as (
  select id from pokemon_type where name = 'fire'
),
water as (
  select id from pokemon_type where name = 'water'
),
grass as (
  select id from pokemon_type where name = 'grass'
)

-- ======================================
-- 4. Weakness chart (Requirement 2)
-- ======================================
insert into weakness (type1, type2, factor)
select f.id, f.id, 1 from pokemon_type f
on conflict (type1, type2) do nothing;

-- fire row
insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'fire') as type1,
  (select id from pokemon_type where name = 'water') as type2,
  0.5::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'fire') as type1,
  (select id from pokemon_type where name = 'grass') as type2,
  2::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

-- water row
insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'water') as type1,
  (select id from pokemon_type where name = 'fire') as type2,
  2::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'water') as type1,
  (select id from pokemon_type where name = 'grass') as type2,
  0.5::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

-- grass row
insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'grass') as type1,
  (select id from pokemon_type where name = 'fire') as type2,
  0.5::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

insert into weakness (type1, type2, factor)
select
  (select id from pokemon_type where name = 'grass') as type1,
  (select id from pokemon_type where name = 'water') as type2,
  2::numeric
on conflict (type1, type2) do update set factor = excluded.factor;

-- ======================================
-- 5. Insert at least 5 Pokemons for each type (Requirement 3)
--    Example data uses public image URLs from pokemondb.net
-- ======================================

-- Fire pokemons
insert into pokemon (name, type, image, power, life)
values
  ('Charmander', (select id from pokemon_type where name = 'fire'), 'https://img.pokemondb.net/artwork/large/charmander.jpg', 40, 80),
  ('Vulpix', (select id from pokemon_type where name = 'fire'), 'https://img.pokemondb.net/artwork/large/vulpix.jpg', 35, 75),
  ('Growlithe', (select id from pokemon_type where name = 'fire'), 'https://img.pokemondb.net/artwork/large/growlithe.jpg', 50, 85),
  ('Ponyta', (select id from pokemon_type where name = 'fire'), 'https://img.pokemondb.net/artwork/large/ponyta.jpg', 60, 90),
  ('Magmar', (select id from pokemon_type where name = 'fire'), 'https://img.pokemondb.net/artwork/large/magmar.jpg', 70, 95)
on conflict do nothing;

-- Water pokemons
insert into pokemon (name, type, image, power, life)
values
  ('Squirtle', (select id from pokemon_type where name = 'water'), 'https://img.pokemondb.net/artwork/large/squirtle.jpg', 35, 90),
  ('Psyduck', (select id from pokemon_type where name = 'water'), 'https://img.pokemondb.net/artwork/large/psyduck.jpg', 45, 80),
  ('Poliwag', (select id from pokemon_type where name = 'water'), 'https://img.pokemondb.net/artwork/large/poliwag.jpg', 40, 85),
  ('Tentacool', (select id from pokemon_type where name = 'water'), 'https://img.pokemondb.net/artwork/large/tentacool.jpg', 55, 85),
  ('Seel', (select id from pokemon_type where name = 'water'), 'https://img.pokemondb.net/artwork/large/seel.jpg', 60, 95)
on conflict do nothing;

-- Grass pokemons
insert into pokemon (name, type, image, power, life)
values
  ('Bulbasaur', (select id from pokemon_type where name = 'grass'), 'https://img.pokemondb.net/artwork/large/bulbasaur.jpg', 45, 85),
  ('Oddish', (select id from pokemon_type where name = 'grass'), 'https://img.pokemondb.net/artwork/large/oddish.jpg', 35, 80),
  ('Bellsprout', (select id from pokemon_type where name = 'grass'), 'https://img.pokemondb.net/artwork/large/bellsprout.jpg', 50, 80),
  ('Exeggcute', (select id from pokemon_type where name = 'grass'), 'https://img.pokemondb.net/artwork/large/exeggcute.jpg', 55, 90),
  ('Tangela', (select id from pokemon_type where name = 'grass'), 'https://img.pokemondb.net/artwork/large/tangela.jpg', 65, 95)
on conflict do nothing;

-- ======================================
-- 6. PostgreSQL functions for Requirement 5
-- ======================================

-- Drop existing function if it exists (to avoid type mismatch errors)
DROP FUNCTION IF EXISTS insert_team_of_six(text, uuid[]);
DROP FUNCTION IF EXISTS get_teams_with_power();

-- Function: insert a team of 6 pokemons
create or replace function insert_team_of_six(p_name text, p_pokemon_ids uuid[])
returns uuid
language plpgsql
as $$
declare
  new_team_id uuid;
  i integer;
begin
  if array_length(p_pokemon_ids, 1) != 6 then
    raise exception 'Team must contain exactly 6 pokemons';
  end if;

  insert into team (name) values (p_name) returning id into new_team_id;

  i := 1;
  while i <= 6 loop
    insert into team_pokemon (team_id, pokemon_id, slot)
    values (new_team_id, p_pokemon_ids[i], i);
    i := i + 1;
  end loop;

  return new_team_id;
end;
$$;

-- Function: get list of all pokemon teams ordered by team power
-- Team power = sum of each pokemon.power in the team
-- Fixed: Changed total_power from integer to bigint to match SUM() return type
create or replace function get_teams_with_power()
returns table (
  team_id uuid,
  team_name text,
  total_power bigint
) as $$
begin
  return query
  select
    t.id as team_id,
    t.name as team_name,
    sum(p.power)::bigint as total_power
  from team t
  join team_pokemon tp on tp.team_id = t.id
  join pokemon p on p.id = tp.pokemon_id
  group by t.id, t.name
  order by total_power desc, t.name;
end;
$$ language plpgsql stable;