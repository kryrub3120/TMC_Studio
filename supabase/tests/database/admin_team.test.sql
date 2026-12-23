-- TMC Admin team roles and invitations. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('f1000000-0000-0000-0000-000000000001', 'owner@team.test',  'authenticated', 'authenticated', now()),
  ('f1000000-0000-0000-0000-000000000002', 'viewer@team.test', 'authenticated', 'authenticated', now()),
  ('f1000000-0000-0000-0000-000000000003', 'writer@team.test', 'authenticated', 'authenticated', now()),
  ('f1000000-0000-0000-0000-000000000004', 'other@team.test',  'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@team.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('f1000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int, p_aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'f1000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;

select ok(not has_function_privilege('anon', 'public.admin_accept_invitation(text)', 'execute'), 'anon cannot accept');
select ok(not has_function_privilege('authenticated', 'public.admin_can(text[])', 'execute'), 'the gate is internal');
select ok(not has_table_privilege('authenticated', 'public.admin_roles', 'insert'), 'nobody writes roles directly');
select ok(not has_table_privilege('authenticated', 'public.admin_invitations', 'select'), 'nobody reads invitations directly');

select pg_temp.login(4);
select throws_ok($$ select public.admin_invite('x@team.test', 'viewer', repeat('a', 64)) $$, '42501', null, 'a user invites nobody');

select pg_temp.login(1);
select throws_ok($$ select public.admin_invite('owner@team.test', 'viewer', repeat('a', 64)) $$, '22023', null, 'the main admin is not invited');
select lives_ok($$ select public.admin_invite(' Viewer@Team.test ', 'viewer', repeat('a', 64)) $$, 'invite a viewer');
select lives_ok($$ select public.admin_invite('writer@team.test', 'content', repeat('b', 64)) $$, 'invite a writer');

select pg_temp.login(4);
select throws_ok($$ select public.admin_accept_invitation(repeat('a', 64)) $$, 'P0002', null, 'someone else''s link does not work');
select pg_temp.login(2);
select is(public.admin_accept_invitation(repeat('a', 64)), 'viewer', 'the invited address accepts');
select throws_ok($$ select public.admin_accept_invitation(repeat('a', 64)) $$, 'P0002', null, 'a link works once');
select is(public.admin_access() ->> 'role', 'viewer', 'access names the role');
select ok((public.admin_dashboard(30) ->> 'accounts')::int >= 4, 'a viewer sees the numbers');
select throws_ok($$ select public.admin_team() $$, '42501', null, 'a viewer does not see the team');
select throws_ok($$ select public.admin_people_by_customer('{}') $$, '42501', null, 'a viewer gets no payments');

update public.admin_invitations set expires_at = now() - interval '1 minute' where token_hash = repeat('b', 64);
select pg_temp.login(3);
select throws_ok($$ select public.admin_accept_invitation(repeat('b', 64)) $$, 'P0002', null, 'an expired link does not work');
update public.admin_invitations set expires_at = now() + interval '1 day' where token_hash = repeat('b', 64);
select public.admin_accept_invitation(repeat('b', 64));
select is(jsonb_array_length(public.admin_access() -> 'kinds'), 3, 'a writer edits all libraries');

-- Once the owner has a code, team members need one too.
insert into auth.mfa_factors (id, user_id, factor_type, status, created_at, updated_at, secret)
  values (gen_random_uuid(), 'f1000000-0000-0000-0000-000000000001', 'totp', 'verified', now(), now(), 's');
select pg_temp.login(2);
select throws_ok($$ select public.admin_users('', 'all', 0) $$, '42501', null, 'without the code a viewer sees nothing');
select pg_temp.login(1, 'aal2');
select public.admin_revoke_access('f1000000-0000-0000-0000-000000000002');
select pg_temp.login(2, 'aal2');
select throws_ok($$ select public.admin_users('', 'all', 0) $$, '42501', null, 'removed access stops at once');
select pg_temp.login(1, 'aal2');
select is(jsonb_array_length(public.admin_team() -> 'members'), 1, 'one member left');

select * from finish();
rollback;
