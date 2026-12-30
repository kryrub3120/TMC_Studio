-- TMC Admin: a draft that is not on a site can be deleted. The owner deletes any, an author their own.
-- Adds one function. Changes no table and no existing row.
-- A drill taken off the site goes with its hidden public row, which frees its title and address.
-- A drill that a coach saved or planned, or that is in a collection, stays: deleting it would change their data.

CREATE FUNCTION public.admin_delete_draft(p_id TEXT, p_revision INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.admin_drafts;
  v_publication public.admin_publications;
  v_drill public.drills;
BEGIN
  -- The same lock as admin_begin_publish, so a draft is never deleted while its code is being reserved.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('public.admin_publications', 0));
  SELECT * INTO v_row FROM public.admin_drafts d WHERE d.id = p_id FOR UPDATE;
  -- Missing and foreign look the same.
  IF auth.uid() IS NULL OR v_row.id IS NULL OR NOT (public.admin_is_owner()
       OR (v_row.author_id = auth.uid() AND public.admin_has_role(v_row.kind))) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_revision IS DISTINCT FROM v_row.revision THEN
    RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
  END IF;

  SELECT * INTO v_publication FROM public.admin_publications p WHERE p.draft_id = p_id FOR UPDATE;
  IF v_publication.draft_id IS NOT NULL THEN
    SELECT * INTO v_drill FROM public.drills d WHERE d.code = v_publication.code FOR UPDATE;
    IF v_publication.status = 'published' OR v_drill.status = 'ready' THEN
      RAISE EXCEPTION 'still_published' USING ERRCODE = '55000';
    END IF;
    IF EXISTS (SELECT 1 FROM public.saved_drills s WHERE s.drill_id = v_drill.id)
       OR EXISTS (SELECT 1 FROM public.training_plan_items i WHERE i.drill_id = v_drill.id)
       OR EXISTS (SELECT 1 FROM public.collection_items c WHERE c.drill_id = v_drill.id) THEN
      RAISE EXCEPTION 'drill_in_use' USING ERRCODE = '55000';
    END IF;
    DELETE FROM public.drills WHERE id = v_drill.id;
    DELETE FROM public.admin_publications WHERE draft_id = p_id;
  END IF;

  DELETE FROM public.admin_drafts WHERE id = p_id;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'drill_draft_deleted', left(coalesce(nullif(btrim(v_row.title), ''), p_id), 200),
      jsonb_strip_nulls(jsonb_build_object('kind', v_row.kind, 'revision', v_row.revision, 'code', v_publication.code)));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_draft(TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_draft(TEXT, INTEGER) TO authenticated;
