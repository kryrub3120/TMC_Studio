-- The first Team tables, replaced by organizations and squads. Nothing reads or writes them.
-- Cannot be undone; it stops if any of them turns out to hold something.
BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.teams)
     OR EXISTS (SELECT 1 FROM public.team_members)
     OR EXISTS (SELECT 1 FROM public.team_invites)
     OR EXISTS (SELECT 1 FROM public.profiles WHERE team_id IS NOT NULL) THEN
    RAISE EXCEPTION 'the old team tables are not empty';
  END IF;
END $$;

-- The same guard as before, without the column that goes.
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

REVOKE ALL ON FUNCTION public.profile_server_columns() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.profiles DROP COLUMN team_id;
-- No CASCADE: anything else still leaning on them must fail here.
DROP TABLE public.team_invites, public.team_members, public.teams;

COMMIT;
