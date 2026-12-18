-- LotlUp 0004: weekly leagues (preset nickname and avatar only, per grade band), classes, and data export.
begin;

create table app.league_members (
  week date not null,
  learner_id uuid not null references app.learners on delete cascade,
  band int not null,
  cohort int not null,
  xp int not null default 0,
  reached timestamptz not null default now(),
  primary key (week, learner_id)
);
create index league_by_cohort on app.league_members (week, band, cohort);

create table app.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references app.accounts on delete cascade,
  grade int not null check (grade between 0 and 12),
  name int not null check (name between 0 and 23), -- index into the preset animal list
  code text not null unique,
  created_at timestamptz not null default now()
);
create table app.class_members (
  class_id uuid not null references app.classes on delete cascade,
  learner_id uuid not null references app.learners on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, learner_id)
);
create table app.join_failures (account_id uuid not null references app.accounts on delete cascade, at timestamptz not null default now());
alter table app.league_members enable row level security;
alter table app.classes enable row level security;
alter table app.class_members enable row level security;
alter table app.join_failures enable row level security;

create function app.band(p_grade int) returns int language sql immutable set search_path = '' as $$
  select case when p_grade <= 1 then 0 when p_grade <= 3 then 1 when p_grade <= 5 then 2 when p_grade <= 8 then 3 else 4 end
$$;
create function app.week() returns date language sql stable set search_path = '' as $$
  select date_trunc('week', now() at time zone 'UTC')::date
$$;

create or replace function app.add_league_xp(p_learner uuid, p_xp int) returns void language plpgsql set search_path = '' as $$
declare l app.learners; wk date := app.week(); b int; c int;
begin
  select * into l from app.learners where id = p_learner;
  if not l.on_leaderboard then return; end if;
  update app.league_members set xp = xp + p_xp, reached = clock_timestamp() where week = wk and learner_id = p_learner;
  if found then return; end if;
  b := app.band(l.grade);
  perform pg_advisory_xact_lock(hashtext('league'), b);
  select m.cohort into c from app.league_members m where m.week = wk and m.band = b group by m.cohort having count(*) < 30 order by m.cohort limit 1;
  if c is null then select coalesce(max(m.cohort), 0) + 1 into c from app.league_members m where m.week = wk and m.band = b; end if;
  insert into app.league_members (week, learner_id, band, cohort, xp) values (wk, p_learner, b, c, p_xp);
end $$;

-- Hiding a profile removes it from this week's board at once.
create function app.hide_from_league() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from app.league_members where learner_id = new.id and week = app.week();
  return new;
end $$;
create trigger hide_from_league after update of on_leaderboard on app.learners
  for each row when (old.on_leaderboard and not new.on_leaderboard) execute function app.hide_from_league();

-- Last week's winner of a group: at least 3 players and 50 XP; ties go to whoever got there first.
create function app.winner(p_week date, p_band int, p_cohort int) returns uuid language sql stable set search_path = '' as $$
  select r.learner_id from (select m.learner_id, m.xp, m.reached, count(*) over () as players
    from app.league_members m where m.week = p_week and m.band = p_band and m.cohort = p_cohort and m.xp > 0) r
  where r.players >= 3 and r.xp >= 50 order by r.xp desc, r.reached, r.learner_id limit 1
$$;

create function public.get_league(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); wk date := app.week(); me app.league_members;
begin
  select * into me from app.league_members where week = wk and learner_id = l.id;
  return jsonb_build_object('band', coalesce(me.band, app.band(l.grade)), 'on_leaderboard', l.on_leaderboard, 'week_ends', wk + 7,
    'rows', coalesce((select jsonb_agg(jsonb_build_object('adj', x.adj, 'animal', x.animal, 'color', x.color, 'outfit', x.outfit,
        'xp', m.xp, 'me', x.id = l.id,
        'crown', exists (select 1 from app.league_members p where p.week = wk - 7 and p.learner_id = x.id and app.winner(p.week, p.band, p.cohort) = x.id))
        order by m.xp desc, m.reached, x.id)
      from app.league_members m join app.learners x on x.id = m.learner_id
      where m.week = wk and m.band = me.band and m.cohort = me.cohort and x.on_leaderboard), '[]'::jsonb));
end $$;

create function app.class_code() returns text language plpgsql volatile set search_path = '' as $$
declare chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; bytes bytea; fresh text;
begin
  loop
    bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    select string_agg(substr(chars, 1 + get_byte(bytes, i) % 32, 1), '') into fresh from generate_series(0, 5) i;
    exit when not exists (select 1 from app.classes c where c.code = fresh);
  end loop;
  return fresh;
end $$;

create function app.teacher() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := app.uid();
begin
  if not exists (select 1 from app.accounts where id = u and kind = 'teacher') then raise exception 'teachers only'; end if;
  return u;
end $$;

create function public.create_class(p_grade int, p_name int) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := app.teacher(); new_id uuid;
begin
  perform 1 from app.accounts where id = u for update;
  if (select count(*) from app.classes where teacher_id = u) >= 10 then raise exception 'you can have 10 classes'; end if;
  insert into app.classes (teacher_id, grade, name, code) values (u, p_grade, p_name, app.class_code()) returning id into new_id;
  return new_id;
end $$;

create function public.list_classes() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := app.teacher();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'grade', c.grade, 'name', c.name, 'code', c.code,
    'students', coalesce((select jsonb_agg(jsonb_build_object('learner', x.id, 'adj', x.adj, 'animal', x.animal, 'color', x.color,
        'level', x.level, 'unit', x.unit, 'last_active', x.last_active,
        'xp_week', coalesce((select sum(d.xp) from app.days d where d.learner_id = x.id and d.day >= app.week()), 0),
        'mastered', (select count(*) from app.progress p where p.learner_id = x.id and app.mastered(p))) order by cm.joined_at, x.id)
      from app.class_members cm join app.learners x on x.id = cm.learner_id where cm.class_id = c.id), '[]'::jsonb)) order by c.created_at, c.id)
    from app.classes c where c.teacher_id = u), '[]'::jsonb);
end $$;

create function public.manage_class(p_class uuid, p_action text, p_learner uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid := app.teacher();
begin
  perform 1 from app.classes where id = p_class and teacher_id = u for update;
  if not found then raise exception 'class not found'; end if;
  case p_action
    when 'new_code' then update app.classes set code = app.class_code() where id = p_class;
    when 'delete' then delete from app.classes where id = p_class;
    when 'remove' then delete from app.class_members where class_id = p_class and learner_id = p_learner;
    else raise exception 'unknown action';
  end case;
end $$;

-- A grown-up (or a 13+ learner) adds their own profile to a class. Wrong codes are counted and limited.
create function public.join_class(p_learner uuid, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); c app.classes;
begin
  delete from app.join_failures where account_id = l.account_id and at < now() - interval '15 minutes';
  if (select count(*) from app.join_failures where account_id = l.account_id) >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'Too many tries. Please wait 15 minutes.');
  end if;
  select * into c from app.classes where code = upper(btrim(p_code)) for update;
  if not found or (select count(*) from app.class_members m where m.class_id = c.id and m.learner_id <> l.id) >= 40 then
    insert into app.join_failures (account_id) values (l.account_id);
    return jsonb_build_object('ok', false, 'reason', 'That code didn’t work. Check it with the teacher.');
  end if;
  insert into app.class_members (class_id, learner_id) values (c.id, l.id) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create function public.learner_classes(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'grade', c.grade, 'name', c.name) order by m.joined_at)
    from app.class_members m join app.classes c on c.id = m.class_id where m.learner_id = l.id), '[]'::jsonb);
end $$;

create function public.leave_class(p_learner uuid, p_class uuid) returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  delete from app.class_members where class_id = p_class and learner_id = l.id;
end $$;

-- Everything stored about the account, for the grown-up to download.
create function public.export_my_data() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := app.uid();
begin
  return jsonb_build_object(
    'account', (select to_jsonb(a) from app.accounts a where a.id = u),
    'profiles', coalesce((select jsonb_agg((to_jsonb(l) - 'pin_hash' - 'pin_salt') || jsonb_build_object(
        'words', coalesce((select jsonb_agg(to_jsonb(p) - 'learner_id') from app.progress p where p.learner_id = l.id), '[]'::jsonb),
        'days', coalesce((select jsonb_agg(to_jsonb(d) - 'learner_id') from app.days d where d.learner_id = l.id), '[]'::jsonb),
        'items', coalesce((select jsonb_agg(o.code) from app.owned o where o.learner_id = l.id), '[]'::jsonb),
        'classes', coalesce((select jsonb_agg(m.class_id) from app.class_members m where m.learner_id = l.id), '[]'::jsonb)))
      from app.learners l where l.account_id = u), '[]'::jsonb),
    'classes_taught', coalesce((select jsonb_agg(to_jsonb(c) - 'teacher_id') from app.classes c where c.teacher_id = u), '[]'::jsonb));
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' or (n.nspname = 'public' and p.proname in
      ('get_league', 'create_class', 'list_classes', 'manage_class', 'join_class', 'learner_classes', 'leave_class', 'export_my_data'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
