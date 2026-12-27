-- Squads, their limits, who sees club work, and saves that never remove unseen work.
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

-- Who sees what.
SELECT is(pg_temp.seen(13), '1/3/5', 'a U15 coach: one squad, two club items and their private one');
SELECT is(pg_temp.seen(14), '2/2/5', 'a coach of U15 and U17');
SELECT is(pg_temp.seen(15), '1/0/0', 'a U17 coach does not see U15');
SELECT is(pg_temp.seen(16), '0/0/0', 'a club coach without a squad');
SELECT is(pg_temp.seen(12), '2/2/5', 'the coordinator sees every squad, not private work');
SELECT is(pg_temp.seen(11), '2/2/5', 'so does the club owner');
SELECT is(pg_temp.seen(25), '0/0/0', 'a stranger sees nothing');
SELECT is(pg_temp.seen(3), '1/1/0', 'in a Team everyone sees the squad and its session');
SELECT is(pg_temp.seen(20), '1/1/0', 'a Pro coach sees only their own');

-- Squads and staff.
SELECT pg_temp.login(20);
SELECT throws_ok($$INSERT INTO public.squads (name,lineup_names,owner_id) VALUES ('X','{A}',pg_temp.u(20))$$, '23505', NULL, 'one squad of one''s own');
SELECT pg_temp.login(2);
SELECT throws_ok($$INSERT INTO public.squads (name,lineup_names,organization_id) VALUES ('X','{A,B}',pg_temp.u(100))$$, 'TM005', 'squad_limit', 'a Team has one squad');
SELECT pg_temp.login(12);
-- A pasted list is one insert: over the limit, none of it goes in (U15, U17 and room for one).
SELECT throws_ok($$INSERT INTO public.squads (name,lineup_names,organization_id) VALUES ('U8','{A,B}',pg_temp.u(200)), ('U9','{A,B}',pg_temp.u(200))$$, 'TM005', 'squad_limit', 'a list too long is refused');
SELECT is((SELECT count(*) FROM public.squads WHERE organization_id = pg_temp.u(200)), 2::bigint, 'and nothing of it stays');
SELECT lives_ok($$INSERT INTO public.squads (id,name,lineup_names,organization_id) VALUES (pg_temp.u(603),'U19','{A,B}',pg_temp.u(200))$$, 'the Club takes a third squad');
SELECT throws_ok($$INSERT INTO public.squads (name,lineup_names,organization_id) VALUES ('X','{A,B}',pg_temp.u(200))$$, 'TM005', 'squad_limit', 'but not a fourth (its limit is 3)');
SELECT throws_ok($$INSERT INTO public.squad_staff VALUES (pg_temp.u(601),pg_temp.u(15)),(pg_temp.u(601),pg_temp.u(16))$$, 'TM006', 'staff_limit', 'staff limit');
SELECT throws_ok($$INSERT INTO public.squad_staff VALUES (pg_temp.u(603),pg_temp.u(25))$$, '42501', NULL, 'no stranger on a staff');
SELECT pg_temp.server();
UPDATE public.admin_club_settings SET squad_limit = 4;
SELECT pg_temp.login(13);
SELECT throws_ok($$INSERT INTO public.squads (name,lineup_names,organization_id) VALUES ('X','{A}',pg_temp.u(200))$$, '42501', NULL, 'a coach does not create club squads');
SELECT throws_ok($$INSERT INTO public.squad_staff VALUES (pg_temp.u(602),pg_temp.u(13))$$, '42501', NULL, 'a coach does not add themselves to a staff');
SELECT pg_temp.server();
SELECT throws_ok($$INSERT INTO public.organization_members (organization_id,user_id) VALUES (pg_temp.u(100),pg_temp.u(5)),(pg_temp.u(100),pg_temp.u(6))$$, 'TM004', 'no_free_seat', 'the sixth person in a Team');
SELECT pg_temp.login(1);
SELECT throws_ok($$INSERT INTO public.organization_members (organization_id,user_id) VALUES (pg_temp.u(100),pg_temp.u(25))$$, '42501', NULL, 'the owner cannot add someone without consent');

-- Lineups and players.
SELECT pg_temp.login(21);
SELECT lives_ok($$INSERT INTO public.squad_players (squad_id,id,number,name) SELECT pg_temp.u(702),'f'||i,i,'Z' FROM generate_series(1,11) i$$, 'Free: 11 players');
SELECT throws_ok($$INSERT INTO public.squad_players (squad_id,id,number,name) VALUES (pg_temp.u(702),'f12',12,'Z')$$, 'TM007', 'player_limit', 'Free: not the 12th');
DELETE FROM public.squad_players WHERE squad_id = pg_temp.u(702);
SELECT throws_ok($$INSERT INTO public.squad_players (squad_id,id,lineup,number,name) VALUES (pg_temp.u(702),'x',2,1,'Z')$$, 'TM009', 'lineup_limit', 'Free: no second lineup');
SELECT pg_temp.login(15);
UPDATE public.squads SET name='x' WHERE id = pg_temp.u(601);
SELECT pg_temp.login(2);
SELECT throws_ok($$UPDATE public.squads SET organization_id=pg_temp.u(200) WHERE id=pg_temp.u(501)$$, '42501', 'squad_place_locked', 'a squad cannot be moved to another club');
SELECT throws_ok($$UPDATE public.squads SET organization_id=NULL, owner_id=pg_temp.u(2) WHERE id=pg_temp.u(501)$$, '42501', 'squad_place_locked', 'or taken as one''s own');
SELECT throws_ok($$UPDATE public.squads SET lineup_names=lineup_names||'{C}' WHERE id=pg_temp.u(501)$$, 'TM009', 'lineup_limit', 'Team: no third lineup');
SELECT pg_temp.login(13);
SELECT lives_ok($$UPDATE public.squads SET lineup_names=lineup_names||'{C,D,E,F,G,H,I,J,K,L}' WHERE id=pg_temp.u(601)$$, 'Club: 12 lineups');
SELECT lives_ok($$INSERT INTO public.squad_players (squad_id,id,lineup,number,name) VALUES (pg_temp.u(601),'l12',12,50,'Z')$$, 'Club: a player in the 12th');
SELECT throws_ok($$INSERT INTO public.squad_players (squad_id,id,lineup,number,name) VALUES (pg_temp.u(601),'l13',13,50,'Z')$$, 'TM009', 'lineup_limit', 'a lineup that does not exist');
DELETE FROM public.squad_players WHERE id = 'l12';
SELECT pg_temp.login(20);
SELECT lives_ok($$INSERT INTO public.squad_players (squad_id,id,lineup,number,name) SELECT pg_temp.u(701),l||'-'||i,l,i,'Z' FROM generate_series(1,35) i, generate_series(1,2) l$$, 'Pro: 35 in each lineup');
SELECT throws_ok($$INSERT INTO public.squad_players (squad_id,id,number,name) VALUES (pg_temp.u(701),'36',40,'Z')$$, 'TM007', 'player_limit', 'Pro: not the 36th');
SELECT throws_ok($$UPDATE public.squad_players SET lineup=2 WHERE squad_id=pg_temp.u(701) AND id='1-1'$$, 'TM007', 'player_limit', 'no moving into a full lineup');
DELETE FROM public.squad_players WHERE squad_id = pg_temp.u(701);

-- save_squad: one write, never over changes it has not seen.
CREATE TEMP TABLE squad AS SELECT version FROM public.squads WHERE id = pg_temp.u(701);
GRANT ALL ON squad TO authenticated;
SELECT is(public.save_squad(pg_temp.u(701), (SELECT version FROM squad), '{"name":"Rezerwy","people":[{"id":"s","name":"Ola","role":"fizjo"}]}',
  '[{"id":"a","lineup":1,"position":0,"number":1,"name":"Bramkarz","goalkeeper":true},{"id":"b","lineup":2,"position":1,"number":9,"name":"Napad","goalkeeper":false}]'),
  (SELECT version + 1 FROM squad), 'saved, with a new version');
SELECT is((SELECT count(*) FROM public.squad_players WHERE squad_id = pg_temp.u(701)), 2::bigint, 'both players');
SELECT is(public.save_squad(pg_temp.u(701), (SELECT version FROM squad), '{"name":"Stare"}', '[]'), NULL, 'a stale save is refused');
SELECT is((SELECT name||(SELECT count(*) FROM public.squad_players WHERE squad_id = s.id) FROM public.squads s WHERE id = pg_temp.u(701)), 'Rezerwy2', 'and removes nothing');
SELECT isnt(public.save_squad(pg_temp.u(701), (SELECT version + 1 FROM squad), '{}',
  '[{"id":"b","lineup":1,"position":0,"number":10,"name":"Napad","goalkeeper":false}]'), NULL, 'change one, drop one');
SELECT is((SELECT string_agg(id||':'||lineup||':'||number, ',') FROM public.squad_players WHERE squad_id = pg_temp.u(701)), 'b:1:10', 'as asked');

-- Projects: who may put what where.
SELECT pg_temp.login(25);
SELECT throws_ok($$INSERT INTO public.projects (user_id,name,organization_id,document) VALUES (pg_temp.u(25),'x',pg_temp.u(200),'{}')$$, '42501', NULL, 'a stranger cannot drop a project into a club');
SELECT pg_temp.login(13);
SELECT throws_ok($$INSERT INTO public.projects (user_id,name,organization_id,squad_id,document) VALUES (pg_temp.u(13),'x',pg_temp.u(200),pg_temp.u(602),'{}')$$, '42501', NULL, 'nor into another squad');
SELECT throws_ok($$SELECT public.copy_project(pg_temp.u(903),pg_temp.u(200),NULL)$$, '42501', NULL, 'nor straight into the club bank');
SELECT isnt(public.copy_project(pg_temp.u(903),pg_temp.u(200),pg_temp.u(601)), NULL, 'a coach gives a copy to their staff');
SELECT pg_temp.login(12);
SELECT isnt(public.copy_project(pg_temp.u(902),pg_temp.u(200),NULL), NULL, 'the coordinator accepts into the club bank');
SELECT is((SELECT (document::text LIKE '%Kowalski%')||'|'||(document#>>'{steps,0,elements,0,number}') FROM public.projects WHERE organization_id = pg_temp.u(200) AND squad_id IS NULL), 'false|7', 'without names, with numbers');
SELECT pg_temp.login(15);
SELECT is((SELECT count(*) FROM public.projects WHERE squad_id IS NULL), 1::bigint, 'another squad sees the club bank');
UPDATE public.projects SET name='h' WHERE organization_id = pg_temp.u(200);
SELECT is((SELECT count(*) FROM public.projects WHERE name = 'h'), 0::bigint, 'but cannot change it');
SELECT pg_temp.login(14);
SELECT throws_ok($$UPDATE public.projects SET squad_id=pg_temp.u(602) WHERE id=pg_temp.u(901)$$, '42501', 'project_place_locked', 'a project is not moved by hand');
SELECT pg_temp.login(13);
DELETE FROM public.projects WHERE id = pg_temp.u(901);
SELECT is((SELECT count(*) FROM public.projects WHERE id = pg_temp.u(901)), 1::bigint, 'club work is not removed for good by one person');
SELECT pg_temp.login(20);
SELECT lives_ok($$UPDATE public.projects SET squad_id = NULL WHERE id = pg_temp.u(905)$$, 'a coach moves their own session out of their squad');
SELECT lives_ok($$UPDATE public.projects SET squad_id = pg_temp.u(701) WHERE id = pg_temp.u(905)$$, 'and back in');
SELECT throws_ok($$UPDATE public.projects SET squad_id = pg_temp.u(702) WHERE id = pg_temp.u(905)$$, '42501', NULL, 'but never into someone else''s');

-- Saving.
SELECT pg_temp.login(13);
SELECT lives_ok($$SELECT public.patch_session(pg_temp.u(901),'{}',jsonb_build_object('exercises',jsonb_build_object('put',jsonb_build_array(jsonb_build_object('id','e'||i,'min',10))))) FROM generate_series(0,3) i$$, 'exercises added one by one');
SELECT pg_temp.login(14);
SELECT public.patch_session(pg_temp.u(901),'{"objectives":"CEL"}');
SELECT pg_temp.login(13);
SELECT public.patch_session(pg_temp.u(901),'{"equipmentNotes":"SPRZET"}');
SELECT public.patch_session(pg_temp.u(901),'{}','{"exercises":{"del":["e1"],"put":[{"id":"e2","min":25}],"order":["e3","e0"]}}');
SELECT is((SELECT (document#>>'{sessionPlanDetails,objectives}')||(document#>>'{sessionPlanDetails,equipmentNotes}') FROM public.projects WHERE id=pg_temp.u(901)), 'CELSPRZET', 'two people, two fields: both stay');
SELECT is((SELECT jsonb_path_query_array(document,'$.sessionPlanDetails.exercises[*].id')::text||(document#>>'{sessionPlanDetails,exercises,2,min}') FROM public.projects WHERE id=pg_temp.u(901)), '["e3", "e0", "e2"]25', 'removed, changed, reordered');
SELECT isnt(public.save_project(pg_temp.u(901), (SELECT version FROM public.projects WHERE id=pg_temp.u(901)), '{"projectType":"session","steps":[],"sessionPlanDetails":{}}'), NULL, 'the board of a session saves');
SELECT is((SELECT jsonb_array_length(document#>'{sessionPlanDetails,exercises}') FROM public.projects WHERE id=pg_temp.u(901)), 3, 'without touching the plan');
SELECT is(public.save_project(pg_temp.u(902), 0, '{}'), NULL, 'a save from an old version is refused');

-- The version follows the content, also for a plain update (an old tab, a rename).
SELECT pg_temp.login(20);
CREATE TEMP TABLE v AS SELECT version FROM public.projects WHERE id = pg_temp.u(905);
UPDATE public.projects SET name = 'inna', document = document || '{"lastOpenedAt":"x","updatedAt":"y"}' WHERE id = pg_temp.u(905);
SELECT is((SELECT version FROM public.projects WHERE id = pg_temp.u(905)), (SELECT version FROM v), 'opening or renaming the row keeps the version');
UPDATE public.projects SET document = document || '{"name":"inna"}', version = 1000 WHERE id = pg_temp.u(905);
SELECT is((SELECT version FROM public.projects WHERE id = pg_temp.u(905)), (SELECT version + 1 FROM v), 'new content, next version, whatever the caller sends');

-- One session a day in each squad.
SELECT pg_temp.login(13);
SELECT is(public.open_session(pg_temp.u(601),'2026-12-30','Trening','{"projectType":"session","steps":[],"sessionPlanDetails":{}}'),
  public.open_session(pg_temp.u(601),'2026-12-30','Trening','{"projectType":"session","steps":[],"sessionPlanDetails":{}}'), 'the same day opens the same session');

-- One person draws.
SELECT is(public.take_editing(pg_temp.u(902),'mac'), pg_temp.u(13), 'the first one draws');
SELECT pg_temp.login(14);
SELECT is(public.take_editing(pg_temp.u(902),'ipad'), pg_temp.u(13), 'the second is told who');
SELECT throws_ok($$SELECT public.save_project(pg_temp.u(902),1,'{}','ipad')$$, 'TM008', 'edited_by_other', 'and cannot save');
SELECT is(public.take_editing(pg_temp.u(902),'ipad',true), pg_temp.u(14), 'until they take over');
SELECT lives_ok($$INSERT INTO public.project_marks VALUES (pg_temp.u(14),pg_temp.u(902),true)$$, 'favourites are personal');
SELECT pg_temp.login(13);
SELECT is((SELECT count(*) FROM public.project_marks), 0::bigint, 'and private');

-- Leaving.
DELETE FROM public.organization_members WHERE organization_id = pg_temp.u(200) AND user_id = pg_temp.u(13);
SELECT is(pg_temp.seen(13), '0/1/0', 'after leaving: only private work');
SELECT is((SELECT count(*) FROM public.squad_staff WHERE user_id = pg_temp.u(13)), 0::bigint, 'off the staff');
SELECT ok((SELECT count(*) FROM public.projects WHERE organization_id = pg_temp.u(200) AND user_id = pg_temp.u(11)) > 0, 'the work stays with the club');
CREATE TEMP TABLE n AS SELECT count(*) AS n FROM public.projects WHERE organization_id = pg_temp.u(200);
DELETE FROM auth.users WHERE id = pg_temp.u(14);
SELECT is((SELECT count(*) FROM public.projects WHERE organization_id = pg_temp.u(200)), (SELECT n FROM n), 'deleting an account takes nothing from the club');

-- The plan ends: readable, not changeable, private work goes on.
UPDATE public.profiles SET subscription_tier='free' WHERE id = pg_temp.u(11);
SELECT pg_temp.login(15);
SELECT ok((SELECT count(*) FROM public.projects WHERE organization_id = pg_temp.u(200)) > 0, 'still visible');
SELECT throws_ok($$SELECT public.patch_session(id,'{"objectives":"x"}') FROM public.projects WHERE squad_id = pg_temp.u(602) LIMIT 1$$, '42501', NULL, 'not changeable') FROM public.projects WHERE squad_id = pg_temp.u(602) LIMIT 1;
SELECT throws_ok($$SELECT public.open_session(pg_temp.u(602),'2027-01-05','T','{"sessionPlanDetails":{}}')$$, '42501', NULL, 'no new session');
SELECT lives_ok($$INSERT INTO public.projects (user_id,name,document) VALUES (pg_temp.u(15),'moje','{}')$$, 'private work goes on');
SELECT pg_temp.server();
UPDATE public.profiles SET subscription_tier='team' WHERE id = pg_temp.u(11);

-- A coach brings their squad into a Team.
DELETE FROM public.squads WHERE organization_id = pg_temp.u(100);
INSERT INTO public.organization_members (organization_id,user_id) VALUES (pg_temp.u(100),pg_temp.u(20));
SELECT pg_temp.login(20);
SELECT lives_ok($$SELECT public.move_squad_to_org(pg_temp.u(701),pg_temp.u(100))$$, 'moved');
SELECT pg_temp.login(3);
SELECT is((SELECT count(*) FROM public.squads), 1::bigint, 'the staff sees it');
SELECT pg_temp.server();
UPDATE public.organizations SET staff_only = true WHERE id = pg_temp.u(100);
SELECT pg_temp.login(3);
SELECT is((SELECT count(*) FROM public.squads), 1::bigint, 'a Team that becomes a Club: nobody loses access');
SELECT pg_temp.server();

-- Nothing here is callable by visitors.
SELECT ok(NOT has_function_privilege('anon','public.save_squad(uuid,integer,jsonb,jsonb)','execute'), 'anon: no save_squad');
SELECT ok(NOT has_function_privilege('anon','public.take_editing(uuid,text,boolean)','execute'), 'anon: no take_editing');
SELECT ok(NOT has_function_privilege('authenticated','public.org_limit(uuid,text)','execute'), 'users do not read club limits');

SELECT * FROM finish();
ROLLBACK;
