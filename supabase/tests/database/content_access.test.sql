-- Content library access (Rondopedia / Throwinpedia), task C2-2.
-- Runs against a local database only: `pnpm test:db`.

begin;
create extension if not exists pgtap with schema extensions;

select plan(41);

-- ---------------------------------------------------------------------------
-- Fixtures
--   free:     signed in, no entitlement
--   rondo:    rondo_premium active
--   pass:     pass active
--   pastdue:  throwin_premium past_due (grace while Stripe retries)
--   canceled: rondo_premium canceled
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role) values
  ('c0000000-0000-0000-0000-000000000001', 'free@content.test',     'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-000000000002', 'rondo@content.test',    'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-000000000003', 'pass@content.test',     'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-000000000004', 'pastdue@content.test',  'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-000000000005', 'canceled@content.test', 'authenticated', 'authenticated');

insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@content.test'
  on conflict (id) do nothing;

insert into public.entitlements (user_id, product, status, stripe_subscription_id, stripe_price_id, current_period_end) values
  ('c0000000-0000-0000-0000-000000000002', 'rondo_premium',   'active',   'sub_rondo',    'price_r', now() + interval '20 days'),
  ('c0000000-0000-0000-0000-000000000003', 'pass',            'active',   'sub_pass',     'price_p', now() + interval '20 days'),
  ('c0000000-0000-0000-0000-000000000004', 'throwin_premium', 'past_due', 'sub_pastdue',  'price_t', now() + interval '1 day'),
  ('c0000000-0000-0000-0000-000000000005', 'rondo_premium',   'canceled', 'sub_canceled', 'price_r', now() - interval '1 day');

insert into public.drills (id, code, library, status, access, main_goal) values
  ('d0000000-0000-0000-0000-000000000001', 'R-001', 'rondo',   'ready', 'free',    'possession'),
  ('d0000000-0000-0000-0000-000000000002', 'R-002', 'rondo',   'ready', 'premium', 'beat_press'),
  ('d0000000-0000-0000-0000-000000000003', 'R-003', 'rondo',   'draft', 'free',    'possession'),
  ('d0000000-0000-0000-0000-000000000011', 'A-001', 'throwin', 'ready', 'free',    'chance_shot'),
  ('d0000000-0000-0000-0000-000000000012', 'A-002', 'throwin', 'ready', 'premium', 'possession');

insert into public.drill_translations (drill_id, locale, slug, title, summary, is_complete)
  select id, 'pl', lower(code), code, 'Zajawka ' || code, true from public.drills;
insert into public.drill_contents (drill_id, locale, description)
  select id, 'pl', 'Pełna treść ' || code from public.drills;
insert into public.drill_assets (drill_id, board_document)
  select id, '{"version":1}'::jsonb from public.drills;
insert into public.drill_editorial (drill_id, notes)
  select id, 'notatka' from public.drills;
insert into public.subscribers (email, list, source_site, consent_version) values
  ('reader@content.test', 'newsletter_rondo', 'rondopedia.com', '2026-12-v1');

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.has_library_access(text)', 'execute'),
  'anon cannot call has_library_access');
select ok(has_function_privilege('authenticated', 'public.has_library_access(text)', 'execute'),
  'signed-in users can call has_library_access');
select ok(not has_function_privilege('authenticated', 'public.assert_dictionary_codes(text, text[])', 'execute'),
  'clients cannot call assert_dictionary_codes');
select ok(not has_table_privilege('anon', 'public.drills', 'insert'), 'anon cannot insert drills');
select ok(not has_table_privilege('authenticated', 'public.drill_contents', 'update'), 'users cannot edit drill contents');
select ok(not has_table_privilege('authenticated', 'public.drills', 'truncate'), 'users cannot truncate drills');
select ok(not has_table_privilege('authenticated', 'public.entitlements', 'insert'), 'users cannot insert entitlements');
select ok(not has_table_privilege('anon', 'public.saved_drills', 'select'), 'anon has no access to saved drills');
select ok(not has_table_privilege('authenticated', 'public.drill_editorial', 'select'), 'editorial notes are service_role only');
select ok(not has_table_privilege('authenticated', 'public.subscribers', 'select'), 'subscribers are service_role only');

-- Dictionaries are enforced on write
select throws_ok(
  $$insert into public.drills (code, library, main_goal) values ('R-099', 'rondo', 'no_such_goal')$$,
  '22023', null, 'unknown dictionary code is rejected');
select throws_ok(
  $$insert into public.drills (code, library, main_goal) values ('A-099', 'rondo', 'possession')$$,
  '23514', null, 'code prefix must match the library');

-- ---------------------------------------------------------------------------
-- Visitor (anon)
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is((select count(*)::int from public.drills), 4, 'anon sees the 4 published drills, not the draft');
select is((select count(*)::int from public.drill_translations), 4, 'anon sees teasers of free and Premium drills');
select is((select array_agg(d.code order by d.code) from public.drill_contents c join public.drills d on d.id = c.drill_id),
  array['A-001', 'R-001'], 'anon reads full content of free drills only');
select is((select count(*)::int from public.drill_assets), 2, 'anon reads diagrams of free drills only');
select is((select count(*)::int from public.dictionary_terms where list = 'zone'), 5, 'anon reads dictionaries');
select throws_ok($$select public.has_library_access('rondo')$$, '42501', null, 'anon cannot call has_library_access');
select throws_ok($$select * from public.drill_editorial$$, '42501', null, 'anon cannot read editorial notes');
select throws_ok($$select * from public.subscribers$$, '42501', null, 'anon cannot read subscribers');
reset role;

-- ---------------------------------------------------------------------------
-- Signed in, no Premium
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.drill_contents), 2, 'free account reads only free contents');
select is((select count(*)::int from public.drill_assets), 2, 'free account reads only free diagrams');
select ok(not public.has_library_access('rondo'), 'free account has no rondo access');
select is((select count(*)::int from public.entitlements), 0, 'free account sees no entitlements');
select throws_ok(
  $$insert into public.entitlements (user_id, product, status, stripe_subscription_id, stripe_price_id)
    values ('c0000000-0000-0000-0000-000000000001', 'pass', 'active', 'sub_fake', 'price_fake')$$,
  '42501', null, 'a user cannot grant themselves Premium');

-- Saved drills and plans: own only, 3 plans per library on Free
select lives_ok($$insert into public.saved_drills (user_id, drill_id)
  values ('c0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000001')$$, 'save a drill');
select throws_ok($$insert into public.saved_drills (user_id, drill_id)
  values ('c0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'cannot save a drill for someone else');
select lives_ok($$insert into public.training_plans (user_id, library, kind, name) values
  ('c0000000-0000-0000-0000-000000000001', 'rondo', 'session', 'P1'),
  ('c0000000-0000-0000-0000-000000000001', 'rondo', 'session', 'P2'),
  ('c0000000-0000-0000-0000-000000000001', 'rondo', 'session', 'P3')$$, 'free account creates 3 rondo plans');
select throws_ok($$insert into public.training_plans (user_id, library, kind, name)
  values ('c0000000-0000-0000-0000-000000000001', 'rondo', 'session', 'P4')$$,
  'P0001', 'plan_limit_reached', '4th rondo plan on Free is refused');
select lives_ok($$insert into public.training_plans (user_id, library, kind, name)
  values ('c0000000-0000-0000-0000-000000000001', 'throwin', 'match', 'M1')$$, 'the limit is per library');
reset role;

-- ---------------------------------------------------------------------------
-- rondo_premium
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is((select array_agg(d.code order by d.code) from public.drill_contents c join public.drills d on d.id = c.drill_id),
  array['A-001', 'R-001', 'R-002'], 'rondo_premium reads Premium rondos, not Premium throw-ins');
select is((select count(*)::int from public.saved_drills), 0, 'users do not see other users'' saved drills');
select is((select count(*)::int from public.training_plans), 0, 'users do not see other users'' plans');
select lives_ok($$insert into public.training_plans (user_id, library, kind, name) values
  ('c0000000-0000-0000-0000-000000000002', 'rondo', 'session', 'P1'),
  ('c0000000-0000-0000-0000-000000000002', 'rondo', 'session', 'P2'),
  ('c0000000-0000-0000-0000-000000000002', 'rondo', 'session', 'P3'),
  ('c0000000-0000-0000-0000-000000000002', 'rondo', 'session', 'P4')$$, 'Premium has no plan limit in its library');
reset role;

-- ---------------------------------------------------------------------------
-- pass, past_due, canceled
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.drill_contents), 4, 'pass reads Premium of both libraries');
select is((select count(*)::int from public.drill_assets), 4, 'pass reads all diagrams');
select is((select count(*)::int from public.entitlements), 1, 'users see their own entitlement');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000004","role":"authenticated"}';
select is((select array_agg(d.code order by d.code) from public.drill_contents c join public.drills d on d.id = c.drill_id),
  array['A-001', 'A-002', 'R-001'], 'past_due keeps access while Stripe retries the payment');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000005","role":"authenticated"}';
select is((select count(*)::int from public.drill_contents), 2, 'canceled subscription reads only free contents');
select ok(not public.has_library_access('rondo'), 'canceled subscription has no rondo access');
reset role;

-- Draft and unfinished translations stay hidden for everyone with Premium too
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.drills where code = 'R-003'), 0, 'drafts are invisible even with pass');
reset role;

select * from finish();
rollback;
