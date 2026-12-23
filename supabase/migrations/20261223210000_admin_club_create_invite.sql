-- TMC Admin: create a club and invite people to it from the panel.
-- Adding a person is an invitation they accept; a waiting invitation takes a seat.
-- A club whose owner has no account yet waits in admin_club_invitations until it is accepted
-- (organizations.owner_id is required).

CREATE TABLE public.admin_club_invitations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token           UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email           TEXT NOT NULL CHECK (email = lower(email)),
  seat_limit      INTEGER NOT NULL CHECK (seat_limit BETWEEN 1 AND 500),
  access_days     INTEGER CHECK (access_days IN (30, 90, 365)),
  reason          TEXT CHECK (char_length(reason) BETWEEN 1 AND 500),
  invited_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status          TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'accepted', 'revoked', 'declined')),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '14 days'),
  CONSTRAINT admin_club_invitations_reason CHECK (access_days IS NULL OR reason IS NOT NULL)
);
ALTER TABLE public.admin_club_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_club_invitations FROM PUBLIC, anon, authenticated;

-- Creates the club at once when the owner has a confirmed account, otherwise an invitation.
-- Returns {"token": null} for a created club, or the invitation token to send.
CREATE FUNCTION public.admin_create_club(
  p_name TEXT, p_email TEXT, p_seats INTEGER, p_days INTEGER DEFAULT NULL, p_reason TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT := btrim(coalesce(p_name, ''));
  v_email TEXT := lower(btrim(coalesce(p_email, '')));
  v_reason TEXT := nullif(left(btrim(coalesce(p_reason, '')), 500), '');
  v_owner UUID;
  v_club UUID;
  v_token UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF char_length(v_name) NOT BETWEEN 1 AND 100 OR v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'
     OR p_seats IS NULL OR p_seats NOT BETWEEN 1 AND 500
     OR (p_days IS NOT NULL AND (p_days NOT IN (30, 90, 365) OR v_reason IS NULL)) THEN
    RAISE EXCEPTION 'invalid_club' USING ERRCODE = '22023';
  END IF;

  SELECT p.id INTO v_owner FROM auth.users u JOIN public.profiles p ON p.id = u.id
    WHERE lower(u.email) = v_email AND u.email_confirmed_at IS NOT NULL LIMIT 1;

  IF v_owner IS NOT NULL THEN
    INSERT INTO public.organizations (name, owner_id) VALUES (v_name, v_owner) RETURNING id INTO v_club;
    INSERT INTO public.admin_club_settings (organization_id, seat_limit) VALUES (v_club, p_seats);
    IF p_days IS NOT NULL THEN
      INSERT INTO public.access_grants (organization_id, expires_at, reason, granted_by)
        VALUES (v_club, now() + make_interval(days => p_days), v_reason, auth.uid());
    END IF;
  ELSE
    UPDATE public.admin_club_invitations SET status = 'revoked'
      WHERE email = v_email AND name = v_name AND status = 'pending';
    INSERT INTO public.admin_club_invitations (name, email, seat_limit, access_days, reason, invited_by)
      VALUES (v_name, v_email, p_seats, p_days, CASE WHEN p_days IS NOT NULL THEN v_reason END, auth.uid())
      RETURNING token INTO v_token;
  END IF;

  INSERT INTO public.admin_audit_log (actor_id, action, target, reason, details)
    VALUES (auth.uid(), CASE WHEN v_club IS NULL THEN 'club_invited' ELSE 'club_created' END, v_name, v_reason,
      jsonb_build_object('owner', v_email, 'seats', p_seats, 'days', p_days));
  RETURN jsonb_build_object('token', v_token, 'club', v_name);
END;
$$;

CREATE FUNCTION public.admin_club_invite(p_organization_id UUID, p_email TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT := lower(btrim(coalesce(p_email, '')));
  v_name TEXT;
  v_owner UUID;
  v_limit INTEGER;
  v_token UUID;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' THEN
    RAISE EXCEPTION 'invalid_email' USING ERRCODE = '22023';
  END IF;
  SELECT o.name, o.owner_id INTO v_name, v_owner
    FROM public.organizations o WHERE o.id = p_organization_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'club_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_owner AND p.subscription_tier = 'team'
                   AND (p.subscription_expires_at IS NULL OR p.subscription_expires_at > now()))
     AND NOT EXISTS (SELECT 1 FROM public.access_grants g WHERE g.organization_id = p_organization_id
                       AND g.ended_at IS NULL AND g.expires_at > now()) THEN
    RAISE EXCEPTION 'club_without_access' USING ERRCODE = 'TM001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.organization_members m JOIN public.profiles p ON p.id = m.user_id
             WHERE m.organization_id = p_organization_id AND lower(p.email) = v_email) THEN
    RAISE EXCEPTION 'already_member' USING ERRCODE = 'TM002';
  END IF;
  -- A run-out invitation no longer blocks a new one.
  UPDATE public.invitations SET status = 'expired'
    WHERE organization_id = p_organization_id AND status = 'pending' AND expires_at <= now();
  IF EXISTS (SELECT 1 FROM public.invitations i WHERE i.organization_id = p_organization_id
             AND i.email = v_email AND i.status = 'pending') THEN
    RAISE EXCEPTION 'already_pending' USING ERRCODE = 'TM003';
  END IF;
  v_limit := coalesce((SELECT s.seat_limit FROM public.admin_club_settings s
                       WHERE s.organization_id = p_organization_id), 5);
  IF (SELECT count(*) FROM public.organization_members m WHERE m.organization_id = p_organization_id)
     + (SELECT count(*) FROM public.invitations i WHERE i.organization_id = p_organization_id AND i.status = 'pending')
     >= v_limit THEN
    RAISE EXCEPTION 'no_free_seat' USING ERRCODE = 'TM004';
  END IF;

  INSERT INTO public.invitations (organization_id, email, role, invited_by)
    VALUES (p_organization_id, v_email, 'member',
      (SELECT p.id FROM public.profiles p WHERE p.id = auth.uid()))
    RETURNING token INTO v_token;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'club_member_invited', v_email, jsonb_build_object('club', v_name));
  RETURN jsonb_build_object('token', v_token, 'club', v_name);
END;
$$;

-- Everything still waiting: people invited to clubs and clubs waiting for their owner.
CREATE FUNCTION public.admin_club_invitations_list()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['viewer', 'support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'people', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id', i.id, 'clubId', i.organization_id, 'email', i.email, 'expiresAt', i.expires_at) ORDER BY i.created_at)
      FROM public.invitations i WHERE i.status = 'pending' AND i.expires_at > now()), '[]'::jsonb),
    'clubs', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'email', c.email, 'expiresAt', c.expires_at) ORDER BY c.created_at)
      FROM public.admin_club_invitations c WHERE c.status = 'pending' AND c.expires_at > now()), '[]'::jsonb));
END;
$$;

CREATE FUNCTION public.admin_revoke_club_invitation(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  UPDATE public.invitations SET status = 'revoked' WHERE id = p_id AND status = 'pending' RETURNING email INTO v_email;
  IF v_email IS NULL THEN
    UPDATE public.admin_club_invitations SET status = 'revoked' WHERE id = p_id AND status = 'pending'
      RETURNING email INTO v_email;
  END IF;
  IF v_email IS NULL THEN
    RAISE EXCEPTION 'invitation_not_found' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target) VALUES (auth.uid(), 'club_invitation_revoked', v_email);
END;
$$;

-- The Studio invite page (/invite) also serves a club that waits for its owner.
CREATE OR REPLACE FUNCTION public.get_invitation_preview(p_token UUID)
RETURNS TABLE (organization_name TEXT, email TEXT, role TEXT, status TEXT, expires_at TIMESTAMPTZ)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT o.name, i.email, i.role, i.status, i.expires_at
  FROM public.invitations i
  JOIN public.organizations o ON o.id = i.organization_id
  WHERE i.token = p_token
  UNION ALL
  SELECT c.name, c.email, 'owner'::text, c.status, c.expires_at
  FROM public.admin_club_invitations c
  WHERE c.token = p_token;
$$;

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

  INSERT INTO public.organization_members (organization_id, user_id, role, invited_by)
  VALUES (v_invitation.organization_id, auth.uid(), v_invitation.role, v_invitation.invited_by)
  ON CONFLICT (organization_id, user_id) DO UPDATE SET role = EXCLUDED.role;
  UPDATE public.invitations SET status = 'accepted', accepted_at = now() WHERE id = v_invitation.id;
  RETURN QUERY SELECT v_invitation.organization_id, v_invitation.role;
END;
$$;

CREATE OR REPLACE FUNCTION public.decline_invitation(p_token UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_email TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  SELECT u.email INTO v_user_email FROM auth.users u WHERE u.id = auth.uid();

  UPDATE public.invitations i SET status = 'declined'
    WHERE i.token = p_token AND i.status = 'pending' AND lower(i.email) = lower(v_user_email);
  IF FOUND THEN RETURN; END IF;
  UPDATE public.admin_club_invitations c SET status = 'declined'
    WHERE c.token = p_token AND c.status = 'pending' AND c.email = lower(v_user_email);
  IF FOUND THEN RETURN; END IF;

  IF EXISTS (SELECT 1 FROM public.invitations i WHERE i.token = p_token AND i.status = 'pending')
     OR EXISTS (SELECT 1 FROM public.admin_club_invitations c WHERE c.token = p_token AND c.status = 'pending') THEN
    RAISE EXCEPTION 'This invitation was sent to a different email address';
  END IF;
  RAISE EXCEPTION 'Invitation not found or already used';
END;
$$;

DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.admin_create_club(text,text,integer,integer,text)', 'public.admin_club_invite(uuid,text)',
    'public.admin_club_invitations_list()', 'public.admin_revoke_club_invitation(uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f);
  END LOOP;
END;
$$;
