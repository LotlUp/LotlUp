-- LotlUp 0003: grading, XP, coins, streaks, daily quests and the shop. The browser never says what it earned.
begin;

create table app.days (
  learner_id uuid not null references app.learners on delete cascade,
  day date not null,
  xp int not null default 0,
  lessons int not null default 0,
  correct int not null default 0,
  reviewed int not null default 0,
  claimed text[] not null default '{}',
  primary key (learner_id, day)
);

create table app.items (
  code text primary key,
  slot text not null check (slot in ('hat', 'face', 'neck', 'background', 'freeze')),
  price int not null check (price > 0)
);
insert into app.items (code, slot, price) values
  ('party_hat', 'hat', 40), ('crown_flowers', 'hat', 70), ('wizard_hat', 'hat', 120), ('pirate_hat', 'hat', 150),
  ('round_glasses', 'face', 40), ('star_glasses', 'face', 90), ('snorkel', 'face', 130),
  ('bow_tie', 'neck', 30), ('scarf', 'neck', 60), ('medal', 'neck', 110),
  ('bubbles', 'background', 50), ('seaweed', 'background', 80), ('night_sky', 'background', 140),
  ('freeze', 'freeze', 50);

create table app.owned (
  learner_id uuid not null references app.learners on delete cascade,
  code text not null references app.items,
  primary key (learner_id, code)
);

create table app.quests (code text primary key, metric text not null, goal int not null, coins int not null);
insert into app.quests values ('lesson', 'lessons', 1, 10), ('correct', 'correct', 15, 15), ('review', 'reviewed', 5, 10);

alter table app.days enable row level security;
alter table app.items enable row level security;
alter table app.owned enable row level security;
alter table app.quests enable row level security;

-- Replaced in 0004, when leagues exist.
create function app.add_league_xp(p_learner uuid, p_xp int) returns void language sql set search_path = '' as $$ select $$;

create function public.submit_answer(p_learner uuid, p_lesson uuid, p_pos int, p_choice int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id); s app.lessons; q jsonb; w app.words;
  p app.progress; ok boolean; again boolean; gained int := 0; earned int := 0; nbox int; g int; nq jsonb; settled int;
  unit_up boolean := false; level_up boolean := false; freeze_used boolean := false; run int; total_words int; good int; reviewed int := 0;
begin
  select * into s from app.lessons where id = p_lesson and learner_id = l.id for update;
  if not found then raise exception 'lesson not found'; end if;
  if s.done or s.pos is distinct from p_pos then raise exception 'already answered'; end if;
  q := s.queue -> s.pos;
  if p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(q -> 'choices') then raise exception 'pick one of the answers'; end if;
  ok := p_choice = (q ->> 'a')::int;
  again := (q ->> 'again')::boolean;
  select * into strict w from app.words where id = q ->> 'w';
  s.queue := jsonb_set(s.queue, array[s.pos::text, 'ok'], to_jsonb(ok));
  if ok then s.correct := s.correct + 1; else s.wrong := s.wrong + 1; end if;

  if s.kind = 'placement' then
    g := greatest(0, least(12, (q ->> 'g')::int + case when ok then 1 else -1 end));
    if s.pos + 1 < s.total then
      nq := app.placement_question(g, s.queue);
      if nq is not null then s.queue := s.queue || nq; end if;
    end if;
  else
    select * into p from app.progress where learner_id = l.id and word_id = w.id;
    if not found then
      insert into app.progress (learner_id, word_id, due) values (l.id, w.id, today) returning * into p;
    elsif not again and p.box > 0 and p.seen > 0 and p.due <= today then
      reviewed := 1;
    end if;
    if ok then
      nbox := case when again then greatest(p.box, 1) else least(p.box + 1, 5) end;
      if p.xp_day is distinct from today then gained := case when again then 5 else 10 end; p.xp_day := today; end if;
      if not (q ->> 't') = any (p.types) then p.types := p.types || (q ->> 't'); end if;
    else
      nbox := 1;
      if not again then s.queue := s.queue || jsonb_set(q, '{again}', 'true'); end if;
    end if;
    update app.progress set box = nbox, due = today + (array[0, 1, 3, 7, 14, 30])[case when ok then nbox + 1 else 1 end],
      types = p.types, seen = p.seen + 1, xp_day = p.xp_day where learner_id = l.id and word_id = w.id;
  end if;

  s.pos := s.pos + 1;
  s.done := s.pos >= jsonb_array_length(s.queue);
  run := l.streak;

  if s.done and s.kind = 'placement' then
    -- Where the up-and-down steps settled (the last six questions), so one slip or one lucky guess doesn't decide it.
    select floor(avg((e ->> 'g')::int))::int into settled
      from jsonb_array_elements(s.queue) with ordinality q2(e, n) where n > jsonb_array_length(s.queue) - 6;
    g := least(12, l.grade + 1, greatest(0, settled));
    update app.learners set placed = true, level = g, unit = 1 where id = l.id;
  elsif s.done and s.xp + gained > 0 then
    -- Finish bonuses only for lessons that taught something today, so replaying can't farm coins.
    gained := gained + 10;
    earned := 5 + case when s.wrong = 0 then 5 else 0 end;
  end if;

  s.xp := s.xp + gained;
  update app.lessons set queue = s.queue, pos = s.pos, correct = s.correct, wrong = s.wrong, xp = s.xp, done = s.done where id = s.id;

  if s.kind <> 'placement' then
    if s.done and l.last_active is distinct from today then
      if l.last_active = today - 1 then run := l.streak + 1;
      elsif l.last_active = today - 2 and l.freezes > 0 then run := l.streak + 1; freeze_used := true;
      else run := 1;
      end if;
    end if;
    if s.done then
      select count(*), count(*) filter (where app.mastered(pr)) into total_words, good from app.words wd
        left join app.progress pr on pr.learner_id = l.id and pr.word_id = wd.id where wd.grade = l.level and wd.unit = l.unit;
      if total_words > 0 and good * 5 >= total_words * 4 then
        if exists (select 1 from app.words wd where wd.grade = l.level and wd.unit = l.unit + 1) then
          unit_up := true; l.unit := l.unit + 1;
        elsif l.level < 12 and exists (select 1 from app.words wd where wd.grade = l.level + 1) then
          level_up := true; l.level := l.level + 1; l.unit := 1;
        end if;
      end if;
    end if;
    update app.learners set xp = app.learners.xp + gained, coins = app.learners.coins + earned, streak = run,
      longest_streak = greatest(app.learners.longest_streak, run),
      last_active = case when s.done then today else app.learners.last_active end,
      freezes = app.learners.freezes - case when freeze_used then 1 else 0 end, unit = l.unit, level = l.level where id = l.id;
    insert into app.days as d (learner_id, day, xp, lessons, correct, reviewed)
      values (l.id, today, gained, case when s.done then 1 else 0 end, case when ok then 1 else 0 end, reviewed)
      on conflict (learner_id, day) do update set xp = d.xp + excluded.xp, lessons = d.lessons + excluded.lessons,
        correct = d.correct + excluded.correct, reviewed = d.reviewed + excluded.reviewed;
    if gained > 0 then perform app.add_league_xp(l.id, gained); end if;
  end if;

  return jsonb_build_object('correct', ok, 'answer', (q ->> 'a')::int,
    'word', case when s.kind <> 'placement' then jsonb_build_object('word', w.word, 'emoji', w.emoji, 'definition', w.definition, 'sentence', w.sentence) end,
    'lesson', app.lesson_view(s),
    'summary', case when s.done then jsonb_build_object('xp', s.xp, 'coins', earned, 'correct', s.correct, 'wrong', s.wrong,
      'streak', run, 'freeze_used', freeze_used, 'unit_up', unit_up, 'level_up', level_up, 'placed', s.kind = 'placement',
      'level', case when s.kind = 'placement' then g else l.level end) end);
end $$;

create function public.get_home(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id);
begin
  return jsonb_build_object('adj', l.adj, 'animal', l.animal, 'grade', l.grade, 'level', l.level, 'unit', l.unit, 'placed', l.placed,
    'xp', l.xp, 'coins', l.coins, 'freezes', l.freezes, 'longest_streak', l.longest_streak,
    'streak', case when l.last_active >= today - 1 or (l.last_active = today - 2 and l.freezes > 0) then l.streak else 0 end,
    'done_today', coalesce(l.last_active = today, false),
    'xp_today', coalesce((select d.xp from app.days d where d.learner_id = l.id and d.day = today), 0),
    'due', (select count(*) from app.progress p where p.learner_id = l.id and p.box > 0 and p.due <= today),
    'mastered', (select count(*) from app.progress p where p.learner_id = l.id and app.mastered(p)),
    'seen', (select count(*) from app.progress p where p.learner_id = l.id),
    'units', coalesce((select jsonb_agg(u order by u.unit) from (
      select w.unit, count(*) as words, count(*) filter (where app.mastered(p)) as mastered, count(p.word_id) as seen
      from app.words w left join app.progress p on p.word_id = w.id and p.learner_id = l.id
      where w.grade = l.level group by w.unit) u), '[]'::jsonb),
    'quests', (select jsonb_agg(jsonb_build_object('code', q.code, 'goal', q.goal, 'coins', q.coins,
        'have', least(q.goal, coalesce(case q.metric when 'lessons' then d.lessons when 'correct' then d.correct else d.reviewed end, 0)),
        'claimed', coalesce(q.code = any (d.claimed), false)) order by q.coins, q.code)
      from app.quests q left join app.days d on d.learner_id = l.id and d.day = today));
end $$;

-- The words of the current level a learner has met, for the word list screen.
create function public.get_words(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('word', w.word, 'emoji', w.emoji, 'definition', w.definition,
      'sentence', w.sentence, 'box', p.box, 'mastered', app.mastered(p)) order by w.grade, w.unit, w.word)
    from app.progress p join app.words w on w.id = p.word_id where p.learner_id = l.id), '[]'::jsonb);
end $$;

create function public.claim_quest(p_learner uuid, p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id); q app.quests; d app.days; have int;
begin
  select * into strict q from app.quests where code = p_code;
  select * into d from app.days where learner_id = l.id and day = today for update;
  have := case q.metric when 'lessons' then d.lessons when 'correct' then d.correct else d.reviewed end;
  if coalesce(have, 0) < q.goal or p_code = any (d.claimed) then raise exception 'nothing to collect'; end if;
  update app.days set claimed = claimed || p_code where learner_id = l.id and day = today;
  update app.learners set coins = coins + q.coins where id = l.id;
end $$;

create function public.get_shop(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  return jsonb_build_object('coins', l.coins, 'freezes', l.freezes, 'color', l.color, 'outfit', l.outfit,
    'items', (select jsonb_agg(jsonb_build_object('code', i.code, 'slot', i.slot, 'price', i.price,
      'owned', exists (select 1 from app.owned o where o.learner_id = l.id and o.code = i.code)) order by i.slot, i.price) from app.items i));
end $$;

create function public.buy_item(p_learner uuid, p_code text) returns void language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); i app.items;
begin
  select * into strict i from app.items where code = p_code;
  if l.coins < i.price then raise exception 'not enough coins'; end if;
  if i.slot = 'freeze' then
    if l.freezes >= 2 then raise exception 'you can hold two streak freezes'; end if;
    update app.learners set freezes = freezes + 1, coins = coins - i.price where id = l.id;
  else
    if exists (select 1 from app.owned where learner_id = l.id and code = i.code) then raise exception 'already yours'; end if;
    insert into app.owned values (l.id, i.code);
    update app.learners set coins = coins - i.price where id = l.id;
  end if;
end $$;

create function public.set_look(p_learner uuid, p_slot text, p_value text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner);
begin
  if p_slot = 'color' then
    if p_value is null or p_value not in ('pink', 'coral', 'sunny', 'leaf', 'lagoon', 'sky', 'grape') then raise exception 'unknown color'; end if;
    update app.learners set color = p_value where id = l.id;
    return;
  end if;
  if p_slot not in ('hat', 'face', 'neck', 'background') or p_slot is null then raise exception 'unknown slot'; end if;
  if p_value is null then
    update app.learners set outfit = outfit - p_slot where id = l.id;
  else
    if not exists (select 1 from app.owned o join app.items i on i.code = o.code where o.learner_id = l.id and i.code = p_value and i.slot = p_slot) then
      raise exception 'you don''t have that yet';
    end if;
    update app.learners set outfit = outfit || jsonb_build_object(p_slot, p_value) where id = l.id;
  end if;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, n.nspname from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' or (n.nspname = 'public' and p.proname in
      ('start_placement', 'start_lesson', 'get_lesson', 'submit_answer', 'get_home', 'get_words', 'claim_quest', 'get_shop', 'buy_item', 'set_look'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.nspname = 'public' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;

commit;
