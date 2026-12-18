-- LotlUp 0002: word content, spaced repetition, lessons and placement. Answer keys never leave the database.
begin;

create table app.words (
  id text primary key,
  grade int not null check (grade between 0 and 12),
  unit int not null check (unit >= 1),
  word text not null,
  emoji text,
  definition text not null,
  sentence text not null,
  synonym text,
  antonym text,
  sounds_like text[],
  part text,
  part_meaning text,
  feel text check (feel in ('good', 'bad', 'neutral'))
);
create index words_by_unit on app.words (grade, unit);

create table app.progress (
  learner_id uuid not null references app.learners on delete cascade,
  word_id text not null references app.words on delete cascade,
  box int not null default 0 check (box between 0 and 5),
  due date not null,
  types text[] not null default '{}', -- question types answered correctly at least once
  seen int not null default 0,
  xp_day date,                        -- XP for a word is paid once a day
  primary key (learner_id, word_id)
);

create table app.lessons (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references app.learners on delete cascade,
  kind text not null check (kind in ('lesson', 'review', 'placement')),
  queue jsonb not null,               -- [{w, t, prompt, say, choices, a, again}]
  pos int not null default 0,
  total int not null,
  correct int not null default 0,
  wrong int not null default 0,
  xp int not null default 0,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index lessons_by_learner on app.lessons (learner_id, created_at desc);
alter table app.words enable row level security;
alter table app.progress enable row level security;
alter table app.lessons enable row level security;

create function app.mastered(p app.progress) returns boolean language sql immutable set search_path = '' as $$
  select p.box >= 4 and cardinality(p.types) >= 2
$$;

-- Question types a word supports, by grade band.
create function app.types_for(w app.words) returns text[] language sql stable set search_path = '' as $$
  select array_agg(t.name) from (values
    ('listen_picture', 0, 3, w.emoji is not null),
    ('picture_word',   0, 3, w.emoji is not null),
    ('listen_word',    0, 3, cardinality(w.sounds_like) > 0),
    ('read_picture',   2, 3, w.emoji is not null),
    ('meaning',        2, 3, true),
    ('definition',     0, 1, w.emoji is null),
    ('definition',     4, 12, true),
    ('synonym',        4, 12, w.synonym is not null),
    ('blank',          2, 12, true),
    ('antonym',        6, 12, w.antonym is not null),
    ('context',        6, 12, true),
    ('word_part',      6, 12, w.part is not null and w.part_meaning is not null),
    ('feel',           9, 12, w.feel is not null)
  ) t(name, lo, hi, ok) where t.ok and w.grade between t.lo and t.hi
$$;

create function app.question(p_word text, p_type text) returns jsonb language plpgsql volatile set search_path = '' as $$
declare w app.words; answer text; others text[] := '{}'; choices text[]; prompt text; say text; blanked text;
begin
  select * into strict w from app.words where id = p_word;
  blanked := regexp_replace(w.sentence, '\m' || w.word || '\M', '_____', 'gi');
  case p_type
    when 'listen_picture' then
      answer := w.emoji; prompt := 'Which picture did you hear?'; say := w.word;
      select array_agg(x.v) into others from (select emoji v from app.words where grade = w.grade and id <> w.id and emoji <> w.emoji group by emoji order by random() limit 3) x;
    when 'picture_word' then
      answer := w.word; prompt := w.emoji; say := 'Which word matches the picture?';
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id and emoji is distinct from w.emoji order by random() limit 3) x;
    when 'listen_word' then
      answer := w.word; prompt := 'Which word did you hear?'; say := w.word; others := w.sounds_like[1:3];
    when 'read_picture' then
      answer := w.emoji; prompt := w.word; say := w.word;
      select array_agg(x.v) into others from (select emoji v from app.words where grade = w.grade and id <> w.id and emoji <> w.emoji group by emoji order by random() limit 3) x;
    when 'meaning', 'context' then
      answer := w.definition;
      prompt := case p_type when 'meaning' then 'What does “' || w.word || '” mean?' else w.sentence || E'\nWhat does “' || w.word || '” mean here?' end;
      say := prompt;
      select array_agg(x.v) into others from (select definition v from app.words where grade = w.grade and id <> w.id order by random() limit 3) x;
    when 'definition' then
      answer := w.word; prompt := 'Which word means: ' || w.definition; say := prompt;
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id order by random() limit 3) x;
    when 'blank' then
      answer := w.word; prompt := blanked; say := replace(blanked, '_____', 'blank');
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id order by random() limit 3) x;
    when 'synonym' then
      answer := w.synonym; prompt := 'Which means about the same as “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select synonym v from app.words where grade = w.grade and id <> w.id and synonym is not null and synonym not in (w.synonym, w.word) group by synonym order by random() limit 3) x;
    when 'antonym' then
      answer := w.antonym; prompt := 'Which means the opposite of “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select antonym v from app.words where grade = w.grade and id <> w.id and antonym is not null and antonym not in (w.antonym, w.word) group by antonym order by random() limit 3) x;
    when 'word_part' then
      answer := w.part_meaning; prompt := 'In “' || w.word || '”, what does “' || w.part || '” mean?'; say := prompt;
      select array_agg(x.v) into others from (select part_meaning v from app.words where id <> w.id and part_meaning is not null and part_meaning <> w.part_meaning group by part_meaning order by random() limit 3) x;
    when 'feel' then
      answer := case w.feel when 'good' then 'Positive' when 'bad' then 'Negative' else 'Neutral' end;
      prompt := 'How does the word “' || w.word || '” usually feel?'; say := prompt;
      choices := array['Positive', 'Negative', 'Neutral'];
  end case;
  if choices is null then
    select array_agg(c order by random()) into choices from unnest(array_append(coalesce(others, '{}'), answer)) c;
  end if;
  return jsonb_build_object('w', w.id, 't', p_type, 'prompt', prompt, 'say', say, 'choices', to_jsonb(choices),
    'a', array_position(choices, answer) - 1, 'again', false);
end $$;

-- What the browser may see of a lesson: the current question without its answer.
create function app.lesson_view(s app.lessons) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'kind', s.kind, 'pos', s.pos, 'total', s.total, 'length', jsonb_array_length(s.queue),
    'correct', s.correct, 'done', s.done,
    'question', case when not s.done then (s.queue -> s.pos) - 'a' - 'w' - 'again' end)
$$;

-- The next grade's placement question: a word from that grade not already asked.
create function app.placement_question(p_grade int, p_used jsonb) returns jsonb language plpgsql volatile set search_path = '' as $$
declare w app.words; types text[];
begin
  select * into w from app.words
  where grade = (select g.grade from app.words g group by g.grade order by abs(g.grade - p_grade), g.grade limit 1)
    and not exists (select 1 from jsonb_array_elements(p_used) q where q ->> 'w' = id)
  order by random() limit 1;
  if not found then return null; end if;
  types := app.types_for(w);
  return app.question(w.id, types[1 + floor(random() * cardinality(types))::int]) || jsonb_build_object('g', p_grade);
end $$;

create function public.start_placement(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); q jsonb; s app.lessons;
begin
  if l.placed then raise exception 'already placed'; end if;
  select * into s from app.lessons where learner_id = l.id and kind = 'placement' and not done order by created_at desc limit 1;
  if found then return app.lesson_view(s); end if;
  q := app.placement_question(greatest(l.grade - 1, 0), '[]');
  if q is null then raise exception 'no words yet'; end if;
  insert into app.lessons (learner_id, kind, queue, total) values (l.id, 'placement', jsonb_build_array(q), 10) returning * into s;
  return app.lesson_view(s);
end $$;

-- A lesson: due words from earlier, a few new ones, then the weakest unmastered words of the current unit.
create function public.start_lesson(p_learner uuid, p_review boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id); ids text[]; fresh text[];
  q jsonb := '[]'; w app.words; types text[]; known text[]; pick text; wid text; s app.lessons;
begin
  if not l.placed then raise exception 'take the starting check first'; end if;
  select array_agg(x.word_id) into ids from (select p.word_id from app.progress p
    where p.learner_id = l.id and p.box > 0 and p.due <= today order by p.due, p.box limit (case when p_review then 10 else 4 end)) x;
  ids := coalesce(ids, '{}');
  if p_review then
    if cardinality(ids) = 0 then raise exception 'nothing to review yet'; end if;
  else
    select array_agg(x.id) into fresh from (select wd.id from app.words wd where wd.grade = l.level and wd.unit = l.unit
      and not exists (select 1 from app.progress p where p.learner_id = l.id and p.word_id = wd.id) order by wd.id limit 4) x;
    fresh := coalesce(fresh, '{}');
    ids := ids || fresh;
    ids := ids || coalesce((select array_agg(x.word_id) from (select p.word_id from app.progress p join app.words wd on wd.id = p.word_id
      where p.learner_id = l.id and wd.grade = l.level and wd.unit = l.unit and not app.mastered(p) and p.word_id <> all (ids)
      order by p.box, p.seen, random() limit greatest(10 - cardinality(ids), 0)) x), '{}');
    if cardinality(ids) < 6 then -- the unit is nearly mastered: round the lesson out with anything seen before
      ids := ids || coalesce((select array_agg(x.word_id) from (select p.word_id from app.progress p
        where p.learner_id = l.id and p.word_id <> all (ids) order by p.box, random() limit 6 - cardinality(ids)) x), '{}');
    end if;
    ids := ids || fresh; -- new words are asked twice, in different ways
  end if;
  if cardinality(ids) = 0 then raise exception 'no words yet'; end if;
  foreach wid in array ids[1:12] loop
    select * into w from app.words wd where wd.id = wid;
    types := app.types_for(w);
    select coalesce(p.types, '{}') into known from app.progress p where p.learner_id = l.id and p.word_id = w.id;
    -- Prefer a type this learner has not yet got right, and not one already queued for this word.
    select t into pick from unnest(types) t
      order by exists (select 1 from jsonb_array_elements(q) e where e ->> 'w' = w.id and e ->> 't' = t), t = any (coalesce(known, '{}')), random() limit 1;
    q := q || app.question(w.id, pick);
  end loop;
  insert into app.lessons (learner_id, kind, queue, total) values (l.id, case when p_review then 'review' else 'lesson' end, q, jsonb_array_length(q))
  returning * into s;
  return app.lesson_view(s);
end $$;

create function public.get_lesson(p_learner uuid, p_lesson uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); s app.lessons;
begin
  select * into s from app.lessons where id = p_lesson and learner_id = l.id;
  if not found then raise exception 'lesson not found'; end if;
  return app.lesson_view(s);
end $$;

commit;
