-- TMC Admin: several roles, review of drills, social accounts and approval. Local database only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(29);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('c7000000-0000-0000-0000-000000000001', 'owner@panel.test',  'authenticated', 'authenticated', now()),
  ('c7000000-0000-0000-0000-000000000002', 'team@panel.test',   'authenticated', 'authenticated', now()),
  ('c7000000-0000-0000-0000-000000000003', 'author@panel.test', 'authenticated', 'authenticated', now()),
  ('c7000000-0000-0000-0000-000000000004', 'other@panel.test',  'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@panel.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('c7000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'c7000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;

-- Several roles in one invitation
select pg_temp.login(1);
select throws_ok($$ select public.admin_invite('team@panel.test', 'social,boss', repeat('1', 64)) $$, '22023', null, 'an unknown role is refused');
select lives_ok($$ select public.admin_invite('team@panel.test', 'social,newsletter', repeat('2', 64)) $$, 'two roles at once');
select lives_ok($$ select public.admin_invite('author@panel.test', 'content', repeat('3', 64)) $$, 'an author');
select pg_temp.login(2);
select public.admin_accept_invitation(repeat('2', 64));
select is(public.admin_access() -> 'roles', '["social","newsletter"]'::jsonb, 'both roles are named');
select is(public.admin_access() ->> 'role', 'social', 'the older panel still gets one');
select lives_ok($$ select public.admin_social_overview() $$, 'social sees Social Media');
select throws_ok($$ select public.admin_team() $$, '42501', null, 'but not the team');
select throws_ok($$ select public.admin_set_roles('c7000000-0000-0000-0000-000000000002', array['viewer']) $$, '42501', null, 'nobody raises their own role');
select pg_temp.login(3);
select public.admin_accept_invitation(repeat('3', 64));
select throws_ok($$ select public.admin_social_overview() $$, '42501', null, 'an author sees no Social Media');

-- Review
select public.admin_save_draft(jsonb_build_object('id', 'rev-1', 'kind', 'rondo', 'revision', 0, 'title', 'Rondo',
  'description', 'Opis', 'players', '4v2', 'zone', '10x10', 'steps', '[]'::jsonb, 'coaching', '[]'::jsonb,
  'mistakes', '[]'::jsonb, 'easier', '[]'::jsonb, 'harder', '[]'::jsonb, 'variants', '[]'::jsonb,
  'access', 'free', 'projectId', null, 'board', null));
select throws_ok($$ select public.admin_submit_draft('rev-1', 9) $$, '40001', null, 'only the saved version is sent');
select lives_ok($$ select public.admin_submit_draft('rev-1', 1) $$, 'the author sends it');
select is(public.admin_reviews() -> 0 ->> 'status', 'review', 'the author sees it waiting');
select pg_temp.login(2);
select throws_ok($$ select public.admin_reviews() $$, '42501', null, 'a social person sees no drafts');
select pg_temp.login(3);
select throws_ok($$ select public.admin_return_draft('rev-1', 1, 'x') $$, '42501', null, 'the author cannot return it');
select pg_temp.login(4);
select throws_ok($$ select public.admin_submit_draft('rev-1', 1) $$, '42501', null, 'a stranger sends nothing');
select pg_temp.login(1);
select lives_ok($$ select public.admin_return_draft('rev-1', 1, 'Dopisz czas serii') $$, 'the owner returns it with a note');
select is((select review_note from public.admin_drafts where id = 'rev-1'), 'Dopisz czas serii', 'the note is kept');
select pg_temp.login(3);
select public.admin_submit_draft('rev-1', 1);
select public.admin_save_draft((public.admin_list_drafts() -> 0) || '{"title":"Rondo 2"}'::jsonb);
select is((select review_status from public.admin_drafts where id = 'rev-1'), 'draft', 'a change after sending takes it back');

-- Social posts
select pg_temp.login(2);
create function pg_temp.post(p_code text, p_caption text, p_id uuid default null, p_url text default null) returns uuid language sql as $$
  select public.admin_social_save(jsonb_build_object('id', p_id, 'code', p_code, 'title', 'Post', 'caption', p_caption,
    'target', '/board', 'postedUrl', p_url, 'lang', 'en', 'channel', 'other',
    'accountId', (select id from public.social_accounts where network = 'x'), 'scheduledAt', '2027-01-01T10:00:00Z'));
$$;
select lives_ok($$ select pg_temp.post('team-x', 'Hello') $$, 'the team prepares a post');
select is((select approval || ' ' || channel from public.social_posts where code = 'team-x'), 'waiting x', 'it waits, on the account''s network');
select throws_ok($$ select pg_temp.post('team-x', 'Hello', (select id from public.social_posts where code = 'team-x'), 'https://x.com/1') $$,
  '55000', null, 'not marked as published before approval');
select throws_ok($$ select public.admin_social_approve((select id from public.social_posts where code = 'team-x'), 'Hello') $$,
  '42501', null, 'the team cannot approve');
select pg_temp.login(1);
select throws_ok($$ select public.admin_social_approve((select id from public.social_posts where code = 'team-x'), 'Old text') $$,
  '40001', null, 'only the text on screen is approved');
select public.admin_social_approve((select id from public.social_posts where code = 'team-x'), 'Hello');
select pg_temp.login(2);
select pg_temp.post('team-x', 'Hello again', (select id from public.social_posts where code = 'team-x'));
select is((select approval from public.social_posts where code = 'team-x'), 'waiting', 'a change takes the approval away');
select throws_ok($$ select public.admin_social_account_save('{"network":"x","handle":"new","brand":"tmc"}') $$, '42501', null, 'only the owner adds accounts');
select pg_temp.login(1);
select lives_ok($$ select public.admin_social_account_save('{"network":"youtube","handle":"@tacticsmadeclear","brand":"tmc"}') $$, 'the owner adds one');
select throws_ok($$ select public.admin_social_save(jsonb_build_object('code', 'private', 'title', 'P', 'target', '/', 'channel', 'x', 'draftId', 'rev-1')) $$,
  '22023', null, 'no post from a private draft');
select lives_ok($$ select public.admin_set_roles('c7000000-0000-0000-0000-000000000002', array['newsletter']) $$, 'the owner changes roles');
select pg_temp.login(2);
select throws_ok($$ select public.admin_social_overview() $$, '42501', null, 'the removed role stops at once');

select * from finish();
rollback;
