-- Events a learner can join, and new things to dress up in.
-- Events are chosen from the calendar, so there is always something running and nobody has to publish them:
-- one weekly event, one weekend event, one monthly team event and the season's special when its dates come round.
begin;

create table app.events (
  code text primary key,
  cadence text not null check (cadence in ('week', 'weekend', 'month', 'season')),
  slot int not null default 0,          -- turn order among the weekly (or weekend) events
  month int, day int, days int,         -- when a season's special runs
  emoji text not null, title text not null, blurb text not null,
  metric text not null check (metric in ('days', 'lessons', 'correct', 'reviewed', 'xp')),
  goal int not null check (goal > 0),
  coins int not null check (coins > 0),
  team_goal int,                        -- shown as a shared total; the prize only needs the learner's own goal
  check ((cadence = 'season') = (month is not null and day is not null and days is not null))
);

insert into app.events (code, cadence, slot, emoji, title, blurb, metric, goal, coins) values
  ('five_day_splash', 'week', 0, '🌊', 'Five-Day Splash', 'Practise on four different days.', 'days', 4, 40),
  ('word_hunt', 'week', 1, '🔍', 'Word Hunt', 'Track down right answers all week.', 'correct', 60, 40),
  ('star_week', 'week', 2, '⭐', 'Star Week', 'Collect stars by learning.', 'xp', 300, 40),
  ('memory_week', 'week', 3, '🧠', 'Memory Week', 'Bring old words back.', 'reviewed', 25, 40),
  ('explorer', 'week', 4, '🧭', 'Lesson Explorer', 'Finish six lessons.', 'lessons', 6, 40),
  ('bright_sparks', 'week', 5, '⚡', 'Bright Sparks', 'A bigger star challenge.', 'xp', 400, 50),
  ('weekend_sprint', 'weekend', 0, '🏄', 'Weekend Sprint', 'Three lessons before Monday.', 'lessons', 3, 20),
  ('weekend_dive', 'weekend', 1, '🐬', 'Weekend Word Dive', 'Dive for thirty right answers.', 'correct', 30, 20);
insert into app.events (code, cadence, emoji, title, blurb, metric, goal, coins, team_goal) values
  ('team_reef', 'month', '🐠', 'Team Reef', 'Everyone who joins fills the reef together.', 'correct', 50, 60, 5000);
insert into app.events (code, cadence, month, day, days, emoji, title, blurb, metric, goal, coins) values
  ('fresh_start', 'season', 1, 1, 14, '🎉', 'Fresh Start', 'Begin the year with new words.', 'xp', 200, 50),
  ('kind_words', 'season', 2, 7, 10, '💗', 'Kind Words', 'Learn on four days.', 'days', 4, 50),
  ('spring_bloom', 'season', 3, 20, 14, '🌸', 'Spring Bloom', 'Watch your words grow.', 'lessons', 8, 50),
  ('earth_explorers', 'season', 4, 15, 16, '🌍', 'Earth Explorers', 'Explore eighty words the right way.', 'correct', 80, 50),
  ('summer_reef', 'season', 6, 15, 30, '🌞', 'Summer Reef', 'Keep learning through the summer.', 'days', 10, 80),
  ('back_to_school', 'season', 8, 20, 21, '🎒', 'Back to School', 'Get ready with ten lessons.', 'lessons', 10, 60),
  ('pumpkin_patch', 'season', 10, 1, 31, '🎃', 'Pumpkin Patch', 'Grow a patch of stars.', 'xp', 600, 70),
  ('thankful_words', 'season', 11, 10, 20, '🍂', 'Thankful Words', 'Practise on six days.', 'days', 6, 50),
  ('winter_lights', 'season', 12, 10, 31, '⛄', 'Winter Lights', 'Light up six days of learning.', 'days', 6, 70);

create table app.event_joins (
  learner_id uuid not null references app.learners on delete cascade,
  code text not null references app.events,
  starts date not null,
  ends date not null,
  claimed_at timestamptz,
  primary key (learner_id, code, starts)
);
create index event_joins_event on app.event_joins (code, starts);

alter table app.events enable row level security;
alter table app.event_joins enable row level security;

create function app.events_on(p_day date) returns table (code text, starts date, ends date)
language sql stable set search_path = '' as $$
  select x.code, w.monday + case when x.cadence = 'weekend' then 5 else 0 end, w.monday + 6
  from (select date_trunc('week', p_day)::date as monday) w,
    (select e.code, e.cadence, row_number() over (partition by e.cadence order by e.slot) - 1 as turn,
       count(*) over (partition by e.cadence) as turns from app.events e where e.cadence in ('week', 'weekend')) x
  where x.turn = ((w.monday - date '2026-01-05') / 7) % x.turns and (x.cadence = 'week' or extract(isodow from p_day) >= 6)
  union all
  select e.code, date_trunc('month', p_day)::date, (date_trunc('month', p_day) + interval '1 month - 1 day')::date
  from app.events e where e.cadence = 'month'
  union all
  -- k = 1 catches a season that began last year and runs into January
  select e.code, s.starts, s.starts + e.days - 1 from app.events e
    cross join lateral (select make_date(extract(year from p_day)::int - k, e.month, e.day) as starts from generate_series(0, 1) k) s
  where e.cadence = 'season' and p_day between s.starts and s.starts + e.days - 1
$$;

create function app.event_have(p_learner uuid, p_metric text, p_from date, p_to date) returns int
language sql stable set search_path = '' as $$
  select coalesce(case p_metric
    when 'days' then count(*) filter (where d.lessons > 0) when 'lessons' then sum(d.lessons)
    when 'correct' then sum(d.correct) when 'reviewed' then sum(d.reviewed) else sum(d.xp) end, 0)::int
  from app.days d where d.learner_id = p_learner and d.day between p_from and p_to
$$;

-- A single total for everyone who joined; no names leave the database.
create function app.event_team(p_code text, p_starts date) returns int language sql stable set search_path = '' as $$
  select coalesce(sum(app.event_have(j.learner_id, e.metric, j.starts, j.ends)), 0)::int
  from app.event_joins j join app.events e on e.code = j.code where j.code = p_code and j.starts = p_starts
$$;

create function public.get_events(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id);
begin
  return jsonb_build_object(
    'today', today,
    'events', coalesce((select jsonb_agg(jsonb_build_object(
        'code', e.code, 'cadence', e.cadence, 'starts', x.starts, 'ends', x.ends, 'emoji', e.emoji, 'title', e.title,
        'blurb', e.blurb, 'metric', e.metric, 'goal', e.goal, 'coins', e.coins,
        'joined', j.learner_id is not null, 'claimed', j.claimed_at is not null,
        'have', app.event_have(l.id, e.metric, x.starts, x.ends),
        'team_goal', e.team_goal, 'team', case when e.team_goal is not null then app.event_team(e.code, x.starts) end
      ) order by x.ends, e.code)
      from (
        select o.code, o.starts, o.ends from app.events_on(today) o
        union
        -- a finished event stays for three days so an earned prize can still be collected
        select k.code, k.starts, k.ends from app.event_joins k join app.events v on v.code = k.code
        where k.learner_id = l.id and k.claimed_at is null and k.ends < today and k.ends >= today - 3
          and app.event_have(l.id, v.metric, k.starts, k.ends) >= v.goal
      ) x
      join app.events e on e.code = x.code
      left join app.event_joins j on j.learner_id = l.id and j.code = x.code and j.starts = x.starts), '[]'::jsonb),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('code', e.code, 'emoji', e.emoji, 'title', e.title, 'starts', j.starts)
        order by j.starts desc, e.code)
      from app.event_joins j join app.events e on e.code = j.code where j.learner_id = l.id and j.claimed_at is not null), '[]'::jsonb));
end $$;

create function public.join_event(p_learner uuid, p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); o record;
begin
  select * into o from app.events_on(app.today(l.account_id)) x where x.code = p_code;
  if not found then raise exception 'that event isn’t running'; end if;
  insert into app.event_joins (learner_id, code, starts, ends) values (l.id, p_code, o.starts, o.ends) on conflict do nothing;
end $$;

create function public.claim_event(p_learner uuid, p_code text, p_starts date) returns void
language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); j app.event_joins; e app.events;
begin
  select * into j from app.event_joins k where k.learner_id = l.id and k.code = p_code and k.starts = p_starts;
  if not found or j.claimed_at is not null or app.today(l.account_id) > j.ends + 3 then raise exception 'nothing to collect'; end if;
  select * into strict e from app.events v where v.code = p_code;
  if app.event_have(l.id, e.metric, j.starts, j.ends) < e.goal then raise exception 'nothing to collect'; end if;
  update app.event_joins set claimed_at = now() where learner_id = l.id and code = p_code and starts = p_starts;
  update app.learners set coins = coins + e.coins where id = l.id;
end $$;

insert into app.items (code, slot, price) values
  ('beanie', 'hat', 90), ('headphones', 'hat', 180), ('heart_glasses', 'face', 110), ('necklace', 'neck', 75),
  ('sunset', 'background', 120), ('rainbow', 'background', 200);

-- The download of "everything we store" now includes event sign-ups.
create or replace function public.export_my_data() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := app.uid();
begin
  return jsonb_build_object(
    'account', (select to_jsonb(a) from app.accounts a where a.id = u),
    'profiles', coalesce((select jsonb_agg((to_jsonb(l) - 'pin_hash' - 'pin_salt') || jsonb_build_object(
        'words', coalesce((select jsonb_agg(to_jsonb(p) - 'learner_id') from app.progress p where p.learner_id = l.id), '[]'::jsonb),
        'days', coalesce((select jsonb_agg(to_jsonb(d) - 'learner_id') from app.days d where d.learner_id = l.id), '[]'::jsonb),
        'items', coalesce((select jsonb_agg(o.code) from app.owned o where o.learner_id = l.id), '[]'::jsonb),
        'classes', coalesce((select jsonb_agg(m.class_id) from app.class_members m where m.learner_id = l.id), '[]'::jsonb),
        'events', coalesce((select jsonb_agg(to_jsonb(j) - 'learner_id') from app.event_joins j where j.learner_id = l.id), '[]'::jsonb)))
      from app.learners l where l.account_id = u), '[]'::jsonb),
    'classes_taught', coalesce((select jsonb_agg(to_jsonb(c) - 'teacher_id') from app.classes c where c.teacher_id = u), '[]'::jsonb));
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'app' and p.proname in ('events_on', 'event_have', 'event_team'))
      or (n.nspname = 'public' and p.proname in ('get_events', 'join_event', 'claim_event'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
