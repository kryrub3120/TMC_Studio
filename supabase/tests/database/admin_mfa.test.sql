-- TMC Admin second sign-in step and change log. Local database only: `pnpm test:db`.
begin;
create extension if not exists pgtap with schema extensions;

select plan(31);

insert into auth.users (id, email, aud, role, email_confirmed_at) values
  ('f1000000-0000-0000-0000-000000000001', 'owner@mfa.test',    'authenticated', 'authenticated', now()),
  ('f1000000-0000-0000-0000-000000000002', 'editor@mfa.test',   'authenticated', 'authenticated', now()),
  ('f1000000-0000-0000-0000-000000000003', 'outsider@mfa.test', 'authenticated', 'authenticated', now());
delete from public.admin_owners;
insert into public.admin_owners (user_id) values ('f1000000-0000-0000-0000-000000000001');
insert into public.admin_library_roles (user_id, library, role)
  values ('f1000000-0000-0000-0000-000000000002', 'rondo', 'editor');

create function pg_temp.login(p_n int, p_aal text default 'aal1') returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object(
    'sub', 'f1000000-0000-0000-0000-00000000000' || p_n, 'role', 'authenticated', 'aal', p_aal)::text, true);
$$;
create function pg_temp.factor(p_n int, p_status text) returns void language sql as $$
  insert into auth.mfa_factors (id, user_id, friendly_name, factor_type, status, created_at, updated_at, secret)
  values (('f2000000-0000-0000-0000-00000000000' || p_n)::uuid,
          ('f1000000-0000-0000-0000-00000000000' || p_n)::uuid,
          'phone', 'totp', p_status::auth.factor_status, now(), now(), 'x');
$$;

select ok(not has_function_privilege('authenticated', 'public.admin_mfa_ok()', 'execute'), 'mfa check is internal');
select ok(not has_function_privilege('authenticated', 'public.admin_is_member()', 'execute'), 'membership check is internal');
select ok(not has_function_privilege('anon', 'public.admin_sync_security_log()', 'execute'), 'anon cannot sync the log');
select ok(not has_table_privilege('authenticated', 'public.admin_audit_log', 'select'), 'clients cannot read the log');
select ok(not has_table_privilege('service_role', 'public.admin_audit_log', 'insert'), 'server cannot forge entries');

-- Before the owner turns the code on: nothing changes.
select pg_temp.login(1);
select is(public.admin_access() ->> 'owner', 'true', 'owner without a factor keeps access');
select is(public.admin_access() ->> 'mfa', null, 'no code asked');
select pg_temp.factor(1, 'unverified');
select is(public.admin_access() ->> 'owner', 'true', 'an unfinished enrolment changes nothing');
select pg_temp.login(2);
select is(public.admin_access() ->> 'kinds', '["rondo"]', 'editor works before the requirement');

-- Owner turns it on.
update auth.mfa_factors set status = 'verified' where user_id = 'f1000000-0000-0000-0000-000000000001';

select pg_temp.login(1);
select is(public.admin_access() ->> 'mfa', 'verify', 'owner at aal1 must enter the code');
select is(public.admin_access() ->> 'owner', 'false', 'and is not owner yet');
select throws_ok($$ select public.admin_list_drafts() $$, '42501', null, 'list refused at aal1');
select throws_ok($$ select public.admin_list_publications() $$, '42501', null, 'publications refused at aal1');
select throws_ok($$ select public.admin_begin_publish('x', 1) $$, '42501', null, 'publishing refused at aal1');

select pg_temp.login(2);
select is(public.admin_access() ->> 'mfa', 'enroll', 'team member must turn the code on');
select throws_ok($$ select public.admin_list_drafts() $$, '42501', null, 'editor list refused at aal1');
select throws_ok($$ select public.admin_save_draft('{}'::jsonb) $$, '42501', null, 'editor save refused at aal1');
select pg_temp.login(2, 'aal2');
select is(public.admin_access() ->> 'kinds', '["rondo"]', 'editor at aal2 works again');

select pg_temp.login(3);
select is(public.admin_access() ->> 'mfa', null, 'outsiders learn nothing about the code');
select throws_ok($$ select public.admin_sync_security_log() $$, '42501', null, 'outsider cannot write the log');

select pg_temp.login(1, 'aal2');
select is(public.admin_access() ->> 'owner', 'true', 'owner at aal2 has access');
select lives_ok($$ select public.admin_list_drafts() $$, 'owner lists at aal2');

-- Change log.
select public.admin_sync_security_log();
select public.admin_sync_security_log();
select is((select count(*)::int from public.admin_audit_log where action = 'mfa_added'), 1, 'device logged once');
delete from auth.mfa_factors where user_id = 'f1000000-0000-0000-0000-000000000001';
select public.admin_sync_security_log();
select public.admin_sync_security_log();
select is((select count(*)::int from public.admin_audit_log where action = 'mfa_removed'), 1, 'removal logged once');

insert into public.admin_drafts (id, kind, author_id, revision)
  values ('mfa-draft', 'rondo', 'f1000000-0000-0000-0000-000000000001', 1);
insert into public.admin_publications (draft_id, code) values ('mfa-draft', 'R-899');
select set_config('request.jwt.claims', '', true);
set local role service_role;
update public.admin_publications set status = 'published', revision = 1, changed_at = clock_timestamp()
  where draft_id = 'mfa-draft';
update public.admin_publications set status = 'hidden', changed_at = clock_timestamp()
  where draft_id = 'mfa-draft';
reset role;
select is((select actor_id::text from public.admin_audit_log where action = 'drill_published' and target = 'R-899'),
  'f1000000-0000-0000-0000-000000000001', 'publishing is logged with the owner');
select is((select count(*)::int from public.admin_audit_log where action = 'drill_hidden'), 1, 'taking down is logged');

select throws_ok($$ update public.admin_audit_log set action = 'x' $$, '42501', null, 'log cannot be edited');
select throws_ok($$ delete from public.admin_audit_log $$, '42501', null, 'log cannot be deleted');
select throws_ok($$ truncate public.admin_audit_log $$, '42501', null, 'log cannot be truncated');
select lives_ok($$ delete from auth.users where id = 'f1000000-0000-0000-0000-000000000003' $$, 'accounts can still be deleted');
select ok((select count(*) from public.admin_audit_log) >= 4, 'log kept');

select * from finish();
rollback;
