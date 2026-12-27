-- TMC Admin statistics: who may read them and how the numbers are summed. Local database only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('c8000000-0000-0000-0000-000000000001', 'owner@stats.test', 'authenticated', 'authenticated', now()),
  ('c8000000-0000-0000-0000-000000000002', 'social@stats.test', 'authenticated', 'authenticated', now());
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('c8000000-0000-0000-0000-000000000001');
insert into public.admin_roles (user_id, role, granted_by)
  values ('c8000000-0000-0000-0000-000000000002', 'social', 'c8000000-0000-0000-0000-000000000001');

insert into public.stats_daily (source, domain, day, clicks, impressions, position) values
  ('gsc', 'rondopedia.com', current_date - 3, 1, 90, 10),
  ('gsc', 'rondopedia.com', current_date - 4, 1, 10, 20),
  ('gsc', 'rondopedia.com', current_date - 40, 100, 100, 1);

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'c8000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;

select pg_temp.login(2);
select throws_ok($$ select public.admin_stats(28) $$, '42501', null, 'a social media role sees no statistics');
select pg_temp.login(1);
select throws_ok($$ select public.admin_stats(1000) $$, '22023', null, 'only the three periods');
select is(public.admin_stats(28) -> 'search' -> 0 ->> 'clicks', '2', 'older days are left out');
select is(public.admin_stats(28) -> 'search' -> 0 ->> 'position', '11.0', 'the average is weighted by views');
select ok(not has_table_privilege('authenticated', 'public.stats_daily', 'select'), 'the tables are read through the function only');

select * from finish();
rollback;
