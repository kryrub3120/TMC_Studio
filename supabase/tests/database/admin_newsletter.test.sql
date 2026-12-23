-- TMC Admin newsletter. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('b8000000-0000-0000-0000-000000000001', 'owner@news.test', 'authenticated', 'authenticated', now()),
  ('b8000000-0000-0000-0000-000000000002', 'user@news.test',  'authenticated', 'authenticated', now());
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@news.test' on conflict (id) do nothing;
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('b8000000-0000-0000-0000-000000000001');
delete from public.subscribers;
insert into public.subscribers (email, list, locale, source_site, consent_version, confirmed_at, unsubscribed_at) values
  ('a@sub.test',    'ebook_rondo_50', 'pl', 'tacticsmadeclear.store', 'v1', now(), null),
  ('b@sub.test',    'ebook_rondo_50', 'pl', 'tacticsmadeclear.store', 'v1', now(), null),
  ('none@sub.test', 'ebook_rondo_50', 'pl', 'tacticsmadeclear.store', 'v1', null, null),
  ('gone@sub.test', 'ebook_rondo_50', 'pl', 'tacticsmadeclear.store', 'v1', now(), now());

create function pg_temp.login(p_n int) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'b8000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated')::text, true);
$$;

select ok(not has_function_privilege('authenticated', 'public.newsletter_claim(uuid,integer)', 'execute'), 'clients cannot claim addresses');
select ok(not has_table_privilege('authenticated', 'public.newsletter_recipients', 'select'), 'clients cannot read addresses');
select pg_temp.login(2);
select throws_ok($$ select public.admin_newsletter_create('s', 'b', 'ebook_rondo_50', 'pl') $$, '42501', null, 'a user sends nothing');

select pg_temp.login(1);
select is(public.admin_newsletter_overview() -> 'groups' -> 0 ->> 'ok', '2', 'two may receive');
select is(public.admin_newsletter_overview() -> 'groups' -> 0 ->> 'excluded', '2', 'two are left out');
select throws_ok($$ select public.admin_newsletter_create('s', 'b', 'ebook_rondo_50', 'en') $$, 'P0002', null, 'an empty group sends nothing');
select lives_ok($$ select public.admin_newsletter_create('Hello', 'Body', 'ebook_rondo_50', 'pl') $$, 'message stored');
select throws_ok($$ select public.admin_newsletter_create('Hello', 'Body', 'ebook_rondo_50', 'pl') $$, '23505', null, 'a second click does not send again');
select is((select count(*)::int from public.newsletter_recipients), 2, 'only confirmed addresses');

update public.subscribers set unsubscribed_at = now() where email = 'b@sub.test';
select is(public.newsletter_claim((select id from public.newsletters), 100), array['a@sub.test'], 'consent checked again at sending');
select is(public.newsletter_claim((select id from public.newsletters), 100), '{}'::text[], 'claimed once only');
select is(public.newsletter_result((select id from public.newsletters), '{}', '{}', array['a@sub.test']), 0, 'nothing left');
select ok((select unsubscribed_at is not null from public.subscribers where email = 'a@sub.test'), 'an unsubscribe in Postmark is kept here');

select * from finish();
rollback;
