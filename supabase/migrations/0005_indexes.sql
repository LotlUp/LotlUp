-- LotlUp 0005: indexes for the foreign keys that had none, and a primary key for join_failures.
-- Speed only: no table, function or permission changes what it lets anyone do.
begin;

alter table app.join_failures add column id bigint generated always as identity primary key;
create index join_failures_by_account on app.join_failures (account_id, at);
create index progress_by_word on app.progress (word_id);
create index classes_by_teacher on app.classes (teacher_id);
create index owned_by_item on app.owned (code);
create index class_members_by_learner on app.class_members (learner_id);
create index league_members_by_learner on app.league_members (learner_id);

commit;
