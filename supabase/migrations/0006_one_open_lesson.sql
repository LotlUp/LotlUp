-- LotlUp 0006: a child has at most one unfinished lesson or review, so repeated "start" calls can't fill the database.
-- Answers already given are kept: they are saved to progress as they happen, not when the lesson ends.
begin;

create function app.one_open_lesson() returns trigger language plpgsql set search_path = '' as $$
begin
  delete from app.lessons where learner_id = new.learner_id and not done and kind <> 'placement';
  return new;
end $$;
revoke all on function app.one_open_lesson() from public, anon, authenticated;
create trigger one_open_lesson before insert on app.lessons for each row execute function app.one_open_lesson();

commit;
