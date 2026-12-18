-- LotlUp 0007: wrong answers are the same kind of word (noun, verb, describing word) as the right one, so grammar no
-- longer gives the answer away. Fill-in-the-blank is left as it was: matching kinds there could make two answers fit.
-- Same function name and arguments as 0002; only its choice of wrong answers changes.
begin;

alter table app.words add column word_kind text check (word_kind in ('noun', 'verb', 'adjective'));

create or replace function app.question(p_word text, p_type text) returns jsonb language plpgsql volatile set search_path = '' as $$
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
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id and emoji is distinct from w.emoji order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'listen_word' then
      answer := w.word; prompt := 'Which word did you hear?'; say := w.word; others := w.sounds_like[1:3];
    when 'read_picture' then
      answer := w.emoji; prompt := w.word; say := w.word;
      select array_agg(x.v) into others from (select emoji v from app.words where grade = w.grade and id <> w.id and emoji <> w.emoji group by emoji order by random() limit 3) x;
    when 'meaning', 'context' then
      answer := w.definition;
      prompt := case p_type when 'meaning' then 'What does “' || w.word || '” mean?' else w.sentence || E'\nWhat does “' || w.word || '” mean here?' end;
      say := prompt;
      select array_agg(x.v) into others from (select definition v from app.words where grade = w.grade and id <> w.id order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'definition' then
      answer := w.word; prompt := 'Which word means: ' || w.definition; say := prompt;
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id order by (word_kind is distinct from w.word_kind), random() limit 3) x;
    when 'blank' then
      answer := w.word; prompt := blanked; say := replace(blanked, '_____', 'blank');
      select array_agg(x.v) into others from (select word v from app.words where grade = w.grade and id <> w.id order by random() limit 3) x;
    when 'synonym' then
      answer := w.synonym; prompt := 'Which means about the same as “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select synonym v from app.words where grade = w.grade and id <> w.id and synonym is not null and synonym not in (w.synonym, w.word) group by synonym order by bool_or(word_kind is not distinct from w.word_kind) desc, random() limit 3) x;
    when 'antonym' then
      answer := w.antonym; prompt := 'Which means the opposite of “' || w.word || '”?'; say := prompt;
      select array_agg(x.v) into others from (select antonym v from app.words where grade = w.grade and id <> w.id and antonym is not null and antonym not in (w.antonym, w.word) group by antonym order by bool_or(word_kind is not distinct from w.word_kind) desc, random() limit 3) x;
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
