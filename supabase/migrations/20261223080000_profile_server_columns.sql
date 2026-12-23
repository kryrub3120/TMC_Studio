-- Profiles: some columns are maintained by the server only (service_role and
-- SECURITY DEFINER functions).
--
-- SECURITY INVOKER on purpose: current_user is then the role doing the write.
CREATE FUNCTION public.profile_server_columns()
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
       OR NEW.team_id IS NOT NULL
       OR NEW.email IS DISTINCT FROM auth.email() THEN
      RAISE EXCEPTION 'profile_column_protected' USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
     OR NEW.subscription_expires_at IS DISTINCT FROM OLD.subscription_expires_at
     OR NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
     OR NEW.team_id IS DISTINCT FROM OLD.team_id
     OR (NEW.email IS DISTINCT FROM OLD.email AND NEW.email IS DISTINCT FROM auth.email()) THEN
    RAISE EXCEPTION 'profile_column_protected' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.profile_server_columns() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER profiles_server_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profile_server_columns();
