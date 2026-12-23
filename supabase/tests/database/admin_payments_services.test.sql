-- TMC Admin: payments join and service checks. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('e1000000-0000-0000-0000-000000000001', 'owner@pay.test', 'authenticated', 'authenticated', now()),
  ('e1000000-0000-0000-0000-000000000002', 'payer@pay.test', 'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@pay.test' on conflict (id) do nothing;
update public.profiles set stripe_customer_id = 'cus_paytest' where id = 'e1000000-0000-0000-0000-000000000002';
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('e1000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'e1000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;

select ok(not has_function_privilege('anon', 'public.admin_people_by_customer(text[])', 'execute'), 'anon cannot join payers');
select ok(not has_function_privilege('authenticated', 'public.record_service_checks(jsonb)', 'execute'), 'clients cannot write checks');
select ok(not has_function_privilege('anon', 'public.admin_services()', 'execute'), 'anon cannot read services');
select ok(not has_table_privilege('authenticated', 'public.admin_payment_snapshot', 'select'), 'clients cannot read the payment snapshot');
select ok(not has_table_privilege('authenticated', 'public.service_checks', 'select'), 'clients cannot read checks directly');
select ok(has_table_privilege('service_role', 'public.admin_payment_snapshot', 'insert'), 'the server stores the snapshot');

select pg_temp.login(2);
select throws_ok($$ select public.admin_people_by_customer('{cus_paytest}') $$, '42501', null, 'a user joins nobody');
select throws_ok($$ select public.admin_services() $$, '42501', null, 'a user sees no services');

select pg_temp.login(1);
select is(public.admin_people_by_customer('{cus_paytest,cus_missing}') -> 'cus_paytest' ->> 'email', 'payer@pay.test', 'payer joined');
select is(public.admin_people_by_customer('{}'), '{}'::jsonb, 'empty list is only an access check');

insert into public.service_days (service, day, checks, failures)
  values ('old', (now() at time zone 'UTC')::date - 120, 1, 0);
select public.record_service_checks('[{"service":"site:tmc","state":"down"},{"service":"mail","state":"unknown"}]');
select is(public.admin_services() -> 1 ->> 'state', 'warn', 'one failure is only a warning');
select public.record_service_checks('[{"service":"site:tmc","state":"down"}]');
select is(public.admin_services() -> 1 ->> 'state', 'down', 'two failures in a row raise the alarm');
select is(public.admin_services() -> 1 -> 'days' -> 0 ->> 'failures', '2', 'failures counted per day');
select is(jsonb_array_length(public.admin_services() -> 0 -> 'days'), 0, 'unknown is not a check');
select public.record_service_checks('[{"service":"site:tmc","state":"ok"}]');
select is((select fail_streak from public.service_checks where service = 'site:tmc'), 0, 'recovery resets the streak');
select is((select count(*)::int from public.service_days where service = 'old'), 0, 'older than 90 days removed');

select * from finish();
rollback;
