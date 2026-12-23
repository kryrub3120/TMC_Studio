-- TMC Admin: manual Pro for a person, and club seats / access given from the panel.
-- profiles.subscription_tier stays the effective plan the app reads. The plan the server wrote
-- (Stripe webhook) is remembered separately, so a grant survives Stripe events and ends cleanly.

CREATE TABLE public.access_grants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  expires_at      TIMESTAMPTZ NOT NULL,
  reason          TEXT NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  granted_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Set when it is taken back or has run out and the plan was recalculated.
  ended_at        TIMESTAMPTZ,
  -- A person gets Pro, a club gets Team access.
  CONSTRAINT access_grants_one_target CHECK ((user_id IS NULL) <> (organization_id IS NULL))
);
CREATE UNIQUE INDEX access_grants_one_per_user ON public.access_grants (user_id) WHERE ended_at IS NULL;
CREATE UNIQUE INDEX access_grants_one_per_club ON public.access_grants (organization_id) WHERE ended_at IS NULL;

CREATE TABLE public.admin_base_tiers (
  user_id    UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  tier       TEXT NOT NULL,
  expires_at TIMESTAMPTZ
);

CREATE TABLE public.admin_club_settings (
  organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  seat_limit      INTEGER NOT NULL CHECK (seat_limit BETWEEN 1 AND 500)
);

ALTER TABLE public.access_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_base_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_club_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.access_grants, public.admin_base_tiers, public.admin_club_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.access_grants, public.admin_club_settings TO service_role;

-- Runs on every server write of the plan (the Stripe webhook, an operator): remembers what was
-- written and keeps Pro while a grant is active. Clients cannot change these columns at all.
CREATE FUNCTION public.apply_access_grant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_until TIMESTAMPTZ;
BEGIN
  IF coalesce(current_setting('role', true), '') IN ('authenticated', 'anon')
     OR coalesce(current_setting('tmc.recompute', true), '') = 'on' THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.admin_base_tiers (user_id, tier, expires_at)
    SELECT NEW.id, coalesce(NEW.subscription_tier, 'free'), NEW.subscription_expires_at
    WHERE EXISTS (SELECT 1 FROM public.access_grants g WHERE g.user_id = NEW.id AND g.ended_at IS NULL)
  ON CONFLICT (user_id) DO UPDATE SET tier = excluded.tier, expires_at = excluded.expires_at;

  SELECT g.expires_at INTO v_until FROM public.access_grants g
    WHERE g.user_id = NEW.id AND g.ended_at IS NULL AND g.expires_at > now();
  IF v_until IS NOT NULL THEN
    IF coalesce(NEW.subscription_tier, 'free') = 'free' THEN
      NEW.subscription_tier := 'pro';
      NEW.subscription_expires_at := v_until;
    ELSIF NEW.subscription_tier = 'pro' AND NEW.subscription_expires_at < v_until THEN
      NEW.subscription_expires_at := v_until;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- The name sorts after profiles_server_columns, so the client guard runs first.
CREATE TRIGGER profiles_zz_access_grant
  BEFORE UPDATE OF subscription_tier, subscription_expires_at ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.apply_access_grant();

-- Writes the plan from the remembered base and the active grant.
CREATE FUNCTION public.recompute_plan(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_base public.admin_base_tiers%ROWTYPE;
  v_until TIMESTAMPTZ;
  v_tier TEXT;
  v_expires TIMESTAMPTZ;
BEGIN
  SELECT * INTO v_base FROM public.admin_base_tiers WHERE user_id = p_user_id;
  IF v_base.user_id IS NULL THEN
    RETURN;
  END IF;
  v_tier := v_base.tier;
  v_expires := v_base.expires_at;
  SELECT g.expires_at INTO v_until FROM public.access_grants g
    WHERE g.user_id = p_user_id AND g.ended_at IS NULL AND g.expires_at > now();
  IF v_until IS NOT NULL THEN
    IF v_tier = 'free' THEN
      v_tier := 'pro';
      v_expires := v_until;
    ELSIF v_tier = 'pro' AND v_expires < v_until THEN
      v_expires := v_until;
    END IF;
  END IF;
  PERFORM set_config('tmc.recompute', 'on', true);
  UPDATE public.profiles SET subscription_tier = v_tier, subscription_expires_at = v_expires WHERE id = p_user_id;
  PERFORM set_config('tmc.recompute', 'off', true);
END;
$$;

-- Ends one grant and puts the person back on their own plan.
CREATE FUNCTION public.end_grant(p_grant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user UUID;
BEGIN
  UPDATE public.access_grants SET ended_at = now() WHERE id = p_grant_id AND ended_at IS NULL
    RETURNING user_id INTO v_user;
  IF v_user IS NOT NULL THEN
    PERFORM public.recompute_plan(v_user);
    DELETE FROM public.admin_base_tiers WHERE user_id = v_user;
  END IF;
END;
$$;

-- Called every few minutes by the scheduled Netlify function.
CREATE FUNCTION public.expire_access_grants()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID;
  v_count INTEGER := 0;
BEGIN
  FOR v_id IN SELECT id FROM public.access_grants WHERE ended_at IS NULL AND expires_at <= now() LOOP
    PERFORM public.end_grant(v_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

CREATE FUNCTION public.admin_grant_pro(p_user_id UUID, p_days INTEGER, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_days IS NULL OR p_days NOT IN (30, 90, 365) OR btrim(coalesce(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'invalid_grant' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'person_not_found' USING ERRCODE = 'P0002';
  END IF;

  PERFORM public.end_grant(g.id) FROM public.access_grants g WHERE g.user_id = p_user_id AND g.ended_at IS NULL;
  INSERT INTO public.admin_base_tiers (user_id, tier, expires_at)
    SELECT id, coalesce(subscription_tier, 'free'), subscription_expires_at FROM public.profiles WHERE id = p_user_id
  ON CONFLICT (user_id) DO UPDATE SET tier = excluded.tier, expires_at = excluded.expires_at;
  INSERT INTO public.access_grants (user_id, expires_at, reason, granted_by)
    VALUES (p_user_id, now() + make_interval(days => p_days), left(btrim(p_reason), 500), auth.uid());
  PERFORM public.recompute_plan(p_user_id);
  INSERT INTO public.admin_audit_log (actor_id, action, target, reason, details)
    VALUES (auth.uid(), 'pro_granted', (SELECT email FROM public.profiles WHERE id = p_user_id),
      left(btrim(p_reason), 500), jsonb_build_object('days', p_days));
END;
$$;

CREATE FUNCTION public.admin_end_grant(p_grant_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    SELECT auth.uid(), 'grant_ended', coalesce(p.email, o.name)
    FROM public.access_grants g
    LEFT JOIN public.profiles p ON p.id = g.user_id
    LEFT JOIN public.organizations o ON o.id = g.organization_id
    WHERE g.id = p_grant_id AND g.ended_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'grant_not_found' USING ERRCODE = 'P0002';
  END IF;
  PERFORM public.end_grant(p_grant_id);
END;
$$;

CREATE FUNCTION public.admin_user_grant(p_user_id UUID)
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
  RETURN jsonb_build_object('grant', (
    SELECT jsonb_build_object('id', g.id, 'until', g.expires_at, 'reason', g.reason)
    FROM public.access_grants g
    WHERE g.user_id = p_user_id AND g.ended_at IS NULL AND g.expires_at > now()));
END;
$$;

CREATE FUNCTION public.admin_clubs()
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

CREATE FUNCTION public.admin_set_club_seats(p_organization_id UUID, p_seats INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_seats IS NULL OR p_seats NOT BETWEEN 1 AND 500 THEN
    RAISE EXCEPTION 'invalid_seats' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.admin_club_settings (organization_id, seat_limit) VALUES (p_organization_id, p_seats)
  ON CONFLICT (organization_id) DO UPDATE SET seat_limit = excluded.seat_limit;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'club_seats', (SELECT name FROM public.organizations WHERE id = p_organization_id),
      jsonb_build_object('seats', p_seats));
END;
$$;

CREATE FUNCTION public.admin_grant_club(p_organization_id UUID, p_days INTEGER, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_days IS NULL OR p_days NOT IN (30, 90, 365) OR btrim(coalesce(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'invalid_grant' USING ERRCODE = '22023';
  END IF;
  UPDATE public.access_grants SET ended_at = now() WHERE organization_id = p_organization_id AND ended_at IS NULL;
  INSERT INTO public.access_grants (organization_id, expires_at, reason, granted_by)
    VALUES (p_organization_id, now() + make_interval(days => p_days), left(btrim(p_reason), 500), auth.uid());
  INSERT INTO public.admin_audit_log (actor_id, action, target, reason, details)
    VALUES (auth.uid(), 'club_access', (SELECT name FROM public.organizations WHERE id = p_organization_id),
      left(btrim(p_reason), 500), jsonb_build_object('days', p_days));
END;
$$;

-- The person's boards stay theirs. The club owner cannot be removed.
CREATE FUNCTION public.admin_remove_club_member(p_organization_id UUID, p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  DELETE FROM public.organization_members m
    USING public.organizations o
    WHERE o.id = m.organization_id AND m.organization_id = p_organization_id
      AND m.user_id = p_user_id AND m.user_id <> o.owner_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'member_not_found' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'club_member_removed', (SELECT email FROM public.profiles WHERE id = p_user_id),
      jsonb_build_object('club', (SELECT name FROM public.organizations WHERE id = p_organization_id)));
END;
$$;

-- A club also has access while the panel has granted it.
CREATE OR REPLACE FUNCTION public.get_my_club_access()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT m.organization_id
  FROM public.organization_members m
  JOIN public.organizations o ON o.id = m.organization_id
  JOIN public.profiles owner_profile ON owner_profile.id = o.owner_id
  WHERE auth.uid() IS NOT NULL
    AND m.user_id = auth.uid()
    AND ((owner_profile.subscription_tier = 'team'
          AND (owner_profile.subscription_expires_at IS NULL
               OR owner_profile.subscription_expires_at > now()))
         OR EXISTS (SELECT 1 FROM public.access_grants g
                    WHERE g.organization_id = o.id AND g.ended_at IS NULL AND g.expires_at > now()))
  ORDER BY m.created_at
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.apply_access_grant() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recompute_plan(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.end_grant(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.expire_access_grants() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_access_grants() TO service_role;
DO $$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.admin_grant_pro(uuid,integer,text)', 'public.admin_end_grant(uuid)', 'public.admin_user_grant(uuid)',
    'public.admin_clubs()', 'public.admin_set_club_seats(uuid,integer)', 'public.admin_grant_club(uuid,integer,text)',
    'public.admin_remove_club_member(uuid,uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f);
  END LOOP;
END;
$$;
