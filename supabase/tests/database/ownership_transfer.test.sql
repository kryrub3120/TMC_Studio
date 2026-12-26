-- Handing a club over to another member. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, aud, role) values
  ('e1000000-0000-0000-0000-000000000001', 'owner@transfer.test',  'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000002', 'admin@transfer.test',  'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000003', 'member@transfer.test', 'authenticated', 'authenticated');
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@transfer.test' on conflict (id) do nothing;
insert into public.organizations (id, name, owner_id)
  values ('e1000000-0000-0000-0000-0000000000c1', 'Transfer Club', 'e1000000-0000-0000-0000-000000000001');
insert into public.organization_members (organization_id, user_id, role) values
  ('e1000000-0000-0000-0000-0000000000c1', 'e1000000-0000-0000-0000-000000000002', 'member'),
  ('e1000000-0000-0000-0000-0000000000c1', 'e1000000-0000-0000-0000-000000000003', 'member');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'e1000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.role_of(p_n int) returns text language sql security definer as $$
  select role from public.organization_members
  where organization_id = 'e1000000-0000-0000-0000-0000000000c1'
    and user_id = ('e1000000-0000-0000-0000-00000000000' || p_n)::uuid;
$$;

set local role authenticated;

-- Only the owner transfers, and the owner role cannot be dropped by hand.
select pg_temp.login(2);
select throws_ok($$ select public.transfer_ownership('e1000000-0000-0000-0000-0000000000c1',
  'e1000000-0000-0000-0000-000000000002') $$, 'P0001', 'Only the current owner can transfer ownership', 'a member cannot transfer');
select pg_temp.login(1);
select throws_ok($$ update public.organization_members set role = 'member'
  where user_id = 'e1000000-0000-0000-0000-000000000001' $$, 'P0001', null, 'the owner cannot step down by hand');
select throws_ok($$ select public.transfer_ownership('e1000000-0000-0000-0000-0000000000c1',
  'e1000000-0000-0000-0000-000000000009') $$, 'P0001', null, 'only to a member');

-- The owner hands the club over.
select pg_temp.login(1);
select lives_ok($$ select public.transfer_ownership('e1000000-0000-0000-0000-0000000000c1',
  'e1000000-0000-0000-0000-000000000003') $$, 'the owner transfers the club');
select is((select owner_id from public.organizations where id = 'e1000000-0000-0000-0000-0000000000c1'),
  'e1000000-0000-0000-0000-000000000003'::uuid, 'the club has the new owner');
select is(pg_temp.role_of(3), 'owner', 'the new owner has the owner role');
select is(pg_temp.role_of(1), 'member', 'the old owner is a member');

-- The new owner is protected like any owner; the old one is a member who can leave.
select throws_ok($$ select public.transfer_ownership('e1000000-0000-0000-0000-0000000000c1',
  'e1000000-0000-0000-0000-000000000002') $$, 'P0001', 'Only the current owner can transfer ownership', 'the old owner lost the right');
select pg_temp.login(3);
select throws_ok($$ update public.organization_members set role = 'member'
  where user_id = 'e1000000-0000-0000-0000-000000000003' $$, 'P0001', null, 'the new owner cannot be demoted by hand');
select throws_ok($$ delete from public.organization_members
  where user_id = 'e1000000-0000-0000-0000-000000000003' $$, 'P0001', null, 'or removed');
select pg_temp.login(1);
delete from public.organization_members where user_id = 'e1000000-0000-0000-0000-000000000001';
select is(pg_temp.role_of(1), null, 'the old owner leaves');

select * from finish();
rollback;
