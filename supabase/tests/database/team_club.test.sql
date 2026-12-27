-- Invitations into squads, shared Trash, proposals, live channels and the Club settings.
-- Runs against a local database only: `pnpm test:db`.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT no_plan();

CREATE FUNCTION pg_temp.u(i int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT ('5d000000-0000-0000-0000-'||lpad(i::text,12,'0'))::uuid $$;
CREATE FUNCTION pg_temp.login(i int) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('role','authenticated',true), set_config('request.jwt.claims', json_build_object('sub',pg_temp.u(i),'role','authenticated')::text, true)
$$;
CREATE FUNCTION pg_temp.server() RETURNS void LANGUAGE sql AS $$
  SELECT set_config('role','postgres',true), set_config('request.jwt.claims','',true)
$$;
-- What one person sees: squads / projects / players.
CREATE FUNCTION pg_temp.seen(i int) RETURNS text LANGUAGE plpgsql AS $$
DECLARE r text;
BEGIN
  PERFORM pg_temp.login(i);
  SELECT (SELECT count(*) FROM public.squads)||'/'||(SELECT count(*) FROM public.projects)||'/'||(SELECT count(*) FROM public.squad_players) INTO r;
  PERFORM pg_temp.server();
  RETURN r;
END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

INSERT INTO auth.users (id,email,aud,role) SELECT pg_temp.u(i), 't'||i||'@squads.test','authenticated','authenticated' FROM generate_series(1,30) i;
INSERT INTO public.profiles (id,email) SELECT id,email FROM auth.users WHERE email LIKE '%@squads.test' ON CONFLICT DO NOTHING;
UPDATE public.profiles SET subscription_tier='team' WHERE id IN (pg_temp.u(1), pg_temp.u(11));
UPDATE public.profiles SET subscription_tier='pro' WHERE id = pg_temp.u(20);
INSERT INTO public.organizations (id,name,owner_id) VALUES (pg_temp.u(100),'Team A',pg_temp.u(1)), (pg_temp.u(200),'Klub',pg_temp.u(11));
INSERT INTO public.admin_club_settings (organization_id,seat_limit,squad_limit,staff_limit,lineup_limit) VALUES (pg_temp.u(200),10,3,5,50);
INSERT INTO public.organization_members (organization_id,user_id,role) SELECT pg_temp.u(100), pg_temp.u(i), 'member' FROM generate_series(2,4) i;
INSERT INTO public.organization_members (organization_id,user_id,role)
  SELECT pg_temp.u(200), pg_temp.u(i), CASE i WHEN 12 THEN 'coordinator' ELSE 'member' END FROM generate_series(12,16) i;
INSERT INTO public.squads (id,name,lineup_names,organization_id) VALUES
  (pg_temp.u(501),'Seniorzy','{A,B}',pg_temp.u(100)), (pg_temp.u(601),'U15','{A,B}',pg_temp.u(200)), (pg_temp.u(602),'U17','{A,B}',pg_temp.u(200));
INSERT INTO public.squads (id,name,lineup_names,owner_id) VALUES (pg_temp.u(701),'Solo','{A,B}',pg_temp.u(20)), (pg_temp.u(702),'Free','{A,B}',pg_temp.u(21));
UPDATE public.organizations SET staff_only = true WHERE id = pg_temp.u(200);
DELETE FROM public.squad_staff;
UPDATE public.admin_club_settings SET staff_limit = 3;
INSERT INTO public.squad_staff VALUES (pg_temp.u(601),pg_temp.u(13)), (pg_temp.u(601),pg_temp.u(14)), (pg_temp.u(602),pg_temp.u(14)), (pg_temp.u(602),pg_temp.u(15));
INSERT INTO public.projects (id,user_id,name,organization_id,squad_id,document) VALUES
 (pg_temp.u(901),pg_temp.u(13),'sesja U15',pg_temp.u(200),pg_temp.u(601),'{"projectType":"session","steps":[],"sessionPlanDetails":{"date":"2026-12-28","exercises":[]}}'),
 (pg_temp.u(902),pg_temp.u(13),'cwicz U15',pg_temp.u(200),pg_temp.u(601),'{"projectType":"exercise","squad":[{"name":"Kowalski Jan"}],"steps":[{"elements":[{"type":"player","label":"Kowalski","showLabel":true,"number":7},{"type":"ball"}]}]}'),
 (pg_temp.u(903),pg_temp.u(13),'pryw',NULL,NULL,'{"steps":[]}'),
 (pg_temp.u(904),pg_temp.u(2),'sesja A',pg_temp.u(100),pg_temp.u(501),'{"projectType":"session","steps":[],"sessionPlanDetails":{"date":"2026-12-28","exercises":[]}}'),
 (pg_temp.u(905),pg_temp.u(20),'solo',NULL,pg_temp.u(701),'{"projectType":"session","steps":[],"sessionPlanDetails":{"date":"2026-12-28"}}');
INSERT INTO public.squad_players (squad_id,id,number,name) SELECT pg_temp.u(601), 'p'||i, i, 'Z'||i FROM generate_series(1,5) i;

-- Invitations with a role and squads.
INSERT INTO public.invitations (organization_id,email,role,squad_ids,token) VALUES
  (pg_temp.u(200),'t25@squads.test','coordinator','{}',pg_temp.u(801)),
  (pg_temp.u(200),'t26@squads.test','member',ARRAY[pg_temp.u(601),pg_temp.u(501)],pg_temp.u(802)),
  (pg_temp.u(100),'t12@squads.test','member','{}',pg_temp.u(803)),
  (pg_temp.u(200),'t11@squads.test','member','{}',pg_temp.u(804));
SELECT pg_temp.login(25);
SELECT is((SELECT out_role FROM public.accept_invitation(pg_temp.u(801))), 'coordinator', 'a coordinator joins');
SELECT pg_temp.login(26);
SELECT lives_ok($$SELECT public.accept_invitation(pg_temp.u(802))$$, 'a coach joins with squads');
SELECT is((SELECT string_agg(squad_id::text, ',') FROM public.squad_staff WHERE user_id = pg_temp.u(26)),
  pg_temp.u(601)::text, 'onto the named squads of that club only');
SELECT pg_temp.login(12);
SELECT throws_ok($$SELECT public.accept_invitation(pg_temp.u(803))$$, 'P0001', 'already_in_club', 'one club per account');
SELECT pg_temp.login(11);
SELECT public.accept_invitation(pg_temp.u(804));
SELECT pg_temp.server();
SELECT is((SELECT role FROM public.organization_members WHERE organization_id = pg_temp.u(200) AND user_id = pg_temp.u(11)), 'owner', 'the owner stays the owner');

-- Roles.
CREATE TEMP TABLE m AS SELECT id, user_id FROM public.organization_members WHERE organization_id = pg_temp.u(200);
GRANT SELECT ON m TO authenticated;
SELECT pg_temp.login(12);
SELECT throws_ok($$SELECT public.set_member_role((SELECT id FROM m WHERE user_id = pg_temp.u(13)),'coordinator')$$, '42501', 'not_allowed', 'only the owner names a coordinator');
SELECT is((SELECT count(*) FROM public.invitations WHERE organization_id = pg_temp.u(200)), 3::bigint, 'the coordinator sees invitations');
SELECT pg_temp.login(13);
SELECT is((SELECT count(*) FROM public.invitations WHERE organization_id = pg_temp.u(200)), 0::bigint, 'a coach does not');
SELECT pg_temp.login(11);
SELECT lives_ok($$SELECT public.set_member_role((SELECT id FROM m WHERE user_id = pg_temp.u(13)),'coordinator')$$, 'the owner does');
SELECT throws_ok($$SELECT public.set_member_role((SELECT id FROM m WHERE user_id = pg_temp.u(11)),'member')$$, '42501', 'not_allowed', 'the owner''s own role stays');
SELECT public.set_member_role((SELECT id FROM m WHERE user_id = pg_temp.u(13)),'member');

SELECT is(public.get_my_club()->>'role', 'owner', 'my club: role');
SELECT is((public.get_my_club()->>'squadLimit')||'/'||(public.get_my_club()->>'seats')||'/'||(public.get_my_club()->>'staffOnly'), '3/10/true', 'my club: limits');
SELECT ok((SELECT count(*) FROM public.org_people(pg_temp.u(200))) > 5, 'names of colleagues');
SELECT pg_temp.login(1);
SELECT is((SELECT count(*) FROM public.org_people(pg_temp.u(200))), 0::bigint, 'not of another club');

-- A player moves between squads.
SELECT pg_temp.login(13);
SELECT throws_ok($$SELECT public.move_player('p1',pg_temp.u(601),pg_temp.u(602))$$, '42501', NULL, 'a coach cannot move into a squad they do not work with');
SELECT is((SELECT count(*) FROM public.squad_players WHERE squad_id = pg_temp.u(601)), 5::bigint, 'and nothing changed');
SELECT pg_temp.login(12);
SELECT lives_ok($$SELECT public.move_player('p1',pg_temp.u(601),pg_temp.u(602))$$, 'the coordinator moves');
SELECT is((SELECT squad_id FROM public.squad_players WHERE id = 'p1'), pg_temp.u(602), 'to the other squad');

-- Shared Trash.
SELECT pg_temp.login(15);
UPDATE public.projects SET deleted_at = now() WHERE id = pg_temp.u(902);
SELECT pg_temp.server();
SELECT is((SELECT deleted_at FROM public.projects WHERE id = pg_temp.u(902)), NULL, 'another squad cannot delete it');
SELECT pg_temp.login(14);
SELECT lives_ok($$UPDATE public.projects SET deleted_at = now() WHERE id = pg_temp.u(902)$$, 'a colleague on the staff deletes');
SELECT is((SELECT deleted_by FROM public.projects WHERE id = pg_temp.u(902)), pg_temp.u(14), 'and is named');
DELETE FROM public.projects WHERE id = pg_temp.u(902);
SELECT is((SELECT count(*) FROM public.projects WHERE id = pg_temp.u(902)), 1::bigint, 'nobody removes club work for good');
SELECT pg_temp.login(13);
SELECT lives_ok($$UPDATE public.projects SET deleted_at = NULL WHERE id = pg_temp.u(902)$$, 'whoever may change it restores it');
SELECT pg_temp.login(2);
SELECT lives_ok($$UPDATE public.projects SET deleted_at = now() WHERE id = pg_temp.u(904)$$, 'also its author in a Team');
UPDATE public.projects SET deleted_at = NULL WHERE id = pg_temp.u(904);

-- Proposals for the Club's bank.
SELECT pg_temp.login(13);
SELECT lives_ok($$INSERT INTO public.club_proposals (project_id,organization_id) VALUES (pg_temp.u(902),pg_temp.u(200))$$, 'a coach proposes');
SELECT throws_ok($$INSERT INTO public.club_proposals (project_id,organization_id) VALUES (pg_temp.u(903),pg_temp.u(200))$$, '42501', NULL, 'not private work');
SELECT pg_temp.login(15);
SELECT is((SELECT count(*) FROM public.club_proposals), 0::bigint, 'another squad does not see it');
SELECT pg_temp.login(12);
SELECT is((SELECT count(*) FROM public.club_proposals), 1::bigint, 'the coordinator does');
SELECT isnt(public.copy_project(pg_temp.u(902),pg_temp.u(200),NULL), NULL, 'takes it into the bank');
DELETE FROM public.club_proposals WHERE project_id = pg_temp.u(902);
SELECT is((SELECT count(*) FROM public.club_proposals), 0::bigint, 'and closes it');

-- Live channels.
SELECT pg_temp.login(13);
SELECT ok(public.channel_allowed('squad:'||pg_temp.u(601)), 'own squad channel');
SELECT ok(NOT public.channel_allowed('squad:'||pg_temp.u(602)), 'not another squad');
SELECT ok(public.channel_allowed('org:'||pg_temp.u(200)), 'own club channel');
SELECT ok(NOT public.channel_allowed('org:'||pg_temp.u(100)), 'not another club');
SELECT ok(NOT public.channel_allowed('squad:nonsense'), 'a broken topic is simply refused');
SELECT public.patch_session(pg_temp.u(901),'{"objectives":"live"}');
SELECT pg_temp.server();
SELECT ok(EXISTS (SELECT 1 FROM realtime.messages WHERE topic = 'squad:'||pg_temp.u(601) AND event = 'project' AND payload->>'id' = pg_temp.u(901)::text), 'a change is announced to the squad');
SELECT ok(NOT EXISTS (SELECT 1 FROM realtime.messages WHERE payload::text LIKE '%live%'), 'without its content');

-- TMC Admin: Team or Club.
UPDATE auth.users SET email_confirmed_at = now() WHERE id = pg_temp.u(30);
DELETE FROM public.admin_owners;
INSERT INTO public.admin_owners (user_id) VALUES (pg_temp.u(30));
SELECT pg_temp.login(11);
SELECT throws_ok($$SELECT public.admin_set_club_plan(pg_temp.u(200),true,40,5)$$, '42501', NULL, 'a club owner does not set the plan');
SELECT throws_ok($$UPDATE public.organizations SET staff_only = false WHERE id = pg_temp.u(200)$$, '42501', 'club_mode_locked', 'nor the mode');
SELECT pg_temp.login(30);
SELECT lives_ok($$SELECT public.admin_set_club_plan(pg_temp.u(100),true,40,5,ARRAY['report'])$$, 'the panel makes a Club');
SELECT pg_temp.server();
SELECT is((SELECT o.staff_only||'/'||s.squad_limit||'/'||s.lineup_limit||'/'||s.seat_limit||'/'||array_to_string(s.modules,',') FROM public.organizations o JOIN public.admin_club_settings s ON s.organization_id = o.id WHERE o.id = pg_temp.u(100)), 'true/40/50/5/report', 'with its limits');
SELECT pg_temp.login(30);
SELECT ok((SELECT (public.admin_clubs()->0)?'staffOnly'), 'the panel reads them');

SELECT ok(NOT has_function_privilege('anon','public.set_member_role(uuid,text)','execute'), 'anon: no roles');
SELECT ok(NOT has_function_privilege('anon','public.org_people(uuid)','execute'), 'anon: no names');

SELECT * FROM finish();
ROLLBACK;
