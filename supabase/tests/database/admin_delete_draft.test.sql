-- TMC Admin: deleting drafts that are not on a site. Local database only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('c8000000-0000-0000-0000-000000000001', 'owner@delete.test',  'authenticated', 'authenticated', now()),
  ('c8000000-0000-0000-0000-000000000003', 'author@delete.test', 'authenticated', 'authenticated', now()),
  ('c8000000-0000-0000-0000-000000000004', 'other@delete.test',  'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@delete.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('c8000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'c8000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.draft(p_id text) returns jsonb language sql as $$
  select public.admin_save_draft(jsonb_build_object('id', p_id, 'kind', 'rondo', 'revision', 0, 'title', 'Rondo ' || p_id,
    'description', '', 'players', '', 'zone', '', 'steps', '[]'::jsonb, 'coaching', '[]'::jsonb,
    'mistakes', '[]'::jsonb, 'easier', '[]'::jsonb, 'harder', '[]'::jsonb, 'variants', '[]'::jsonb,
    'access', 'free', 'projectId', null, 'board', null));
$$;

select pg_temp.login(1);
select public.admin_invite('author@delete.test', 'content', repeat('8', 64));
select pg_temp.draft('del-owner');
select pg_temp.draft('del-site');
select pg_temp.login(3);
select public.admin_accept_invitation(repeat('8', 64));
select pg_temp.draft('del-author');

select throws_ok($$ select public.admin_delete_draft('del-owner', 1) $$, '42501', null, 'an author cannot delete a draft of someone else');
select pg_temp.login(4);
select throws_ok($$ select public.admin_delete_draft('del-author', 1) $$, '42501', null, 'a stranger deletes nothing');
select pg_temp.login(3);
select throws_ok($$ select public.admin_delete_draft('del-author', 9) $$, '40001', null, 'a newer version is not deleted');
select lives_ok($$ select public.admin_delete_draft('del-author', 1) $$, 'an author deletes their own');
select throws_ok($$ select public.admin_delete_draft('del-author', 1) $$, '42501', null, 'a missing draft looks like a foreign one');

select pg_temp.login(1);
select lives_ok($$ select public.admin_delete_draft('del-owner', 1) $$, 'the owner deletes a draft that was never published');
select is((select count(*)::int from public.admin_drafts where id in ('del-author', 'del-owner')), 0, 'both are gone');
select is((select count(*)::int from public.admin_audit_log where action = 'drill_draft_deleted' and target in ('Rondo del-author', 'Rondo del-owner')),
  2, 'the change log keeps who deleted what');

-- A drill with a public row
select set_config('del.code', public.admin_begin_publish('del-site', 1) ->> 'code', true);
insert into public.drills (library, code, main_goal) values ('rondo', current_setting('del.code'), 'possession');
update public.drills set status = 'draft' where code = current_setting('del.code');
update public.admin_publications set status = 'published' where draft_id = 'del-site';
select throws_ok($$ select public.admin_delete_draft('del-site', 1) $$, '55000', 'still_published', 'a drill on the site stays');
update public.admin_publications set status = 'hidden' where draft_id = 'del-site';
insert into public.saved_drills (user_id, drill_id)
  select 'c8000000-0000-0000-0000-000000000004', id from public.drills where code = current_setting('del.code');
select throws_ok($$ select public.admin_delete_draft('del-site', 1) $$, '55000', 'drill_in_use', 'a drill saved by a coach stays');
select is((select count(*)::int from public.saved_drills where user_id = 'c8000000-0000-0000-0000-000000000004'), 1, 'and the coach keeps it');
delete from public.saved_drills where user_id = 'c8000000-0000-0000-0000-000000000004';
select lives_ok($$ select public.admin_delete_draft('del-site', 1) $$, 'a hidden drill is deleted');
select is((select count(*)::int from public.drills where code = current_setting('del.code')), 0, 'with its hidden public row');
select is((select count(*)::int from public.admin_publications where draft_id = 'del-site'), 0, 'and its publication');

select ok(not has_function_privilege('anon', 'public.admin_delete_draft(text, integer)', 'execute'), 'anon cannot delete');
select ok(has_function_privilege('authenticated', 'public.admin_delete_draft(text, integer)', 'execute'), 'signed-in people go through the checks inside');
select ok(not has_table_privilege('authenticated', 'public.admin_drafts', 'delete'), 'nobody deletes rows directly');

select * from finish();
rollback;
