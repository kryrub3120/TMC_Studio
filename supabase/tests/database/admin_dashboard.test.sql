-- TMC Admin dashboard, user list and last seen. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('d1000000-0000-0000-0000-000000000001', 'owner@dash.test',  'authenticated', 'authenticated', now()),
  ('d1000000-0000-0000-0000-000000000002', 'drawer@dash.test', 'authenticated', 'authenticated', now()),
  ('d1000000-0000-0000-0000-000000000003', 'editor@dash.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@dash.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('d1000000-0000-0000-0000-000000000001');
insert into public.admin_library_roles (user_id, library, role)
  values ('d1000000-0000-0000-0000-000000000003', 'rondo', 'editor');
insert into public.projects (user_id, name, document) values
  ('d1000000-0000-0000-0000-000000000002', 'secret title', '{"steps":[{},{}]}');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'd1000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;

select ok(not has_function_privilege('anon', 'public.touch_last_seen()', 'execute'), 'anon cannot report a visit');
select ok(not has_function_privilege('authenticated', 'public.admin_accounts()', 'execute'), 'account list is internal');
select ok(not has_function_privilege('anon', 'public.admin_users(text,text,integer)', 'execute'), 'anon cannot list users');
select ok(not has_table_privilege('authenticated', 'public.user_activity', 'select'), 'clients cannot read activity');

select pg_temp.login(2);
select lives_ok($$ select public.touch_last_seen() $$, 'a user reports a visit');
update public.user_activity set last_seen_at = now() - interval '1 hour';
select public.touch_last_seen();
select ok((select last_seen_at < now() - interval '30 minutes' from public.user_activity), 'written at most once a day');

select throws_ok($$ select public.admin_dashboard(30) $$, '42501', null, 'a user gets no numbers');
select throws_ok($$ select public.admin_users('', 'all', 0) $$, '42501', null, 'a user gets no list');
select pg_temp.login(3);
select throws_ok($$ select public.admin_user('d1000000-0000-0000-0000-000000000002') $$, '42501', null, 'an editor gets no user card');

select pg_temp.login(1);
select throws_ok($$ select public.admin_dashboard(5) $$, '22023', null, 'only known periods');
select is((public.admin_dashboard(30) ->> 'active')::int, 1, 'one active person');
select ok((public.admin_dashboard(30) ->> 'newAnimated')::int >= 1, 'animation counted');
select is(jsonb_array_length(public.admin_dashboard(7) -> 'weeks'), 12, 'twelve weeks');
select is((public.admin_users('drawer@dash', 'all', 0) ->> 'total')::int, 1, 'search by email');
select is((public.admin_users('%', 'all', 0) ->> 'total')::int, 0, 'wildcards are plain text');
select is((public.admin_users('@dash.test', 'idle', 0) ->> 'total')::int, 2, 'people with no boards');
select is(public.admin_users('drawer@dash', 'all', 0) -> 'rows' -> 0 ->> 'boards', '1', 'board count');
select ok(public.admin_user('d1000000-0000-0000-0000-000000000002')::text not like '%secret title%', 'no board titles');
select throws_ok($$ select public.admin_user('d1000000-0000-0000-0000-000000000009') $$, 'P0002', null, 'unknown person');

select * from finish();
rollback;
