-- LotlUp 0001: accounts and learner profiles.
-- Tables live in the "app" schema, which the Data API does not expose; the browser reaches them only through the
-- SECURITY DEFINER functions in "public". RLS is on everywhere as a second lock.
begin;

create schema if not exists app;
revoke all on schema app from public, anon, authenticated;

create table app.accounts (
  id uuid primary key references auth.users on delete cascade,
  kind text not null check (kind in ('self', 'parent', 'teacher')),
  -- Birth month and year only, and only for 13+ self sign-up. Never a full date.
  birth_year int,
  birth_month int check (birth_month between 1 and 12),
  timezone text not null default 'UTC',
  created_at timestamptz not null default now()
);

create table app.learners (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references app.accounts on delete cascade,
  -- Nicknames are indexes into two preset word lists (src/lib/names.ts). There is no free text.
  adj int not null check (adj between 0 and 23),
  animal int not null check (animal between 0 and 23),
  grade int not null check (grade between 0 and 12),   -- the learner's school grade (0 = kindergarten)
  level int not null check (level between 0 and 12),   -- the grade of the words being practised
  unit int not null default 1,
  placed boolean not null default false,
  pin_salt uuid not null default gen_random_uuid(),
  pin_hash bytea,
  pin_failures int not null default 0,
  pin_locked_until timestamptz,
  xp int not null default 0,
  coins int not null default 0,
  streak int not null default 0,
  longest_streak int not null default 0,
  freezes int not null default 0,
  last_active date,
  color text not null default 'pink',
  outfit jsonb not null default '{}',
  on_leaderboard boolean not null default false,
  created_at timestamptz not null default now()
);
create index learners_by_account on app.learners (account_id);
alter table app.accounts enable row level security;
alter table app.learners enable row level security;

-- The signed-in, verified, non-anonymous caller, or an error.
create function app.uid() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if u is null or not exists (select 1 from auth.users a where a.id = u and not a.is_anonymous and a.email_confirmed_at is not null and a.deleted_at is null) then
    raise exception 'not signed in';
  end if;
  return u;
end $$;

-- The caller's own learner, locked for the rest of the transaction.
create function app.learner(p_learner uuid) returns app.learners language plpgsql security definer set search_path = '' as $$
declare l app.learners;
begin
  select * into l from app.learners where id = p_learner and account_id = app.uid() for update;
  if not found then raise exception 'profile not found'; end if;
  return l;
end $$;

create function app.today(p_account uuid) returns date language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select timezone from app.accounts where id = p_account), 'UTC'))::date
$$;

create function app.pin_digest(p_salt uuid, p_pin int[]) returns bytea language sql immutable set search_path = '' as $$
  select sha256(convert_to(p_salt::text || ':' || array_to_string(p_pin, ','), 'UTF8'))
$$;

create function app.valid_pin(p_pin int[]) returns boolean language sql immutable set search_path = '' as $$
  select p_pin is not null and cardinality(p_pin) = 3 and array_position(p_pin, null) is null
    and 0 <= all (p_pin) and 11 >= all (p_pin)
$$;

create function public.get_account() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := app.uid(); a app.accounts;
begin
  select * into a from app.accounts where id = u;
  if not found then return null; end if;
  return jsonb_build_object('kind', a.kind, 'learners', coalesce((
    select jsonb_agg(jsonb_build_object('id', l.id, 'adj', l.adj, 'animal', l.animal, 'grade', l.grade, 'level', l.level,
      'color', l.color, 'outfit', l.outfit, 'has_pin', l.pin_hash is not null, 'placed', l.placed, 'xp', l.xp,
      'streak', l.streak, 'on_leaderboard', l.on_leaderboard) order by l.created_at, l.id)
    from app.learners l where l.account_id = u), '[]'::jsonb));
end $$;

create function public.setup_account(p_kind text, p_birth_year int default null, p_birth_month int default null, p_timezone text default 'UTC')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := app.uid(); tz text := 'UTC'; age_months int;
begin
  if exists (select 1 from app.accounts where id = u) then return public.get_account(); end if;
  if p_kind is null or p_kind not in ('self', 'parent', 'teacher') then raise exception 'unknown account type'; end if;
  if exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then tz := p_timezone; end if;
  if p_kind = 'self' then
    if p_birth_year is null or p_birth_month is null or p_birth_month not between 1 and 12 or p_birth_year < 1900 then
      raise exception 'birth month and year are required';
    end if;
    age_months := (extract(year from now())::int - p_birth_year) * 12 + (extract(month from now())::int - p_birth_month);
    -- In the birth month itself we can't know the day, so 13 starts the month after.
    if age_months <= 13 * 12 then raise exception 'ask a grown-up to set up LotlUp'; end if;
  end if;
  insert into app.accounts (id, kind, birth_year, birth_month, timezone)
  values (u, p_kind, case when p_kind = 'self' then p_birth_year end, case when p_kind = 'self' then p_birth_month end, tz);
  return public.get_account();
end $$;

-- The one function that creates learner profiles (Phase 2 adds the parental-consent step here).
create function public.create_learner_profile(p_adj int, p_animal int, p_grade int, p_pin int[] default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := app.uid(); a app.accounts; n int; new_id uuid; salt uuid := gen_random_uuid();
begin
  select * into a from app.accounts where id = u for update; -- serialises concurrent creates
  if not found then raise exception 'finish setting up your account first'; end if;
  if a.kind = 'teacher' then raise exception 'teacher accounts have no learner profiles'; end if;
  select count(*) into n from app.learners where account_id = u;
  if n >= (case when a.kind = 'self' then 1 else 6 end) then raise exception 'no more profiles can be added'; end if;
  if a.kind = 'parent' and not app.valid_pin(p_pin) then raise exception 'pick three pictures'; end if;
  insert into app.learners (account_id, adj, animal, grade, level, placed, pin_salt, pin_hash, on_leaderboard)
  values (u, p_adj, p_animal, p_grade, p_grade, p_grade < 2, salt,
    case when a.kind = 'parent' then app.pin_digest(salt, p_pin) end,
    a.kind = 'self') -- child profiles stay off leaderboards until the grown-up turns them on
  returning id into new_id;
  return new_id;
end $$;

-- A wrong PIN returns false (not an error) so the failure count is kept.
create function public.check_pin(p_learner uuid, p_pin int[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  if l.pin_locked_until > now() then
    return jsonb_build_object('ok', false, 'wait_seconds', ceil(extract(epoch from l.pin_locked_until - now())));
  end if;
  if l.pin_hash is null or (app.valid_pin(p_pin) and l.pin_hash = app.pin_digest(l.pin_salt, p_pin)) then
    update app.learners set pin_failures = 0, pin_locked_until = null where id = l.id;
    return jsonb_build_object('ok', true);
  end if;
  update app.learners set pin_failures = case when l.pin_failures >= 4 then 0 else l.pin_failures + 1 end,
    pin_locked_until = case when l.pin_failures >= 4 then now() + interval '5 minutes' end where id = l.id;
  return jsonb_build_object('ok', false, 'wait_seconds', case when l.pin_failures >= 4 then 300 else 0 end);
end $$;

create function public.update_learner(p_learner uuid, p_grade int default null, p_pin int[] default null, p_on_leaderboard boolean default null)
returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  if p_grade is not null and p_grade <> l.grade then
    update app.learners set grade = p_grade, level = p_grade, unit = 1, placed = p_grade < 2 where id = l.id;
  end if;
  if p_pin is not null then
    if not app.valid_pin(p_pin) then raise exception 'pick three pictures'; end if;
    update app.learners set pin_hash = app.pin_digest(pin_salt, p_pin), pin_failures = 0, pin_locked_until = null where id = l.id;
  end if;
  if p_on_leaderboard is not null then update app.learners set on_leaderboard = p_on_leaderboard where id = l.id; end if;
end $$;

create function public.delete_learner(p_learner uuid) returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  delete from app.learners where id = l.id;
end $$;

-- Deletes the sign-in and, by cascade, everything stored about the account.
create function public.delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users where id = app.uid();
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('app') or (n.nspname = 'public' and p.proname in
      ('get_account', 'setup_account', 'create_learner_profile', 'check_pin', 'update_learner', 'delete_learner', 'delete_account'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
