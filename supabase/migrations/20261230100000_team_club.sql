-- Shared work of a Team or a Club: roles and invitations with squads, the Club's
-- limits in TMC Admin, a shared Trash, proposals for the Club's bank and live updates.
-- The tables it builds on come from 20261229100000_squads.sql.
BEGIN;

-- 1. Invitations with a role and squads --------------------------------------

ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS invitations_role_check;
ALTER TABLE public.invitations
  ADD CONSTRAINT invitations_role_check CHECK (role IN ('member', 'coordinator'));
ALTER TABLE public.invitations ADD COLUMN squad_ids UUID[] NOT NULL DEFAULT '{}';

-- Clubs I run: the owner or a coordinator.
CREATE FUNCTION public.my_managed_orgs() RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT organization_id FROM public.organization_members
  WHERE user_id = auth.uid() AND role IN ('owner', 'coordinator')
$$;

CREATE POLICY invitations_select_coordinator ON public.invitations FOR SELECT TO authenticated
  USING (organization_id IN (SELECT public.my_managed_orgs()));
CREATE POLICY invitations_update_coordinator ON public.invitations FOR UPDATE TO authenticated
  USING (organization_id IN (SELECT public.my_managed_orgs()) AND role = 'member')
  WITH CHECK (organization_id IN (SELECT public.my_managed_orgs()) AND role = 'member');

CREATE OR REPLACE FUNCTION public.accept_invitation(p_token UUID)
RETURNS TABLE (out_organization_id UUID, out_role TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_invitation public.invitations;
  v_club public.admin_club_invitations;
  v_user_email TEXT;
  v_org UUID;
BEGIN
  SELECT u.email INTO v_user_email FROM auth.users u WHERE u.id = auth.uid();
  IF v_user_email IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_invitation FROM public.invitations i
  WHERE i.token = p_token AND i.status = 'pending'
  FOR UPDATE;

  IF v_invitation.id IS NULL THEN
    SELECT * INTO v_club FROM public.admin_club_invitations c
    WHERE c.token = p_token AND c.status = 'pending'
    FOR UPDATE;
    IF v_club.id IS NULL THEN
      RAISE EXCEPTION 'Invitation not found or already used';
    END IF;
    IF v_club.expires_at < now() THEN
      RAISE EXCEPTION 'Invitation has expired';
    END IF;
    IF lower(v_user_email) != v_club.email THEN
      RAISE EXCEPTION 'This invitation was sent to a different email address';
    END IF;

    INSERT INTO public.organizations (name, owner_id) VALUES (v_club.name, auth.uid()) RETURNING id INTO v_org;
    INSERT INTO public.admin_club_settings (organization_id, seat_limit) VALUES (v_org, v_club.seat_limit);
    IF v_club.access_days IS NOT NULL THEN
      -- The access period starts when the owner accepts.
      INSERT INTO public.access_grants (organization_id, expires_at, reason, granted_by)
        VALUES (v_org, now() + make_interval(days => v_club.access_days), v_club.reason, v_club.invited_by);
    END IF;
    UPDATE public.admin_club_invitations SET status = 'accepted', organization_id = v_org WHERE id = v_club.id;
    RETURN QUERY SELECT v_org, 'owner'::text;
    RETURN;
  END IF;

  IF v_invitation.expires_at < now() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_invitation.id;
    RAISE EXCEPTION 'Invitation has expired';
  END IF;
  IF lower(v_user_email) != lower(v_invitation.email) THEN
    RAISE EXCEPTION 'This invitation was sent to a different email address';
  END IF;
  -- The app shows one club per account.
  IF EXISTS (SELECT 1 FROM public.organization_members m
             WHERE m.user_id = auth.uid() AND m.organization_id <> v_invitation.organization_id) THEN
    RAISE EXCEPTION 'already_in_club';
  END IF;

  -- The owner keeps their role, also when they accept an invitation to their own club.
  INSERT INTO public.organization_members (organization_id, user_id, role, invited_by)
  VALUES (v_invitation.organization_id, auth.uid(), v_invitation.role, v_invitation.invited_by)
  ON CONFLICT (organization_id, user_id) DO UPDATE SET role = EXCLUDED.role
    WHERE organization_members.role <> 'owner';
  -- Straight into the squads named in the invitation; a full or removed squad is skipped.
  INSERT INTO public.squad_staff (squad_id, user_id)
  SELECT s.id, auth.uid() FROM public.squads s
  WHERE s.organization_id = v_invitation.organization_id AND s.id = ANY (v_invitation.squad_ids)
    AND (SELECT count(*) FROM public.squad_staff t WHERE t.squad_id = s.id)
        < public.org_limit(s.organization_id, 'staff')
  ON CONFLICT DO NOTHING;
  UPDATE public.invitations SET status = 'accepted', accepted_at = now() WHERE id = v_invitation.id;
  RETURN QUERY SELECT v_invitation.organization_id, v_invitation.role;
END;
$$;

-- 2. Roles, squads and players -------------------------------------------------

CREATE FUNCTION public.set_member_role(p_member UUID, p_role TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_role IS NULL OR p_role NOT IN ('coordinator', 'member') THEN
    RAISE EXCEPTION 'invalid_role' USING ERRCODE = '22023';
  END IF;
  UPDATE public.organization_members m SET role = p_role
  FROM public.organizations o
  WHERE m.id = p_member AND o.id = m.organization_id AND o.owner_id = auth.uid() AND m.role <> 'owner';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;
END $$;

-- Moves a player to another squad of the same club in one step.
CREATE FUNCTION public.move_player(p_player TEXT, p_from UUID, p_to UUID) RETURNS VOID
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.squads a JOIN public.squads b ON b.organization_id = a.organization_id
    WHERE a.id = p_from AND b.id = p_to AND a.id <> b.id) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.squad_players SET squad_id = p_to, lineup = 1 WHERE squad_id = p_from AND id = p_player;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'not_found' USING ERRCODE = 'P0002';
  END IF;
  UPDATE public.squads SET version = version + 1 WHERE id IN (p_from, p_to);
END $$;

-- The club I belong to, with what it allows. NULL without a club.
CREATE FUNCTION public.get_my_club() RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'id', o.id, 'name', o.name, 'role', CASE WHEN o.owner_id = m.user_id THEN 'owner' ELSE m.role END,
    'staffOnly', o.staff_only, 'active', public.org_active(o.id),
    'seats', public.org_limit(o.id, 'seats'), 'squadLimit', public.org_limit(o.id, 'squads'),
    'lineupLimit', public.org_limit(o.id, 'lineups'), 'staffLimit', public.org_limit(o.id, 'staff'),
    'modules', coalesce((SELECT to_jsonb(s.modules) FROM public.admin_club_settings s
                         WHERE s.organization_id = o.id), '[]'::jsonb))
  FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  WHERE m.user_id = auth.uid()
  ORDER BY public.org_active(o.id) DESC, m.created_at
  LIMIT 1
$$;

-- Names of the people in my club ("Ewa is writing", "deleted by Adam").
CREATE FUNCTION public.org_people(p_org UUID) RETURNS TABLE (user_id UUID, full_name TEXT, email TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.id, p.full_name, p.email
  FROM public.organization_members m JOIN public.profiles p ON p.id = m.user_id
  WHERE m.organization_id = p_org
    AND EXISTS (SELECT 1 FROM public.organization_members me
                WHERE me.organization_id = p_org AND me.user_id = auth.uid())
$$;

-- 3. Shared Trash --------------------------------------------------------------

-- Private work: the owner. Club work: whoever may change it. Only the owner of a
-- private project can remove it for good; club work goes after 7 days.
CREATE OR REPLACE FUNCTION public.guard_project_trash()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    -- auth.uid() is NULL for the service role and for SQL run by the database itself.
    IF auth.uid() IS NOT NULL THEN
      IF NOT COALESCE(CASE
           WHEN OLD.organization_id IS NULL THEN OLD.user_id = auth.uid()
           WHEN OLD.squad_id IS NULL THEN OLD.organization_id IN (SELECT public.my_live_full_orgs())
           ELSE OLD.squad_id IN (SELECT public.my_live_squads())
         END, false) THEN
        RAISE EXCEPTION 'You cannot delete or restore this project' USING ERRCODE = '42501';
      END IF;
      IF NEW.deleted_at IS NOT NULL THEN
        NEW.deleted_at := now();
        NEW.deleted_by := auth.uid();
      END IF;
    END IF;
    IF NEW.deleted_at IS NULL THEN
      NEW.deleted_by := NULL;
    END IF;
  ELSE
    IF auth.uid() IS NOT NULL AND NEW.deleted_by IS NOT NULL THEN
      NEW.deleted_by := OLD.deleted_by;
    END IF;
    IF OLD.deleted_at IS NOT NULL
       AND (NEW.document IS DISTINCT FROM OLD.document OR NEW.name IS DISTINCT FROM OLD.name) THEN
      RAISE EXCEPTION 'project_trashed' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 4. Proposals for the Club's bank --------------------------------------------

-- A coach cannot put work into the Club's bank; they propose it and the
-- coordinator takes a copy (copy_project) or turns it down.
CREATE TABLE public.club_proposals (
  project_id UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  proposed_by UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_club_proposals_organization_id ON public.club_proposals (organization_id);
ALTER TABLE public.club_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY club_proposals_select ON public.club_proposals FOR SELECT TO authenticated
  USING (proposed_by = auth.uid() OR organization_id IN (SELECT public.my_live_full_orgs()));
CREATE POLICY club_proposals_insert ON public.club_proposals FOR INSERT TO authenticated
  WITH CHECK (proposed_by = auth.uid() AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_id AND p.organization_id = club_proposals.organization_id
      AND p.squad_id IN (SELECT public.my_live_squads())));
CREATE POLICY club_proposals_delete ON public.club_proposals FOR DELETE TO authenticated
  USING (proposed_by = auth.uid() OR organization_id IN (SELECT public.my_live_full_orgs()));
REVOKE ALL ON TABLE public.club_proposals FROM PUBLIC, anon;
REVOKE UPDATE ON TABLE public.club_proposals FROM authenticated;

-- 5. Live updates --------------------------------------------------------------

-- Private channels "squad:<id>" and "org:<id>". The database sends only ids and
-- versions; the app reads the content again under the usual rules.
CREATE FUNCTION public.channel_allowed(p_topic TEXT) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT CASE
    WHEN p_topic ~ '^squad:[0-9a-f-]{36}$' THEN substring(p_topic FROM 7)::uuid IN (SELECT public.my_squads())
    WHEN p_topic ~ '^org:[0-9a-f-]{36}$' THEN substring(p_topic FROM 5)::uuid IN (SELECT public.my_orgs())
    ELSE false END
$$;

CREATE POLICY club_channel_receive ON realtime.messages FOR SELECT TO authenticated
  USING (public.channel_allowed(realtime.topic()));
-- People only announce that they are there; changes come from the database alone.
CREATE POLICY club_channel_presence ON realtime.messages FOR INSERT TO authenticated
  WITH CHECK (extension = 'presence' AND public.channel_allowed(realtime.topic()));

CREATE FUNCTION public.announce_change() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_project public.projects;
  v_row JSONB;
BEGIN
  IF TG_TABLE_NAME = 'projects' THEN
    v_project := CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
    IF TG_OP = 'UPDATE' AND (NEW.version, NEW.name, NEW.deleted_at, NEW.squad_id, NEW.organization_id)
       IS NOT DISTINCT FROM (OLD.version, OLD.name, OLD.deleted_at, OLD.squad_id, OLD.organization_id) THEN
      RETURN NULL;
    END IF;
    v_row := jsonb_build_object('id', v_project.id, 'version', v_project.version,
      'gone', TG_OP = 'DELETE' OR v_project.deleted_at IS NOT NULL, 'by', auth.uid());
  ELSIF TG_TABLE_NAME = 'project_editing' THEN
    SELECT * INTO v_project FROM public.projects WHERE id = NEW.project_id;
    v_row := jsonb_build_object('id', NEW.project_id, 'user', NEW.user_id, 'device', NEW.device, 'until', NEW.until);
  ELSE
    PERFORM realtime.send(jsonb_build_object('id', NEW.id, 'version', NEW.version, 'by', auth.uid()),
      'squad', 'squad:' || NEW.id, true);
    RETURN NULL;
  END IF;
  IF v_project.squad_id IS NOT NULL THEN
    PERFORM realtime.send(v_row, CASE TG_TABLE_NAME WHEN 'projects' THEN 'project' ELSE 'editing' END,
      'squad:' || v_project.squad_id, true);
  ELSIF v_project.organization_id IS NOT NULL THEN
    PERFORM realtime.send(v_row, CASE TG_TABLE_NAME WHEN 'projects' THEN 'project' ELSE 'editing' END,
      'org:' || v_project.organization_id, true);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER announce_change AFTER INSERT OR UPDATE OR DELETE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.announce_change();
CREATE TRIGGER announce_change AFTER INSERT OR UPDATE ON public.project_editing
  FOR EACH ROW EXECUTE FUNCTION public.announce_change();
CREATE TRIGGER announce_change AFTER UPDATE OF version ON public.squads
  FOR EACH ROW EXECUTE FUNCTION public.announce_change();

-- 6. TMC Admin: a Team or a Club -----------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_clubs()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['viewer', 'support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', o.id, 'name', o.name,
      'teamPlan', coalesce(p.subscription_tier = 'team'
        AND (p.subscription_expires_at IS NULL OR p.subscription_expires_at > now()), false),
      'seatLimit', coalesce(s.seat_limit, 5),
      'staffOnly', o.staff_only,
      'squadLimit', coalesce(s.squad_limit, 1),
      'staffLimit', coalesce(s.staff_limit, 5),
      'modules', coalesce(to_jsonb(s.modules), '[]'::jsonb),
      'squads', (SELECT count(*) FROM public.squads q WHERE q.organization_id = o.id),
      'grant', (SELECT jsonb_build_object('id', g.id, 'until', g.expires_at, 'reason', g.reason)
                FROM public.access_grants g
                WHERE g.organization_id = o.id AND g.ended_at IS NULL AND g.expires_at > now()),
      'pending', (SELECT count(*) FROM public.invitations i WHERE i.organization_id = o.id AND i.status = 'pending'),
      'members', coalesce((
        SELECT jsonb_agg(jsonb_build_object('id', m.user_id, 'email', mp.email,
          'name', coalesce(mp.full_name, ''), 'owner', m.user_id = o.owner_id) ORDER BY m.created_at)
        FROM public.organization_members m
        JOIN public.profiles mp ON mp.id = m.user_id
        WHERE m.organization_id = o.id), '[]'::jsonb)
    ) ORDER BY o.name)
    FROM public.organizations o
    JOIN public.profiles p ON p.id = o.owner_id
    LEFT JOIN public.admin_club_settings s ON s.organization_id = o.id
  ), '[]'::jsonb);
END;
$$;

-- A Club (separate staffs) has as many saved lineups as it likes; 50 is the technical ceiling.
CREATE FUNCTION public.admin_set_club_plan(
  p_organization_id UUID, p_staff_only BOOLEAN, p_squads INTEGER, p_staff INTEGER, p_modules TEXT[] DEFAULT '{}')
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_staff_only IS NULL OR p_squads IS NULL OR p_squads NOT BETWEEN 1 AND 500
     OR p_staff IS NULL OR p_staff NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'invalid_club' USING ERRCODE = '22023';
  END IF;
  SELECT name INTO v_name FROM public.organizations WHERE id = p_organization_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'club_not_found' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.admin_club_settings (organization_id, seat_limit, squad_limit, staff_limit, lineup_limit, modules)
    VALUES (p_organization_id, 5, p_squads, p_staff, CASE WHEN p_staff_only THEN 50 ELSE 2 END, coalesce(p_modules, '{}'))
  ON CONFLICT (organization_id) DO UPDATE SET squad_limit = excluded.squad_limit,
    staff_limit = excluded.staff_limit, lineup_limit = excluded.lineup_limit, modules = excluded.modules;
  UPDATE public.organizations SET staff_only = p_staff_only WHERE id = p_organization_id;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'club_plan', v_name,
      jsonb_build_object('staffOnly', p_staff_only, 'squads', p_squads, 'staff', p_staff, 'modules', p_modules));
END;
$$;

-- The club's mode is set in TMC Admin only.
CREATE FUNCTION public.guard_club_mode() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.staff_only IS DISTINCT FROM OLD.staff_only AND current_user IN ('authenticated', 'anon') THEN
    RAISE EXCEPTION 'club_mode_locked' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_club_mode BEFORE UPDATE OF staff_only ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.guard_club_mode();

-- 7. Grants --------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.announce_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_club_mode() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.my_managed_orgs(), public.set_member_role(UUID, TEXT),
  public.move_player(TEXT, UUID, UUID), public.get_my_club(), public.org_people(UUID),
  public.channel_allowed(TEXT), public.admin_set_club_plan(UUID, BOOLEAN, INTEGER, INTEGER, TEXT[])
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_managed_orgs(), public.set_member_role(UUID, TEXT),
  public.move_player(TEXT, UUID, UUID), public.get_my_club(), public.org_people(UUID),
  public.channel_allowed(TEXT), public.admin_set_club_plan(UUID, BOOLEAN, INTEGER, INTEGER, TEXT[])
  TO authenticated;

COMMIT;
