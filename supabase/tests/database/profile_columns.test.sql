-- Server-maintained profile columns. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('a9000000-0000-0000-0000-000000000001', 'coach@columns.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email) values ('a9000000-0000-0000-0000-000000000001', 'coach@columns.test')
  on conflict (id) do nothing;

select set_config('request.jwt.claims',
  '{"sub":"a9000000-0000-0000-0000-000000000001","role":"authenticated","email":"coach@columns.test"}', true);
set local role authenticated;

select throws_ok($$ update public.profiles set subscription_tier = 'team' $$, '42501', null, 'column 1 is server-only');
select throws_ok($$ update public.profiles set stripe_customer_id = 'cus_test' $$, '42501', null, 'column 2 is server-only');
select throws_ok($$ update public.profiles set subscription_expires_at = now() $$, '42501', null, 'column 3 is server-only');
select throws_ok($$ update public.profiles set email = 'someone@else.test' $$, '42501', null, 'column 4 keeps the account address');
select lives_ok($$ update public.profiles set full_name = 'Coach', preferences = '{"a":1}' $$, 'name and preferences still save');
select lives_ok($$ insert into public.profiles (id, email, subscription_tier)
  values ('a9000000-0000-0000-0000-000000000001', 'coach@columns.test', 'free')
  on conflict (id) do update set email = excluded.email, subscription_tier = excluded.subscription_tier $$,
  'the app creating a missing free profile still works');

reset role;
set local role service_role;
select lives_ok($$ update public.profiles set subscription_tier = 'pro', stripe_customer_id = 'cus_real'
  where id = 'a9000000-0000-0000-0000-000000000001' $$, 'the server can write them');
reset role;
set local role authenticated;
select lives_ok($$ update public.profiles set full_name = 'Coach 2' $$, 'the owner of the row can still edit the name');
select is((select subscription_tier from public.profiles), 'pro', 'server value unchanged');

select * from finish();
rollback;
