-- TMC Admin money actions (refunds, cancellations, discount codes): each is written to the change
-- log before Stripe is asked and after it answers. The log takes no e-mail and no card data.
CREATE FUNCTION public.admin_money_log(p_action TEXT, p_target TEXT, p_details JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.admin_require_owner();
  IF p_action IS NULL OR p_action !~ '^money_[a-z_]{3,40}$' THEN
    RAISE EXCEPTION 'invalid_action' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), p_action, left(p_target, 200), coalesce(p_details, '{}'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_money_log(TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_money_log(TEXT, TEXT, JSONB) TO authenticated;
