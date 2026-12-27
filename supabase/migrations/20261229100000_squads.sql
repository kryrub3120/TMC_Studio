-- Squads ("drużyny") with their saved lineups, and the rules for work a club shares.
-- The whole schema for coach, Team and Club lands at once; the app starts with the
-- coach's own squad and the protected save. Shared work follows in the next release.
BEGIN;

-- 1. Club: mode, limits, roles -----------------------------------------------

-- false: a Team (everyone sees everything). true: a Club (each squad has its own staff).
ALTER TABLE public.organizations ADD COLUMN staff_only BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.organization_members DROP CONSTRAINT IF EXISTS organization_members_role_check;
ALTER TABLE public.organization_members
  ADD CONSTRAINT organization_members_role_check CHECK (role IN ('owner', 'coordinator', 'member'));

ALTER TABLE public.admin_club_settings
  ADD COLUMN squad_limit INTEGER NOT NULL DEFAULT 1 CHECK (squad_limit BETWEEN 1 AND 500),
  ADD COLUMN staff_limit INTEGER NOT NULL DEFAULT 5 CHECK (staff_limit BETWEEN 1 AND 50),
  -- 50 is the technical ceiling of a Club; the app shows it as "no limit".
  ADD COLUMN lineup_limit INTEGER NOT NULL DEFAULT 2 CHECK (lineup_limit BETWEEN 2 AND 50),
  ADD COLUMN modules TEXT[] NOT NULL DEFAULT '{}';

CREATE FUNCTION public.org_limit(p_org UUID, p_kind TEXT) RETURNS INTEGER
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT COALESCE(
    (SELECT CASE p_kind WHEN 'seats' THEN s.seat_limit WHEN 'squads' THEN s.squad_limit
                        WHEN 'lineups' THEN s.lineup_limit ELSE s.staff_limit END
     FROM public.admin_club_settings s WHERE s.organization_id = p_org),
    CASE p_kind WHEN 'squads' THEN 1 WHEN 'lineups' THEN 2 ELSE 5 END)
$$;

CREATE FUNCTION public.org_active(p_org UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organizations o JOIN public.profiles f ON f.id = o.owner_id
    WHERE o.id = p_org AND (
      (f.subscription_tier = 'team' AND (f.subscription_expires_at IS NULL OR f.subscription_expires_at > now()))
      OR EXISTS (SELECT 1 FROM public.access_grants g
                 WHERE g.organization_id = o.id AND g.ended_at IS NULL AND g.expires_at > now())))
$$;

-- 2. Squads ------------------------------------------------------------------

CREATE TABLE public.squads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- A coach's own squad has an owner, a club squad has an organization. Never both.
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  lineup_names TEXT[] NOT NULL CHECK (array_length(lineup_names, 1) BETWEEN 1 AND 50),
  -- Staff without an account, position groups, usual place/time of training.
  people JSONB NOT NULL DEFAULT '[]' CHECK (pg_column_size(people) < 100000),
  groups JSONB NOT NULL DEFAULT '[]' CHECK (pg_column_size(groups) < 100000),
  defaults JSONB NOT NULL DEFAULT '{}' CHECK (pg_column_size(defaults) < 10000),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((owner_id IS NULL) <> (organization_id IS NULL))
);
CREATE UNIQUE INDEX squads_one_per_coach ON public.squads (owner_id) WHERE owner_id IS NOT NULL;
CREATE INDEX idx_squads_organization_id ON public.squads (organization_id);

CREATE TABLE public.squad_staff (
  squad_id UUID REFERENCES public.squads(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (squad_id, user_id)
);
CREATE INDEX idx_squad_staff_user_id ON public.squad_staff (user_id);

CREATE TABLE public.squad_players (
  squad_id UUID NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  -- The id the app already uses, so position groups and plans keep pointing at the player.
  id TEXT NOT NULL CHECK (char_length(id) BETWEEN 1 AND 80),
  lineup SMALLINT NOT NULL DEFAULT 1 CHECK (lineup BETWEEN 1 AND 50),
  position INTEGER NOT NULL DEFAULT 0,
  number INTEGER NOT NULL CHECK (number BETWEEN 1 AND 99),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  goalkeeper BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (squad_id, id)
);

-- 3. Projects ----------------------------------------------------------------

ALTER TABLE public.projects
  ADD COLUMN squad_id UUID REFERENCES public.squads(id) ON DELETE SET NULL,
  ADD COLUMN updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN project_type TEXT GENERATED ALWAYS AS (COALESCE(document->>'projectType', 'graphic')) STORED,
  ADD COLUMN session_date TEXT GENERATED ALWAYS AS (document->'sessionPlanDetails'->>'date') STORED;
-- `version` exists since the first schema and nothing used it.
UPDATE public.projects SET version = 1 WHERE version IS NULL;
ALTER TABLE public.projects ALTER COLUMN version SET NOT NULL;
CREATE INDEX idx_projects_squad_day ON public.projects (squad_id, session_date);
CREATE INDEX idx_projects_organization_bank ON public.projects (organization_id) WHERE squad_id IS NULL;

-- Every change of the content gets a new version, whoever writes it (an old tab too).
-- A save names the version it started from, so it never removes work it has not seen.
CREATE FUNCTION public.bump_project_version() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF (NEW.document - 'updatedAt' - 'lastOpenedAt') IS DISTINCT FROM (OLD.document - 'updatedAt' - 'lastOpenedAt') THEN
    NEW.version := OLD.version + 1;
    NEW.updated_by := auth.uid();
  ELSE
    NEW.version := OLD.version;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bump_project_version BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.bump_project_version();

CREATE TABLE public.project_marks (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  favorite BOOLEAN NOT NULL DEFAULT false,
  pinned BOOLEAN NOT NULL DEFAULT false,
  opened_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, project_id)
);
CREATE INDEX idx_project_marks_project_id ON public.project_marks (project_id);

CREATE TABLE public.project_editing (
  project_id UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device TEXT NOT NULL CHECK (char_length(device) <= 80),
  until TIMESTAMPTZ NOT NULL
);

-- 4. Who sees what -----------------------------------------------------------

CREATE FUNCTION public.my_orgs() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
$$;

-- Clubs in which I see every squad (a Team, or I coordinate the Club).
CREATE FUNCTION public.my_full_orgs() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT m.organization_id FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  WHERE m.user_id = auth.uid() AND (NOT o.staff_only OR m.role IN ('owner', 'coordinator'))
$$;

CREATE FUNCTION public.my_squads() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id FROM public.squads s
  WHERE s.owner_id = auth.uid() OR s.organization_id IN (SELECT public.my_full_orgs())
  UNION
  SELECT t.squad_id FROM public.squad_staff t
  JOIN public.squads s ON s.id = t.squad_id
  JOIN public.organization_members m ON m.organization_id = s.organization_id AND m.user_id = t.user_id
  WHERE t.user_id = auth.uid()
$$;

-- "Live": may also change (the club's plan has not run out).
CREATE FUNCTION public.my_live_squads() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT s.id FROM public.squads s
  WHERE s.id IN (SELECT public.my_squads()) AND (s.organization_id IS NULL OR public.org_active(s.organization_id))
$$;

CREATE FUNCTION public.my_live_full_orgs() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT x FROM public.my_full_orgs() x WHERE public.org_active(x)
$$;

ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.squad_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_editing ENABLE ROW LEVEL SECURITY;

-- owner_id and organization_id are named directly: INSERT ... RETURNING does not
-- see the new row from inside a function.
CREATE POLICY squads_select ON public.squads FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR organization_id IN (SELECT public.my_full_orgs()) OR id IN (SELECT public.my_squads()));
CREATE POLICY squads_update ON public.squads FOR UPDATE TO authenticated
  USING (id IN (SELECT public.my_live_squads()));
CREATE POLICY squads_insert ON public.squads FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() OR organization_id IN (SELECT public.my_live_full_orgs()));
CREATE POLICY squads_delete ON public.squads FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR organization_id IN (SELECT public.my_live_full_orgs()));

CREATE POLICY squad_staff_select ON public.squad_staff FOR SELECT TO authenticated
  USING (squad_id IN (SELECT public.my_squads()));
CREATE POLICY squad_staff_manage ON public.squad_staff FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.squads s WHERE s.id = squad_id AND s.organization_id IN (SELECT public.my_live_full_orgs())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.squads s
    JOIN public.organization_members m ON m.organization_id = s.organization_id AND m.user_id = squad_staff.user_id
    WHERE s.id = squad_id AND s.organization_id IN (SELECT public.my_live_full_orgs())));

CREATE POLICY squad_players_select ON public.squad_players FOR SELECT TO authenticated
  USING (squad_id IN (SELECT public.my_squads()));
CREATE POLICY squad_players_manage ON public.squad_players FOR ALL TO authenticated
  USING (squad_id IN (SELECT public.my_live_squads()))
  WITH CHECK (squad_id IN (SELECT public.my_live_squads()));

CREATE POLICY project_marks_own ON public.project_marks FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id));
CREATE POLICY project_editing_select ON public.project_editing FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id));

-- Projects: one set of rules. Before this, anyone could put a project into any club.
DROP POLICY IF EXISTS projects_select_own ON public.projects;
DROP POLICY IF EXISTS projects_select_org_member ON public.projects;
DROP POLICY IF EXISTS projects_insert_own ON public.projects;
DROP POLICY IF EXISTS projects_update_own ON public.projects;
DROP POLICY IF EXISTS projects_update_org_member ON public.projects;
DROP POLICY IF EXISTS projects_delete_own ON public.projects;

CREATE POLICY projects_select ON public.projects FOR SELECT USING (
  is_public = true
  OR (organization_id IS NULL AND user_id = auth.uid())
  OR squad_id IN (SELECT public.my_squads())
  OR (organization_id IS NOT NULL AND squad_id IS NULL AND organization_id IN (SELECT public.my_orgs())));

CREATE POLICY projects_insert ON public.projects FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND CASE
    WHEN organization_id IS NULL THEN squad_id IS NULL
      OR EXISTS (SELECT 1 FROM public.squads s WHERE s.id = squad_id AND s.owner_id = auth.uid())
    WHEN squad_id IS NULL THEN organization_id IN (SELECT public.my_live_full_orgs())
    ELSE squad_id IN (SELECT public.my_live_squads())
      AND EXISTS (SELECT 1 FROM public.squads s WHERE s.id = squad_id AND s.organization_id = projects.organization_id)
  END);

CREATE POLICY projects_update ON public.projects FOR UPDATE TO authenticated USING (
  CASE
    WHEN organization_id IS NULL THEN user_id = auth.uid()
    WHEN squad_id IS NULL THEN organization_id IN (SELECT public.my_live_full_orgs())
    ELSE squad_id IN (SELECT public.my_live_squads())
  END);

-- Club work is never removed for good by one person.
CREATE POLICY projects_delete ON public.projects FOR DELETE TO authenticated
  USING (organization_id IS NULL AND user_id = auth.uid());

-- Where a project lives is changed by server functions; a coach may only move their
-- own private project in or out of their own squad.
CREATE OR REPLACE FUNCTION public.guard_project_ownership() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF (NEW.user_id, NEW.organization_id, NEW.squad_id) IS NOT DISTINCT FROM (OLD.user_id, OLD.organization_id, OLD.squad_id)
     OR auth.uid() IS NULL OR COALESCE(current_setting('tmc.place', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  -- A deleted club or squad unlinks its projects (ON DELETE SET NULL); its row is gone already.
  IF NEW.user_id IS NOT DISTINCT FROM OLD.user_id
     AND (NEW.organization_id IS NOT DISTINCT FROM OLD.organization_id
          OR (NEW.organization_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.organizations WHERE id = OLD.organization_id)))
     AND (NEW.squad_id IS NOT DISTINCT FROM OLD.squad_id
          OR (NEW.squad_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.squads WHERE id = OLD.squad_id))) THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id = auth.uid() AND OLD.user_id = auth.uid()
     AND OLD.organization_id IS NULL AND NEW.organization_id IS NULL
     AND (NEW.squad_id IS NULL OR EXISTS (SELECT 1 FROM public.squads WHERE id = NEW.squad_id AND owner_id = auth.uid())) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'project_place_locked' USING ERRCODE = '42501';
END $$;
DROP TRIGGER IF EXISTS guard_project_ownership ON public.projects;
CREATE TRIGGER guard_project_ownership BEFORE UPDATE OF user_id, organization_id, squad_id ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_ownership();

CREATE FUNCTION public.guard_squad_owner() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF (NEW.owner_id, NEW.organization_id) IS DISTINCT FROM (OLD.owner_id, OLD.organization_id)
     AND auth.uid() IS NOT NULL AND COALESCE(current_setting('tmc.place', true), '') <> 'on' THEN
    RAISE EXCEPTION 'squad_place_locked' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_squad_owner BEFORE UPDATE OF owner_id, organization_id ON public.squads
  FOR EACH ROW EXECUTE FUNCTION public.guard_squad_owner();

-- 5. Limits are kept by the database ------------------------------------------

-- Free: 1 lineup with 11 players. Pro and Team: 2 x 35. Club: its own limits.
CREATE FUNCTION public.squad_limits_guard() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_org UUID;
  v_owner UUID;
  v_paid BOOLEAN;
  v_lineups INTEGER;
BEGIN
  IF TG_TABLE_NAME = 'organization_members' THEN
    PERFORM 1 FROM public.organizations WHERE id = NEW.organization_id FOR UPDATE;
    -- Accepting an invitation again must not count as one more person.
    IF NOT EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = NEW.organization_id AND user_id = NEW.user_id)
       AND (SELECT count(*) FROM public.organization_members WHERE organization_id = NEW.organization_id)
           >= public.org_limit(NEW.organization_id, 'seats') THEN
      RAISE EXCEPTION 'no_free_seat' USING ERRCODE = 'TM004';
    END IF;
  ELSIF TG_TABLE_NAME = 'squads' THEN
    IF NEW.organization_id IS NOT NULL THEN
      PERFORM 1 FROM public.organizations WHERE id = NEW.organization_id FOR UPDATE;
      IF (SELECT count(*) FROM public.squads WHERE organization_id = NEW.organization_id AND id <> NEW.id)
         >= public.org_limit(NEW.organization_id, 'squads') THEN
        RAISE EXCEPTION 'squad_limit' USING ERRCODE = 'TM005';
      END IF;
    END IF;
    IF array_length(NEW.lineup_names, 1) > public.org_limit(NEW.organization_id, 'lineups')
       AND (TG_OP = 'INSERT' OR array_length(NEW.lineup_names, 1) > array_length(OLD.lineup_names, 1)) THEN
      RAISE EXCEPTION 'lineup_limit' USING ERRCODE = 'TM009';
    END IF;
  ELSIF TG_TABLE_NAME = 'squad_staff' THEN
    SELECT organization_id INTO v_org FROM public.squads WHERE id = NEW.squad_id FOR UPDATE;
    IF (SELECT count(*) FROM public.squad_staff WHERE squad_id = NEW.squad_id) >= public.org_limit(v_org, 'staff') THEN
      RAISE EXCEPTION 'staff_limit' USING ERRCODE = 'TM006';
    END IF;
  ELSE
    SELECT organization_id, owner_id, array_length(lineup_names, 1) INTO v_org, v_owner, v_lineups
    FROM public.squads WHERE id = NEW.squad_id FOR UPDATE;
    -- A member of a paying Team has Pro, also with their own private squad.
    v_paid := v_org IS NOT NULL
      OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_owner AND p.subscription_tier IN ('pro', 'team'))
      OR EXISTS (SELECT 1 FROM public.organization_members m WHERE m.user_id = v_owner AND public.org_active(m.organization_id));
    IF (SELECT count(*) FROM public.squad_players
        WHERE squad_id = NEW.squad_id AND id <> NEW.id AND (NOT v_paid OR lineup = NEW.lineup))
       >= (CASE WHEN v_paid THEN 35 ELSE 11 END) THEN
      RAISE EXCEPTION 'player_limit' USING ERRCODE = 'TM007';
    END IF;
    IF NEW.lineup > (CASE WHEN v_paid THEN v_lineups ELSE 1 END) THEN
      RAISE EXCEPTION 'lineup_limit' USING ERRCODE = 'TM009';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER squad_limits BEFORE INSERT ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.squad_limits_guard();
CREATE TRIGGER squad_limits BEFORE INSERT OR UPDATE OF organization_id, lineup_names ON public.squads
  FOR EACH ROW EXECUTE FUNCTION public.squad_limits_guard();
CREATE TRIGGER squad_limits BEFORE INSERT ON public.squad_staff
  FOR EACH ROW EXECUTE FUNCTION public.squad_limits_guard();
CREATE TRIGGER squad_limits BEFORE INSERT OR UPDATE OF lineup, squad_id ON public.squad_players
  FOR EACH ROW EXECUTE FUNCTION public.squad_limits_guard();

-- People join a club only by accepting an invitation.
DROP POLICY IF EXISTS org_members_insert_admin ON public.organization_members;
DROP POLICY IF EXISTS org_members_update_admin ON public.organization_members;

-- 6. Club work stays in the club when a person leaves -------------------------

CREATE FUNCTION public.keep_club_projects() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user UUID := CASE WHEN TG_TABLE_NAME = 'profiles' THEN OLD.id ELSE (to_jsonb(OLD)->>'user_id')::UUID END;
  v_org UUID := (to_jsonb(OLD)->>'organization_id')::UUID;
BEGIN
  PERFORM set_config('tmc.place', 'on', true);
  UPDATE public.projects p SET user_id = g.owner_id
  FROM public.organizations g
  WHERE g.id = p.organization_id AND p.user_id = v_user AND g.owner_id <> v_user
    AND (TG_TABLE_NAME = 'profiles' OR p.organization_id = v_org);
  PERFORM set_config('tmc.place', '', true);
  IF TG_TABLE_NAME = 'organization_members' THEN
    DELETE FROM public.squad_staff t USING public.squads s
    WHERE s.id = t.squad_id AND s.organization_id = v_org AND t.user_id = v_user;
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER keep_club_projects BEFORE DELETE ON public.organization_members
  FOR EACH ROW EXECUTE FUNCTION public.keep_club_projects();
CREATE TRIGGER keep_club_projects BEFORE DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.keep_club_projects();

-- 7. Saving ------------------------------------------------------------------

-- The coach's squad in one write. NULL means: it changed since p_version, read it again.
CREATE FUNCTION public.save_squad(p_id UUID, p_version INTEGER, p_squad JSONB, p_players JSONB)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_version INTEGER;
BEGIN
  UPDATE public.squads SET
    name = COALESCE(p_squad->>'name', name),
    lineup_names = CASE WHEN p_squad ? 'lineupNames'
      THEN ARRAY(SELECT jsonb_array_elements_text(p_squad->'lineupNames')) ELSE lineup_names END,
    people = COALESCE(p_squad->'people', people),
    groups = COALESCE(p_squad->'groups', groups),
    defaults = COALESCE(p_squad->'defaults', defaults),
    version = version + 1
  WHERE id = p_id AND version = p_version
  RETURNING version INTO v_version;
  IF v_version IS NULL THEN
    RETURN NULL;
  END IF;

  DELETE FROM public.squad_players s
  WHERE s.squad_id = p_id
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p_players) n WHERE n->>'id' = s.id);

  -- Only what differs is written: a coach back on Free can still rename a player.
  UPDATE public.squad_players s SET
    name = n->>'name', number = (n->>'number')::INTEGER,
    goalkeeper = (n->>'goalkeeper')::BOOLEAN, position = (n->>'position')::INTEGER
  FROM jsonb_array_elements(p_players) n
  WHERE s.squad_id = p_id AND s.id = n->>'id';
  UPDATE public.squad_players s SET lineup = (n->>'lineup')::SMALLINT
  FROM jsonb_array_elements(p_players) n
  WHERE s.squad_id = p_id AND s.id = n->>'id' AND s.lineup <> (n->>'lineup')::SMALLINT;

  INSERT INTO public.squad_players (squad_id, id, lineup, position, number, name, goalkeeper)
  SELECT p_id, n->>'id', (n->>'lineup')::SMALLINT, (n->>'position')::INTEGER, (n->>'number')::INTEGER,
         n->>'name', (n->>'goalkeeper')::BOOLEAN
  FROM jsonb_array_elements(p_players) n
  WHERE NOT EXISTS (SELECT 1 FROM public.squad_players s WHERE s.squad_id = p_id AND s.id = n->>'id');

  RETURN v_version;
END $$;

-- A board or drill. Someone else drawing blocks it; a stale version returns NULL.
CREATE FUNCTION public.save_project(p_id UUID, p_version INTEGER, p_document JSONB, p_device TEXT DEFAULT '')
RETURNS INTEGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_version INTEGER;
BEGIN
  IF EXISTS (SELECT 1 FROM public.project_editing e
             WHERE e.project_id = p_id AND e.until > now() AND (e.user_id, e.device) IS DISTINCT FROM (auth.uid(), p_device)) THEN
    RAISE EXCEPTION 'edited_by_other' USING ERRCODE = 'TM008';
  END IF;
  -- The plan of a session is written by patch_session only.
  UPDATE public.projects SET document = CASE
      WHEN project_type = 'session' AND document ? 'sessionPlanDetails'
      THEN jsonb_set(p_document, '{sessionPlanDetails}', document->'sessionPlanDetails')
      ELSE p_document END
  WHERE id = p_id AND version = p_version
  RETURNING version INTO v_version;
  RETURN v_version;
END $$;

-- Changes single fields and single list items of a plan, so two people (or two
-- devices) working on it do not remove each other's work.
CREATE FUNCTION public.patch_session(p_id UUID, p_set JSONB DEFAULT '{}', p_lists JSONB DEFAULT '{}')
RETURNS INTEGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_plan JSONB;
  v_key TEXT;
  v_change JSONB;
  v_items JSONB;
  v_version INTEGER;
BEGIN
  SELECT COALESCE(document->'sessionPlanDetails', '{}') INTO v_plan FROM public.projects WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  v_plan := v_plan || p_set;
  FOR v_key, v_change IN SELECT * FROM jsonb_each(p_lists) LOOP
    v_items := COALESCE(v_plan->v_key, '[]');
    SELECT COALESCE(jsonb_agg(COALESCE(
             (SELECT n FROM jsonb_array_elements(COALESCE(v_change->'put', '[]')) n WHERE n->>'id' = x->>'id'), x) ORDER BY i), '[]')
      INTO v_items
      FROM jsonb_array_elements(v_items) WITH ORDINALITY t(x, i)
      WHERE NOT COALESCE(v_change->'del', '[]') ? (x->>'id');
    v_items := v_items || COALESCE((
      SELECT jsonb_agg(n) FROM jsonb_array_elements(COALESCE(v_change->'put', '[]')) n
      WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_items) x WHERE x->>'id' = n->>'id')), '[]');
    IF v_change ? 'order' THEN
      SELECT COALESCE(jsonb_agg(x ORDER BY COALESCE(array_position(ARRAY(SELECT jsonb_array_elements_text(v_change->'order')), x->>'id'), 9999), i), '[]')
        INTO v_items FROM jsonb_array_elements(v_items) WITH ORDINALITY t(x, i);
    END IF;
    v_plan := jsonb_set(v_plan, ARRAY[v_key], v_items);
  END LOOP;
  UPDATE public.projects SET document = jsonb_set(document, '{sessionPlanDetails}', v_plan)
  WHERE id = p_id
  RETURNING version INTO v_version;
  IF v_version IS NULL THEN
    RAISE EXCEPTION 'read_only' USING ERRCODE = '42501';
  END IF;
  RETURN v_version;
END $$;

-- One session a day in each squad, also when two people open an empty day at once.
CREATE FUNCTION public.open_session(p_squad UUID, p_date TEXT, p_name TEXT, p_document JSONB) RETURNS UUID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_id UUID;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_squad::TEXT || p_date, 0));
  SELECT id INTO v_id FROM public.projects
  WHERE squad_id = p_squad AND session_date = p_date AND project_type = 'session' AND deleted_at IS NULL
  ORDER BY updated_at DESC LIMIT 1;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;
  INSERT INTO public.projects (user_id, name, organization_id, squad_id, document)
  SELECT auth.uid(), p_name, s.organization_id, s.id, jsonb_set(p_document, '{sessionPlanDetails,date}', to_jsonb(p_date))
  FROM public.squads s WHERE s.id = p_squad
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

CREATE FUNCTION public.take_editing(p_id UUID, p_device TEXT, p_force BOOLEAN DEFAULT false) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_who UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = p_id AND (
      (p.organization_id IS NULL AND p.user_id = auth.uid())
      OR p.squad_id IN (SELECT public.my_live_squads())
      OR (p.squad_id IS NULL AND p.organization_id IN (SELECT public.my_live_full_orgs())))) THEN
    RAISE EXCEPTION 'read_only' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.project_editing VALUES (p_id, auth.uid(), p_device, now() + INTERVAL '60 seconds')
  ON CONFLICT (project_id) DO UPDATE SET user_id = excluded.user_id, device = excluded.device, until = excluded.until
  WHERE p_force OR project_editing.until < now()
    OR (project_editing.user_id, project_editing.device) = (excluded.user_id, excluded.device);
  SELECT user_id INTO v_who FROM public.project_editing WHERE project_id = p_id;
  RETURN v_who;
END $$;

-- A copy that goes to the club's bank loses the roster and the names by the players.
CREATE FUNCTION public.without_names(p_document JSONB) RETURNS JSONB
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT jsonb_set(p_document - 'squad' - 'lineupPresets', '{steps}', COALESCE((
    SELECT jsonb_agg(jsonb_set(s, '{elements}', COALESCE((
      SELECT jsonb_agg(CASE WHEN e->>'type' = 'player' THEN e - 'label' - 'showLabel' ELSE e END ORDER BY j)
      FROM jsonb_array_elements(s->'elements') WITH ORDINALITY q(e, j)), '[]')) ORDER BY i)
    FROM jsonb_array_elements(p_document->'steps') WITH ORDINALITY t(s, i)), '[]'))
$$;

CREATE FUNCTION public.copy_project(p_id UUID, p_org UUID, p_squad UUID) RETURNS UUID
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  INSERT INTO public.projects (user_id, name, description, organization_id, squad_id, document)
  SELECT auth.uid(), name, description, p_org, p_squad,
         CASE WHEN p_org IS NOT NULL AND p_squad IS NULL THEN public.without_names(document) ELSE document END
  FROM public.projects WHERE id = p_id
  RETURNING id
$$;

CREATE FUNCTION public.move_squad_to_org(p_squad UUID, p_org UUID) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.squads WHERE id = p_squad AND owner_id = auth.uid())
     OR p_org NOT IN (SELECT public.my_live_full_orgs()) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;
  PERFORM set_config('tmc.place', 'on', true);
  UPDATE public.squads SET owner_id = NULL, organization_id = p_org WHERE id = p_squad;
  INSERT INTO public.squad_staff VALUES (p_squad, auth.uid()) ON CONFLICT DO NOTHING;
  UPDATE public.projects SET organization_id = p_org WHERE squad_id = p_squad;
  PERFORM set_config('tmc.place', '', true);
END $$;

-- A Team that becomes a Club: everyone keeps the squads they had.
CREATE FUNCTION public.split_staff() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.staff_only AND NOT OLD.staff_only THEN
    INSERT INTO public.squad_staff
    SELECT s.id, m.user_id FROM public.squads s
    JOIN public.organization_members m ON m.organization_id = s.organization_id
    WHERE s.organization_id = NEW.id AND m.role = 'member'
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER split_staff AFTER UPDATE OF staff_only ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.split_staff();

-- 8. Grants ------------------------------------------------------------------

REVOKE ALL ON TABLE public.squads, public.squad_staff, public.squad_players, public.project_marks, public.project_editing
  FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.project_editing FROM authenticated;
GRANT SELECT ON TABLE public.project_editing TO authenticated;

-- Used by policies only, or by triggers only.
REVOKE ALL ON FUNCTION public.org_limit(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.org_active(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.squad_limits_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.keep_club_projects() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.split_staff() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.bump_project_version() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_squad_owner() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_project_ownership() FROM PUBLIC, anon, authenticated;

-- The policies of `projects` also run for visitors, so these stay callable for anon (they return nothing).
GRANT EXECUTE ON FUNCTION public.my_orgs(), public.my_squads() TO anon, authenticated;
REVOKE ALL ON FUNCTION public.my_full_orgs(), public.my_live_squads(), public.my_live_full_orgs() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.org_active(UUID), public.my_full_orgs(), public.my_live_squads(),
  public.my_live_full_orgs() TO authenticated;

REVOKE ALL ON FUNCTION public.save_squad(UUID, INTEGER, JSONB, JSONB), public.save_project(UUID, INTEGER, JSONB, TEXT),
  public.patch_session(UUID, JSONB, JSONB), public.open_session(UUID, TEXT, TEXT, JSONB),
  public.take_editing(UUID, TEXT, BOOLEAN), public.without_names(JSONB), public.copy_project(UUID, UUID, UUID),
  public.move_squad_to_org(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_squad(UUID, INTEGER, JSONB, JSONB), public.save_project(UUID, INTEGER, JSONB, TEXT),
  public.patch_session(UUID, JSONB, JSONB), public.open_session(UUID, TEXT, TEXT, JSONB),
  public.take_editing(UUID, TEXT, BOOLEAN), public.without_names(JSONB), public.copy_project(UUID, UUID, UUID),
  public.move_squad_to_org(UUID, UUID) TO authenticated;

COMMIT;
