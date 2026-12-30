-- TMC Admin private drafts, roles and RPC contract (AC21 / P0).
-- Runs against a local database only: `pnpm test:db`.
-- Synthetic fixtures only; everything is rolled back at the end.

begin;
create extension if not exists pgtap with schema extensions;

select plan(124);
select set_config('admin_test.drills_before', (select count(*)::text from public.drills), true);

-- ---------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role) values
  ('e1000000-0000-0000-0000-000000000001', 'owner@admin.test',          'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000002', 'editor-rondo@admin.test',   'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000003', 'editor-throwin@admin.test', 'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000004', 'publisher@admin.test',      'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000005', 'outsider@admin.test',       'authenticated', 'authenticated'),
  ('e1000000-0000-0000-0000-000000000006', 'editor-rondo2@admin.test',  'authenticated', 'authenticated');

update auth.users set email_confirmed_at=now() where id='e1000000-0000-0000-0000-000000000001';
insert into public.profiles (id, email)
  select id, email from auth.users where email like '%@admin.test'
  on conflict (id) do nothing;

-- Operator bootstrap (synthetic UUIDs, no emails in the repository).
insert into public.admin_owners (user_id)
  values ('e1000000-0000-0000-0000-000000000001');

insert into public.admin_library_roles (user_id, library, role) values
  ('e1000000-0000-0000-0000-000000000002', 'rondo',   'editor'),
  ('e1000000-0000-0000-0000-000000000003', 'throwin', 'editor'),
  ('e1000000-0000-0000-0000-000000000004', 'rondo',   'publisher'),
  ('e1000000-0000-0000-0000-000000000006', 'rondo',   'editor');

-- Base Draft from apps/admin/src/types.ts (revision 0 = new draft).
select set_config('admin_test.draft', '{
  "id":"local-rondo-1",
  "kind":"rondo",
  "revision":0,
  "title":"Passing square",
  "description":"Short description",
  "players":"4v2",
  "zone":"middle third",
  "steps":["Step 1"],
  "coaching":["Scan"],
  "mistakes":["Heavy touch"],
  "easier":["Bigger box"],
  "harder":["One touch"],
  "variants":["6v2"],
  "access":"free",
  "projectId":null,
  "board":null
}'::text, true);

-- ---------------------------------------------------------------------------
-- Privileges, RLS and hardening
-- ---------------------------------------------------------------------------
select ok(not has_function_privilege('anon', 'public.admin_access()', 'execute'),
  'anon cannot execute admin_access');
select ok(not has_function_privilege('anon', 'public.admin_list_drafts()', 'execute'),
  'anon cannot execute admin_list_drafts');
select ok(not has_function_privilege('anon', 'public.admin_save_draft(jsonb)', 'execute'),
  'anon cannot execute admin_save_draft');
select ok(has_function_privilege('authenticated', 'public.admin_access()', 'execute'),
  'authenticated can execute admin_access');
select ok(has_function_privilege('authenticated', 'public.admin_list_drafts()', 'execute'),
  'authenticated can execute admin_list_drafts');
select ok(has_function_privilege('authenticated', 'public.admin_save_draft(jsonb)', 'execute'),
  'authenticated can execute admin_save_draft');
select ok(not has_function_privilege('authenticated', 'public.admin_validate_draft(jsonb)', 'execute'),
  'clients cannot execute admin_validate_draft');
select ok(not has_function_privilege('authenticated', 'public.admin_validate_translations(jsonb)', 'execute'),
  'clients cannot execute admin_validate_translations');
select ok(not has_function_privilege('authenticated', 'public.admin_validate_board(jsonb)', 'execute'),
  'clients cannot execute admin_validate_board');
select ok(not has_function_privilege('authenticated', 'public.admin_is_owner()', 'execute'),
  'clients cannot execute admin_is_owner');
select ok(not has_function_privilege('authenticated', 'public.admin_has_role(text)', 'execute'),
  'clients cannot execute admin_has_role');
select ok(not has_function_privilege('authenticated', 'public.admin_has_any_role()', 'execute'),
  'clients cannot execute admin_has_any_role');
select ok(not has_table_privilege('anon', 'public.admin_drafts', 'select'),
  'anon cannot read admin_drafts');
select ok(not has_table_privilege('authenticated', 'public.admin_drafts', 'select'),
  'authenticated cannot read admin_drafts directly');
select ok(not has_table_privilege('authenticated', 'public.admin_drafts', 'insert'),
  'authenticated cannot insert admin_drafts directly');
select ok(not has_table_privilege('authenticated', 'public.admin_owners', 'insert'),
  'authenticated cannot insert admin_owners');
select ok(not has_table_privilege('authenticated', 'public.admin_library_roles', 'insert'),
  'authenticated cannot insert admin_library_roles');
select ok(not has_table_privilege('authenticated', 'public.drills', 'insert'),
  'authenticated still cannot write public.drills');
select is(
  (select count(*)::int
   from pg_proc p
   where p.oid in (
       'public.admin_access()'::regprocedure,
       'public.admin_list_drafts()'::regprocedure,
       'public.admin_save_draft(jsonb)'::regprocedure
     )
     and p.prosecdef
     and exists (
       select 1 from unnest(p.proconfig) as config
       where config like 'search_path=%'
     )),
  3,
  'admin RPCs are SECURITY DEFINER with pinned search_path');
select ok(
  exists (
    select 1
    from pg_constraint c
    where c.conrelid = 'public.admin_owners'::regclass
      and c.confrelid = 'auth.users'::regclass
      and c.contype = 'f'
  ),
  'admin_owners.user_id references an existing auth.users UUID');
select is(
  (select count(*)::int
   from pg_class c
   where c.oid in (
       'public.admin_owners'::regclass,
       'public.admin_library_roles'::regclass,
       'public.admin_drafts'::regclass
     )
     and c.relrowsecurity),
  3,
  'admin tables have RLS enabled');

-- ---------------------------------------------------------------------------
-- Anon: no RPC and no private table access
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.admin_access() $$, '42501', null,
  'anon cannot call admin_access');
select throws_ok($$ select public.admin_list_drafts() $$, '42501', null,
  'anon cannot call admin_list_drafts');
select throws_ok($$ select public.admin_save_draft('{}'::jsonb) $$, '42501', null,
  'anon cannot call admin_save_draft');
select throws_ok($$ select * from public.admin_drafts $$, '42501', null,
  'anon cannot read admin_drafts');
reset role;

-- ---------------------------------------------------------------------------
-- Signed in without any role
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000005","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":[]}'::jsonb,
  'unauthorized user gets owner=false and no kinds');
select throws_ok($$ select public.admin_list_drafts() $$, '42501', null,
  'unauthorized user cannot list drafts');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.draft')::jsonb) $$,
  '42501', null, 'unauthorized user cannot save a draft');
select throws_ok($$ select * from public.admin_drafts $$, '42501', null,
  'authenticated user cannot read admin_drafts directly');
select throws_ok($$ insert into public.admin_owners (user_id)
  values ('e1000000-0000-0000-0000-000000000005') $$,
  '42501', null, 'user cannot make themselves owner');
select throws_ok($$ insert into public.admin_library_roles (user_id, library, role)
  values ('e1000000-0000-0000-0000-000000000005', 'rondo', 'editor') $$,
  '42501', null, 'user cannot grant themselves a library role');
reset role;

-- ---------------------------------------------------------------------------
-- Editor in rondo: own drafts, revisions, validation
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is(public.admin_access(), '{"owner":false,"kinds":["rondo"]}'::jsonb,
  'editor sees only the rondo kind');
select is(public.admin_list_drafts(), '[]'::jsonb,
  'editor starts with an empty draft list');
select is(
  public.admin_save_draft(current_setting('admin_test.draft')::jsonb),
  current_setting('admin_test.draft')::jsonb || '{"revision":1}'::jsonb,
  'editor saves a new local-id draft and gets the complete Draft at revision 1');
select is(jsonb_array_length(public.admin_list_drafts()), 1,
  'editor sees exactly their own draft');
select is(
  public.admin_save_draft(
    jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '1')
      || '{"title":"Passing square v2"}'::jsonb
  )->>'revision',
  '2',
  'editor updates with the stored revision and gets revision 2');
select is(public.admin_list_drafts()->0->>'title', 'Passing square v2',
  'editor sees the updated draft title');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '1')
     ) $$,
  '40001', 'conflict', 'editor stale revision is rejected with conflict');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"new-revision-1"')
         || '{"revision":1}'::jsonb
     ) $$,
  '40001', 'conflict', 'new draft with non-zero revision is a conflict');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-throwin-denied"')
         || '{"kind":"throwin"}'::jsonb
     ) $$,
  '42501', null, 'editor in rondo cannot create a throwin draft');


-- Validation of id, kind and Draft shape.
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '""')
     ) $$,
  '22023', null, 'empty draft id is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-kind-bad"')
         || '{"kind":"other"}'::jsonb
     ) $$,
  '22023', null, 'unknown draft kind is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '-1')
     ) $$,
  '22023', null, 'negative revision is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-access-bad"')
         || '{"access":"gold"}'::jsonb
     ) $$,
  '22023', null, 'unknown access level is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       current_setting('admin_test.draft')::jsonb - 'board'
     ) $$,
  '22023', null, 'missing board field is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{projectId}', '123')
     ) $$,
  '22023', null, 'non-string projectId is rejected');


-- Diagram: valid BoardDocument round-trips; broken diagrams are rejected.
select set_config('admin_test.board', jsonb_build_object(
  'version', '1.0.0',
  'name', 'Synthetic board',
  'createdAt', '2026-01-01T00:00:00.000Z',
  'updatedAt', '2026-01-01T00:00:00.000Z',
  'currentStepIndex', 0,
  'steps', jsonb_build_array(jsonb_build_object(
    'id', 'step-1',
    'name', 'Setup',
    'duration', 0,
    'elements', jsonb_build_array(jsonb_build_object(
      'id', 'player-1',
      'type', 'player',
      'team', 'home',
      'position', jsonb_build_object('x', 10, 'y', 20)
    ))
  )),
  'pitchConfig', jsonb_build_object(
    'width', 1050, 'height', 680, 'padding', 40, 'gridSize', 10
  )
)::text, true);

select is(
  public.admin_save_draft(
    jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-board-1"')
      || jsonb_build_object('board', current_setting('admin_test.board')::jsonb)
  )->'board'->'steps'->0->'elements'->0->>'id',
  'player-1',
  'valid diagram is accepted and returned');
select is(
  (select count(*)::int
   from jsonb_array_elements(public.admin_list_drafts()) e
   where e->>'id' = 'local-board-1'
     and e->'board'->'steps'->0->'elements'->0->>'id' = 'player-1'),
  1,
  'diagram draft appears in editor list');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-board-empty"')
         || jsonb_build_object('board', jsonb_build_object(
              'version', '1.0.0',
              'name', 'Bad',
              'pitchConfig', jsonb_build_object('width', 1050, 'height', 680),
              'steps', '[]'::jsonb))
     ) $$,
  '22023', null, 'empty diagram steps are rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-board-pitch"')
         || jsonb_build_object('board', jsonb_build_object(
              'version', '1.0.0',
              'name', 'Bad',
              'steps', jsonb_build_array(
                jsonb_build_object('id', 's1', 'elements', '[]'::jsonb))))
     ) $$,
  '22023', null, 'diagram without pitchConfig is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-board-step"')
         || jsonb_build_object('board', jsonb_build_object(
              'version', '1.0.0',
              'name', 'Bad',
              'pitchConfig', jsonb_build_object('width', 1050, 'height', 680),
              'steps', jsonb_build_array(jsonb_build_object('id', 's1'))))
     ) $$,
  '22023', null, 'diagram step without elements is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-board-element"')
         || jsonb_build_object('board', jsonb_build_object(
              'version', '1.0.0',
              'name', 'Bad',
              'pitchConfig', jsonb_build_object('width', 1050, 'height', 680),
              'steps', jsonb_build_array(jsonb_build_object(
                'id', 's1',
                'elements', jsonb_build_array(jsonb_build_object(
                  'id', 'e1',
                  'type', 'player',
                  'position', jsonb_build_object('x', 'left', 'y', 0)))))))
     ) $$,
  '22023', null, 'diagram element with non-numeric position is rejected');


-- Limits: title length, list size, list item length, board steps.
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{title}',
         to_jsonb(repeat('x', 501)))
     ) $$,
  '22023', null, 'title longer than 500 characters is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-list-many"', false)
         || jsonb_build_object('steps',
              (select jsonb_agg(to_jsonb('x'::text)) from generate_series(1, 201)))
     ) $$,
  '22023', null, 'more than 200 list items is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-list-long"', false)
         || jsonb_build_object('steps', jsonb_build_array(repeat('x', 8001)))
     ) $$,
  '22023', null, 'list item longer than 8000 characters is rejected');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"bad-board-many"', false)
         || jsonb_build_object('board', jsonb_build_object(
              'version', '1.0.0',
              'name', 'Many steps',
              'pitchConfig', jsonb_build_object('width', 1050, 'height', 680),
              'steps', (select jsonb_agg(
                          jsonb_build_object('id', 's' || n::text, 'elements', '[]'::jsonb))
                        from generate_series(1, 501) n)))
     ) $$,
  '22023', null, 'diagram with more than 500 steps is rejected');

-- ---------------------------------------------------------------------------
-- Isolation: another editor and a publisher cannot see/modify the draft
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000006","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":["rondo"]}'::jsonb,
  'second rondo editor has rondo kind');
select is(public.admin_list_drafts(), '[]'::jsonb,
  'second editor does not see another editor draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '2')
         || '{"title":"Hijacked"}'::jsonb
     ) $$,
  '42501', null, 'second editor cannot update another editor draft');
select throws_ok(
  $$ select public.admin_save_draft(
       current_setting('admin_test.draft')::jsonb
     ) $$,
  '42501', null, 'second editor cannot overwrite another draft with revision 0');

set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000004","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":["rondo"]}'::jsonb,
  'publisher sees the rondo kind');
select is(public.admin_list_drafts(), '[]'::jsonb,
  'publisher does not see an unshared editor draft');
select is(
  public.admin_save_draft(
    jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"publisher-rondo-1"')
  )->>'revision',
  '1',
  'publisher can create their own rondo draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '2')
     ) $$,
  '42501', null, 'publisher cannot edit another author draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"publisher-throwin-denied"')
         || '{"kind":"throwin"}'::jsonb
     ) $$,
  '42501', null, 'rondo publisher cannot create a throwin draft');

set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":["throwin"]}'::jsonb,
  'throwin editor sees only the throwin kind');
select is(
  public.admin_save_draft(
    jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-throwin-1"')
      || '{"kind":"throwin"}'::jsonb
  )->>'revision',
  '1',
  'throwin editor creates a throwin draft');
select is(
  (select jsonb_agg(e->>'id')
   from jsonb_array_elements(public.admin_list_drafts()) e),
  '["local-throwin-1"]'::jsonb,
  'throwin editor sees only their own throwin draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '2')
     ) $$,
  '42501', null, 'throwin editor cannot save a rondo draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"throwin-editor-rondo-denied"')
     ) $$,
  '42501', null, 'throwin editor cannot create a rondo draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-throwin-1"')
         || '{"kind":"rondo"}'::jsonb
     ) $$,
  '42501', null, 'throwin editor cannot move a draft to rondo');



-- ---------------------------------------------------------------------------
-- Owner: global visibility and edit, author protection
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(public.admin_access(), '{"owner":true,"kinds":["rondo","throwin","defence"]}'::jsonb,
  'owner has global access to all three libraries');
select is(jsonb_array_length(public.admin_list_drafts()), 4,
  'owner sees drafts from both libraries and all authors');
select is(
  (select count(*)::int
   from jsonb_array_elements(public.admin_list_drafts()) e
   where e->>'id' = 'local-throwin-1'),
  1,
  'owner sees a throwin editor draft');
select is(
  public.admin_save_draft(
    jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '2')
      || '{"title":"Owner edit"}'::jsonb
  )->>'revision',
  '3',
  'owner can update a draft authored by an editor');
reset role;
select is(
  (select author_id::text from public.admin_drafts where id = 'local-rondo-1'),
  'e1000000-0000-0000-0000-000000000002',
  'owner edit does not change the draft author');
select throws_ok(
  $$ update public.admin_drafts
     set author_id = 'e1000000-0000-0000-0000-000000000006'
     where id = 'local-rondo-1' $$,
  '22023', null, 'draft author cannot be changed by a direct update');
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '3')
         || '{"kind":"throwin"}'::jsonb
     ) $$,
  '22023', null, 'owner cannot change the draft kind');
reset role;
select is(
  (select kind || ':' || revision::text from public.admin_drafts where id = 'local-rondo-1'),
  'rondo:3',
  'failed kind/author changes leave the draft intact');


-- ---------------------------------------------------------------------------
-- Revocation: the same session loses access immediately, draft stays
-- ---------------------------------------------------------------------------
update public.admin_library_roles
set revoked_at = now()
where user_id = 'e1000000-0000-0000-0000-000000000002'
  and library = 'rondo'
  and revoked_at is null;

set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":[]}'::jsonb,
  'revoked editor has no kinds');
select throws_ok($$ select public.admin_list_drafts() $$, '42501', null,
  'revoked editor cannot list drafts');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{revision}', '3')
         || '{"title":"After revoke"}'::jsonb
     ) $$,
  '42501', null, 'revoked editor cannot update their former draft');
select throws_ok(
  $$ select public.admin_save_draft(
       jsonb_set(current_setting('admin_test.draft')::jsonb, '{id}', '"local-rondo-2"')
     ) $$,
  '42501', null, 'revoked editor cannot create a new draft');
reset role;
select is(
  (select title || ':' || revision::text from public.admin_drafts where id = 'local-rondo-1'),
  'Owner edit:3',
  'draft remains with the library after the author role is revoked');
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(
  (select count(*)::int
   from jsonb_array_elements(public.admin_list_drafts()) e
   where e->>'id' = 'local-rondo-1'),
  1,
  'owner still sees the revoked author draft');
reset role;

-- ---------------------------------------------------------------------------
-- Defence: independent permissions and metadata survive both insert and update.
insert into public.admin_library_roles (user_id, library, role)
  values ('e1000000-0000-0000-0000-000000000005', 'defence', 'editor');
select set_config('admin_test.defence', (current_setting('admin_test.draft')::jsonb ||
  '{"kind":"defence","id":"defence-1","phase":"high","unit":"team","goal":"cover","age":"senior","level":"advanced"}'::jsonb)::text, true);
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000005","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":["defence"]}'::jsonb, 'defence-only role');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.draft')::jsonb) $$,
  '42501', null, 'defence editor cannot write rondos');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.defence')::jsonb || '{"phase":"team"}') $$,
  '22023', null, 'reject a code from a different dictionary');
select is(public.admin_save_draft(current_setting('admin_test.defence')::jsonb)->>'phase', 'high', 'save defence');
select is(public.admin_save_draft(current_setting('admin_test.defence')::jsonb ||
  '{"revision":1,"phase":"low","unit":"back_line","goal":"win_ball","age":"u16_u19","level":"intermediate"}')->>'revision', '2', 'update defence');
select ok(public.admin_list_drafts() @> '[{"kind":"defence","phase":"low","unit":"back_line","goal":"win_ball","age":"u16_u19","level":"intermediate"}]'::jsonb,
  'defence details restored');
reset role;

-- Publishing: full rondo/throw-in fields, permanent codes, owner only.
select set_config('admin_test.full', (current_setting('admin_test.draft')::jsonb ||
  '{"id":"publish-rondo","goal":"possession","age":"senior","level":"advanced","format":"4v2","rondoType":"classic","positional":"both","fieldShape":"square"}'::jsonb)::text, true);
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(public.admin_save_draft(current_setting('admin_test.full')::jsonb),
  current_setting('admin_test.full')::jsonb || '{"revision":1}'::jsonb, 'rondo fields are saved');
select ok(public.admin_list_drafts() @> '[{"id":"publish-rondo","rondoType":"classic","format":"4v2","goal":"possession"}]'::jsonb,
  'rondo fields are listed');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.full')::jsonb || '{"revision":1,"goal":"win_ball"}') $$,
  '22023', null, 'a rondo rejects a defending goal');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.full')::jsonb || '{"revision":1,"side":"left"}') $$,
  '22023', null, 'a rondo rejects a throw-in field');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.full')::jsonb || '{"revision":1,"phase":"high"}') $$,
  '22023', null, 'a rondo rejects a defending phase');
select is(public.admin_save_draft(current_setting('admin_test.draft')::jsonb ||
  '{"id":"publish-throwin","kind":"throwin","zone":"high","side":"left","solutionType":"overload","throwDirection":"forward","goal":"territory"}')->>'solutionType',
  'overload', 'throw-in fields are saved');
select is(public.admin_save_draft(current_setting('admin_test.draft')::jsonb ||
  '{"id":"translated","translations":{"en":{"title":"Square","steps":["Pass"]},"es":{"title":"Cuadrado"}}}')->'translations',
  '{"en":{"title":"Square","steps":["Pass"]},"es":{"title":"Cuadrado"}}'::jsonb, 'translations are saved and returned');
select ok(not (public.admin_save_draft(current_setting('admin_test.draft')::jsonb ||
  '{"id":"translated","revision":1,"translations":{}}') ? 'translations'), 'empty translations are left out');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.draft')::jsonb || '{"id":"bad","translations":{"de":{}}}') $$,
  '22023', null, 'an unknown language is rejected');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.draft')::jsonb || '{"id":"bad","translations":{"en":{"slug":"x"}}}') $$,
  '22023', null, 'an unknown field is rejected');
select throws_ok($$ select public.admin_save_draft(current_setting('admin_test.draft')::jsonb || '{"id":"bad","translations":{"en":{"steps":[1]}}}') $$,
  '22023', null, 'a list holds only texts');
select throws_ok($$ select public.admin_begin_publish('publish-rondo', 0) $$, '40001', 'conflict', 'a stale revision is not published');
select throws_ok($$ select public.admin_begin_publish('missing', 1) $$, 'P0002', null, 'a missing draft is not published');
select is(public.admin_list_publications(), '[]'::jsonb, 'failed attempts reserve no code');
select is(public.admin_begin_publish('publish-rondo', 1)->>'code', 'R-501', 'the first rondo gets R-501');
select is(public.admin_begin_publish('publish-rondo', 1)->>'code', 'R-501', 'the code is permanent');
select is(public.admin_begin_publish('publish-throwin', 1)->>'code', 'A-501', 'throw-ins have their own codes');
select is(public.admin_begin_publish('publish-rondo', 1)->'draft', current_setting('admin_test.full')::jsonb || '{"revision":1}'::jsonb,
  'the server gets the whole draft');
select is(public.admin_list_publications()->0,
  '{"draftId":"publish-throwin","code":"A-501","status":"reserved","revision":null,"slug":null}'::jsonb, 'owner sees publication state');
select throws_ok($$ select * from public.admin_publications $$, '42501', null, 'clients cannot read the table');
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000004","role":"authenticated"}';
select throws_ok($$ select public.admin_begin_publish('publisher-rondo-1', 1) $$, '42501', null, 'only the owner publishes');
select throws_ok($$ select public.admin_list_publications() $$, '42501', null, 'only the owner lists publications');
reset role;
insert into public.drills (library, code, main_goal) values ('defence', 'D-501', 'cover');
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(public.admin_begin_publish('defence-1', 2)->>'code', 'D-502', 'a code used by the library is skipped');
reset role;
delete from public.drills where code = 'D-501';
select ok(not has_function_privilege('anon', 'public.admin_begin_publish(text, integer)', 'execute'), 'anon cannot publish');
select ok(not has_function_privilege('anon', 'public.admin_list_publications()', 'execute'), 'anon cannot list publications');

-- Bootstrap integrity and public drills untouched
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.drills), current_setting('admin_test.drills_before')::int,
  'saving admin drafts never writes public.drills');
select is((select count(*)::int from public.admin_owners), 1,
  'bootstrap keeps one global owner');
select throws_ok(
  $$ insert into public.admin_owners (user_id)
     values ('e1000000-0000-0000-0000-000000000002') $$,
  '23505', null, 'a second global owner is rejected');
select throws_ok(
  $$ insert into public.admin_library_roles (user_id, library, role)
     values ('e1000000-0000-0000-0000-000000000099', 'rondo', 'editor') $$,
  '23503', null, 'a role requires an existing auth.users UUID');
select throws_ok(
  $$ insert into public.admin_library_roles (user_id, library, role)
     values ('e1000000-0000-0000-0000-000000000006', 'rondo', 'publisher') $$,
  '23505', null, 'only one active role per user and library');

update auth.users set email_confirmed_at=null where id='e1000000-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}';
select is(public.admin_access(), '{"owner":false,"kinds":[]}'::jsonb, 'unverified account has no owner rights');
reset role;
delete from auth.users where id='e1000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.admin_drafts where id='local-rondo-1' and author_id is null),1,'removal preserves editorial work');
select throws_ok($$update public.admin_drafts set author_id='e1000000-0000-0000-0000-000000000006' where id='local-rondo-1'$$,'22023',null,'orphaned draft cannot be claimed');
select * from finish();
rollback;
