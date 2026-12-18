-- LotlUp 0008: a weekly report for a grown-up: practice over the last seven days and the words still giving a learner trouble.
-- A new function; nothing existing changes.
begin;

create function public.learner_report(p_learner uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l app.learners := app.learner(p_learner); today date := app.today(l.account_id);
begin
  return jsonb_build_object(
    'today', today,
    'days', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'xp', d.xp, 'lessons', d.lessons) order by d.day)
      from app.days d where d.learner_id = l.id and d.day > today - 7), '[]'::jsonb),
    'tricky', coalesce((select jsonb_agg(t.x) from (
      select jsonb_build_object('word', w.word, 'definition', w.definition) as x
      from app.progress p join app.words w on w.id = p.word_id
      where p.learner_id = l.id and p.seen >= 2 and p.box <= 1 order by p.seen desc, w.word limit 5) t), '[]'::jsonb));
end $$;

revoke all on function public.learner_report(uuid) from public, anon, authenticated;
grant execute on function public.learner_report(uuid) to authenticated;

commit;
