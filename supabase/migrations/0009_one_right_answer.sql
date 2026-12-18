-- LotlUp 0009: one right answer only. Words that share a synonym or an opposite mean nearly the same thing, so they (and
-- their synonyms and opposites) are no longer offered as each other's wrong answers. Same name and arguments as 0002.
begin;

create function app.alike(a app.words, b app.words) returns boolean language sql immutable set search_path = '' as $$
  select a.id <> b.id and (coalesce(a.synonym = b.synonym, false) or coalesce(a.antonym = b.antonym, false)
    or coalesce(a.synonym = b.word, false) or coalesce(b.synonym = a.word, false))
$$;

create or replace function app.question(p_word text, p_type text) returns jsonb language plpgsql volatile set search_path = '' as $$
declare w app.words; answer text; others text[] := '{}'; close text[]; choices text[]; prompt text; say text; blanked text;
begin
  select * into strict w from app.words where id = p_word;
  -- Every word, synonym and opposite belonging to words that mean nearly the same as this one: none may be a wrong answer.
  select coalesce(array_agg(v), '{}') into close from app.words x, unnest(array[x.word, x.synonym]) v where app.alike(x, w) and v is not null;
  blanked := regexp_replace(w.sentence, '\m' || w.word || '\M', '_____', 'gi');
  case p_type
    when 'listen_picture' then
      answer := w.emoji; prompt := 'Which picture did you hear?'; say := w.word;
      select array_agg(x.v) into others from (select emoji v from app.words where grade = w.grade and id <> w.id and emoji <> w.emoji group by emoji order by random() limit 3) x;
    when 'picture_word' then
      answer := w.word; prompt := w.emoji; say := 'Which word matches the picture?';
      select array_agg(x.v) into others from (select word v from app.words x where grade = w.grade and id <> w.id and emoji is distinct from w.emoji and not app.alike(x, w) order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'listen_word' then
      answer := w.word; prompt := 'Which word did you hear?'; say := w.word; others := w.sounds_like[1:3];
    when 'read_picture' then
      answer := w.emoji; prompt := w.word; say := w.word;
      select array_agg(x.v) into others from (select emoji v from app.words where grade = w.grade and id <> w.id and emoji <> w.emoji group by emoji order by random() limit 3) x;
    when 'meaning', 'context' then
      answer := w.definition;
      prompt := case p_type when 'meaning' then 'What does “' || w.word || '” mean?' else w.sentence || E'\nWhat does “' || w.word || '” mean here?' end;
      say := prompt;
      select array_agg(x.v) into others from (select definition v from app.words x where grade = w.grade and id <> w.id and not app.alike(x, w) order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'definition' then
      answer := w.word; prompt := 'Which word means: ' || w.definition; say := prompt;
      select array_agg(x.v) into others from (select word v from app.words x where grade = w.grade and id <> w.id and not app.alike(x, w) order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'blank' then
      answer := w.word; prompt := blanked; say := replace(blanked, '_____', 'blank');
      select array_agg(x.v) into others from (select word v from app.words x where grade = w.grade and id <> w.id and not app.alike(x, w) order by random() limit 3) x;
    when 'synonym' then
      answer := w.synonym; prompt := 'Which means about the same as “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select synonym v from app.words where grade = w.grade and id <> w.id and synonym is not null and synonym not in (w.synonym, w.word) and synonym <> all (close) group by synonym order by bool_or(word_kind is not distinct from w.word_kind) desc, random() limit 3) x;
    when 'antonym' then
      answer := w.antonym; prompt := 'Which means the opposite of “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select antonym v from app.words where grade = w.grade and id <> w.id and antonym is not null and antonym not in (w.antonym, w.word)
        and antonym not in (select y.antonym from app.words y where app.alike(y, w) and y.antonym is not null) group by antonym order by bool_or(word_kind is not distinct from w.word_kind) desc, random() limit 3) x;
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

commit;
