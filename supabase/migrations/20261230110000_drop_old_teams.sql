-- The first Team tables. Nothing reads or writes them since the release that moved
-- the Stripe webhook and the app to organizations (20261229100000_squads.sql).
BEGIN;

CREATE OR REPLACE FUNCTION public.profile_server_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF coalesce(NEW.subscription_tier, 'free') <> 'free'
       OR NEW.subscription_expires_at IS NOT NULL
       OR NEW.stripe_customer_id IS NOT NULL
       OR NEW.email IS DISTINCT FROM auth.email() THEN
      RAISE EXCEPTION 'profile_column_protected' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     OR NEW.subscription_expires_at IS DISTINCT FROM OLD.subscription_expires_at
     OR NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
     OR (NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS DISTINCT FROM auth.email()) THEN
    RAISE EXCEPTION 'profile_column_protected' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS team_id;
-- One statement: their policies point at each other.
DROP TABLE IF EXISTS public.team_invites, public.team_members, public.teams;

COMMIT;
