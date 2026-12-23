-- TMC Admin: creating clubs and inviting people. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('a8000000-0000-0000-0000-000000000001', 'boss@club.test',  'authenticated', 'authenticated', now()),
  ('a8000000-0000-0000-0000-000000000002', 'coach@club.test', 'authenticated', 'authenticated', now()),
  ('a8000000-0000-0000-0000-000000000003', 'extra@club.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@club.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('a8000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'a8000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.club(p_name text) returns uuid language sql as $$
  select id from public.organizations where name = p_name;
$$;

select ok(not has_table_privilege('authenticated', 'public.admin_club_invitations', 'select'), 'clients cannot read waiting clubs');
select ok(not has_function_privilege('anon', 'public.admin_create_club(text,text,integer,integer,text)', 'execute'), 'anon cannot create clubs');

select pg_temp.login(2);
select throws_ok($$ select public.admin_create_club('X', 'coach@club.test', 5) $$, '42501', null, 'a user cannot create a club from the panel');

select pg_temp.login(1);
select throws_ok($$ select public.admin_create_club('X', 'coach@club.test', 5, 30, ' ') $$, '22023', null, 'access needs a reason');
select is(public.admin_create_club('Known', 'coach@club.test', 2, 30, 'trial') ->> 'token', null, 'an owner with an account gets the club at once');
select is((select role from public.organization_members where organization_id = pg_temp.club('Known')), 'owner', 'they are its owner');
select isnt(public.admin_club_invite(pg_temp.club('Known'), 'New@club.test') ->> 'token', null, 'a person is invited');
select throws_ok($$ select public.admin_club_invite(pg_temp.club('Known'), 'new@club.test') $$, 'TM003', null, 'not twice');
select throws_ok($$ select public.admin_club_invite(pg_temp.club('Known'), 'extra@club.test') $$, 'TM004', null, 'a waiting invitation takes a seat');
select throws_ok($$ select public.admin_club_invite(pg_temp.club('Known'), 'coach@club.test') $$, 'TM002', null, 'a member is not invited again');
select is(jsonb_array_length(public.admin_club_invitations_list() -> 'people'), 1, 'the panel lists it');

select isnt(public.admin_create_club('Waiting', 'later@club.test', 7, 90, 'pilot') ->> 'token', null, 'no account: the club waits');
select is(pg_temp.club('Waiting'), null, 'no club yet');
select is((select p.role from public.get_invitation_preview(
  (select token from public.admin_club_invitations where name = 'Waiting')) p), 'owner', 'the invite page can show it');

select pg_temp.login(3);
select throws_like($$ select public.accept_invitation((select token from public.admin_club_invitations where name = 'Waiting')) $$,
  '%different email%', 'someone else cannot take it');

insert into auth.users (id, email, aud, role, email_confirmed_at)
  values ('a8000000-0000-0000-0000-000000000004', 'later@club.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email) values ('a8000000-0000-0000-0000-000000000004', 'later@club.test') on conflict (id) do nothing;
select pg_temp.login(4);
select is((select out_role from public.accept_invitation((select token from public.admin_club_invitations where name = 'Waiting'))),
  'owner', 'the owner accepts');
select is(public.get_my_club_access(), pg_temp.club('Waiting'), 'the club has access');
select is((select seat_limit from public.admin_club_settings where organization_id = pg_temp.club('Waiting')), 7, 'with its seat limit');

select pg_temp.login(1);
select lives_ok($$ select public.admin_revoke_club_invitation((select id from public.invitations where email = 'new@club.test' and status = 'pending')) $$,
  'an invitation can be withdrawn');

select * from finish();
rollback;
