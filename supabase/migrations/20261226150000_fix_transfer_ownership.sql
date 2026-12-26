-- transfer_ownership() demotes the old owner, and guard_owner_membership rejected
-- exactly that ("Use transfer_ownership() ..."), so every transfer failed.
-- The function now marks its own transaction and the guard lets that demotion through.

CREATE OR REPLACE FUNCTION public.transfer_ownership(p_org_id UUID, p_new_owner_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.organizations
    WHERE id = p_org_id AND owner_id = auth.uid()
    FOR UPDATE
  ) THEN
    RAISE EXCEPTION 'Only the current owner can transfer ownership';
  END IF;

  IF p_new_owner_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You are already the owner';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = p_org_id AND user_id = p_new_owner_user_id
  ) THEN
    RAISE EXCEPTION 'The selected member no longer belongs to this club';
  END IF;

  -- Previous owner becomes a regular member (only one owner per club).
  PERFORM set_config('tmc.transfer_ownership', p_org_id::text, true);
  UPDATE public.organization_members
  SET role = 'member'
  WHERE organization_id = p_org_id AND user_id = auth.uid();
  PERFORM set_config('tmc.transfer_ownership', '', true);

  UPDATE public.organization_members
  SET role = 'owner'
  WHERE organization_id = p_org_id AND user_id = p_new_owner_user_id;

  UPDATE public.organizations
  SET owner_id = p_new_owner_user_id
  WHERE id = p_org_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.transfer_ownership(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_ownership(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_owner_membership_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'owner' AND EXISTS (
      SELECT 1 FROM public.organizations WHERE id = OLD.organization_id
    ) THEN
      RAISE EXCEPTION 'The club owner cannot be removed. Transfer ownership first, or delete the club.';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.role = 'owner' AND NEW.role != 'owner'
     AND coalesce(current_setting('tmc.transfer_ownership', true), '') <> OLD.organization_id::text THEN
    RAISE EXCEPTION 'Use transfer_ownership() to change the club owner.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_owner_membership_change() FROM PUBLIC, anon, authenticated;
