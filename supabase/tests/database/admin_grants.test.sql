-- TMC Admin manual Pro and clubs. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('a7000000-0000-0000-0000-000000000001', 'owner@grant.test',  'authenticated', 'authenticated', now()),
  ('a7000000-0000-0000-0000-000000000002', 'coach@grant.test',  'authenticated', 'authenticated', now()),
  ('a7000000-0000-0000-0000-000000000003', 'member@grant.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@grant.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('a7000000-0000-0000-0000-000000000001');
insert into public.organizations (id, name, owner_id)
  values ('a7000000-0000-0000-0000-0000000000c1', 'Test Club', 'a7000000-0000-0000-0000-000000000002');
insert into public.organization_members (organization_id, user_id, role) values
  ('a7000000-0000-0000-0000-0000000000c1', 'a7000000-0000-0000-0000-000000000002', 'owner'),
  ('a7000000-0000-0000-0000-0000000000c1', 'a7000000-0000-0000-0000-000000000003', 'member')
  on conflict do nothing;

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'a7000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.tier(p_n int) returns text language sql as $$
  select subscription_tier from public.profiles where id = ('a7000000-0000-0000-0000-00000000000' || p_n)::uuid;
$$;
create function pg_temp.stripe_writes(p_tier text) returns void language sql as $$
  update public.profiles set subscription_tier = p_tier,
    subscription_expires_at = case when p_tier = 'free' then null else now() + interval '10 days' end
  where id = 'a7000000-0000-0000-0000-000000000002';
$$;

select ok(not has_function_privilege('authenticated', 'public.expire_access_grants()', 'execute'), 'clients cannot expire grants');
select ok(not has_table_privilege('authenticated', 'public.access_grants', 'insert'), 'clients cannot write grants');
select ok(not has_table_privilege('authenticated', 'public.admin_base_tiers', 'update'), 'clients cannot write the base plan');

select pg_temp.login(2);
select throws_ok($$ select public.admin_grant_pro('a7000000-0000-0000-0000-000000000002', 30, 'x') $$, '42501', null, 'a user cannot give themselves Pro');
select pg_temp.login(1);
select throws_ok($$ select public.admin_grant_pro('a7000000-0000-0000-0000-000000000002', 30, '  ') $$, '22023', null, 'a reason is required');
select public.admin_grant_pro('a7000000-0000-0000-0000-000000000002', 30, 'club test');
select is(pg_temp.tier(2), 'pro', 'granted Pro');

select pg_temp.stripe_writes('free');
select is(pg_temp.tier(2), 'pro', 'the grant survives a Stripe cancellation');
select pg_temp.stripe_writes('team');
select is(pg_temp.tier(2), 'team', 'a higher paid plan wins');
select pg_temp.stripe_writes('pro');
update public.access_grants set expires_at = now() - interval '1 minute' where ended_at is null;
select is(public.expire_access_grants(), 1, 'the grant runs out');
select is(pg_temp.tier(2), 'pro', 'the paid plan stays after it');

select pg_temp.stripe_writes('free');
select public.admin_grant_pro('a7000000-0000-0000-0000-000000000002', 30, 'again');
select public.admin_end_grant((select id from public.access_grants where ended_at is null and user_id is not null));
select is(pg_temp.tier(2), 'free', 'taking it back returns the own plan');

-- A client saving its profile with the same plan changes nothing remembered.
select public.admin_grant_pro('a7000000-0000-0000-0000-000000000002', 30, 'echo');
select pg_temp.login(2);
set local role authenticated;
update public.profiles set subscription_tier = 'pro' where id = 'a7000000-0000-0000-0000-000000000002';
reset role;
select is((select tier from public.admin_base_tiers where user_id = 'a7000000-0000-0000-0000-000000000002'), 'free', 'the echo is not taken as paid');

select pg_temp.login(3);
select is(public.get_my_club_access(), null, 'no club access without a plan');
select pg_temp.login(1);
select public.admin_grant_club('a7000000-0000-0000-0000-0000000000c1', 90, 'pilot');
select pg_temp.login(3);
select is(public.get_my_club_access(), 'a7000000-0000-0000-0000-0000000000c1'::uuid, 'a granted club has access');
select throws_ok($$ select public.admin_clubs() $$, '42501', null, 'a member sees no club list');

select pg_temp.login(1);
select public.admin_set_club_seats('a7000000-0000-0000-0000-0000000000c1', 12);
select is(public.admin_clubs() -> 0 ->> 'seatLimit', '12', 'seats changed');
select is(jsonb_array_length(public.admin_clubs() -> 0 -> 'members'), 2, 'members listed');
select throws_ok($$ select public.admin_remove_club_member('a7000000-0000-0000-0000-0000000000c1', 'a7000000-0000-0000-0000-000000000002') $$, 'P0002', null, 'the club owner stays');
select lives_ok($$ select public.admin_remove_club_member('a7000000-0000-0000-0000-0000000000c1', 'a7000000-0000-0000-0000-000000000003') $$, 'a member is removed');
select pg_temp.login(3);
select is(public.get_my_club_access(), null, 'and loses club access');

select * from finish();
rollback;
