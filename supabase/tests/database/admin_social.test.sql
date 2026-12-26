-- TMC Admin "Social Media". Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, aud, role, email_confirmed_at, created_at) values
  ('b9000000-0000-0000-0000-000000000001', 'owner@social.test', 'authenticated', 'authenticated', now(), now() - interval '100 days'),
  ('b9000000-0000-0000-0000-000000000002', 'new@social.test',   'authenticated', 'authenticated', now(), now()),
  ('b9000000-0000-0000-0000-000000000003', 'old@social.test',   'authenticated', 'authenticated', now(), now() - interval '100 days');
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@social.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('b9000000-0000-0000-0000-000000000001');

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'b9000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.post(p_code text, p_target text, p_id uuid default null) returns uuid language sql as $$
  select public.admin_social_save(jsonb_build_object('id', p_id, 'code', p_code, 'title', 'Post', 'channel', 'instagram',
    'target', p_target, 'scheduledAt', now() - interval '1 hour'));
$$;

select ok(not has_table_privilege('authenticated', 'public.social_signups', 'select'), 'clients cannot read the sources');
select ok(not has_function_privilege('anon', 'public.social_hit(text,boolean)', 'execute'), 'visits are added by the server only');
select ok(not has_function_privilege('authenticated', 'public.social_hit(text,boolean)', 'execute'), 'not by a signed-in user either');
select ok(not has_function_privilege('authenticated', 'public.claim_signup_source(text,timestamptz)', 'execute'), 'account sources are switched off');

select pg_temp.login(3);
select throws_ok($$ select public.admin_social_overview() $$, '42501', null, 'a user sees nothing');
select throws_ok($$ select pg_temp.post('abc', '/') $$, '42501', null, 'a user adds nothing');

select pg_temp.login(1);
select lives_ok($$ select pg_temp.post('plecy-ig', '/board') $$, 'the owner adds a post');
select throws_ok($$ select pg_temp.post('plecy-ig', '/') $$, '23505', null, 'a code is used once');
select throws_ok($$ select pg_temp.post('zly', '//evil.example') $$, '23514', null, 'no foreign address');
select throws_ok($$ select pg_temp.post('zly', 'https://rondopedia.com.evil.example/') $$, '23514', null, 'no look-alike address');
select lives_ok($$ select pg_temp.post('rondo', 'https://rondopedia.com/pl/') $$, 'our other sites are fine');

select is(public.social_hit('plecy-ig', false), '/board', 'a preview robot gets the address');
select is(public.social_hit('plecy-ig', true), '/board', 'a visit gets the address');
select is(public.social_hit('nope', true), null, 'an unknown code leads nowhere');
select is((select sum(hits)::int from public.social_hits), 1, 'only the visit is counted');
select throws_ok($$ select public.admin_social_delete((select id from public.social_posts where code = 'plecy-ig')) $$, '55000', null, 'a used link is not deleted');
select throws_ok($$ select pg_temp.post('other', '/', (select id from public.social_posts where code = 'plecy-ig')) $$, '55000', null, 'nor renamed');

-- The source of an account, as it works once switched on.
select pg_temp.login(3);
select public.claim_signup_source('plecy-ig', now());
select pg_temp.login(2);
select public.claim_signup_source('plecy-ig', now() - interval '8 days');
select public.claim_signup_source('plecy-ig', now());
select public.claim_signup_source('rondo', now());
select is((select count(*)::int from public.social_signups), 1, 'only the new account, once');
select is((select p.code from public.social_signups g join public.social_posts p on p.id = g.post_id), 'plecy-ig', 'the first link stays');

select pg_temp.login(1);
select is(public.admin_social_overview() -> 'channels' ->> 'instagram', '1', 'the owner sees the count');

select * from finish();
rollback;
