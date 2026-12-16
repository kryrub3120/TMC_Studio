CREATE FUNCTION public.save_match_plan(
  p_id UUID, p_expected_updated_at TIMESTAMPTZ, p_name TEXT,
  p_date DATE, p_opponent TEXT, p_notes TEXT, p_items JSONB
)
RETURNS public.training_plans
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_plan public.training_plans;

BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) > 5 THEN
    RAISE EXCEPTION 'invalid_plan_items' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS value
    GROUP BY value->>'zone'
    HAVING count(*) > 1 OR coalesce(value->>'zone', '') NOT IN ('high','middle','low','ultra_low','several')
  ) THEN
    RAISE EXCEPTION 'invalid_match_zone' USING ERRCODE = '22023';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.training_plans (user_id, library, kind, name, plan_date, opponent, notes)
    VALUES (v_user_id, 'throwin', 'match', trim(p_name), p_date, p_opponent, p_notes)
    RETURNING * INTO v_plan;
  ELSE
    UPDATE public.training_plans
    SET name = trim(p_name), plan_date = p_date, opponent = p_opponent, notes = p_notes,
        updated_at = clock_timestamp()
    WHERE id = p_id AND user_id = v_user_id AND library = 'throwin' AND updated_at = p_expected_updated_at
    RETURNING * INTO v_plan;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'plan_changed' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS value
    WHERE NOT EXISTS (
      SELECT 1 FROM public.drills d JOIN public.throwin_details t ON t.drill_id = d.id
      WHERE d.id = (value->>'drill_id')::uuid AND d.library = 'throwin'
        AND t.zone IN (value->>'zone', 'several')
        AND (d.access = 'free' OR public.has_library_access('throwin'))
    ) AND NOT EXISTS (
      SELECT 1 FROM public.training_plan_items i WHERE i.plan_id = v_plan.id
        AND i.drill_id = (value->>'drill_id')::uuid AND i.zone = value->>'zone'
    )
  ) THEN
    RAISE EXCEPTION 'invalid_plan_drill' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.training_plan_items WHERE plan_id = v_plan.id;
  INSERT INTO public.training_plan_items (id, plan_id, drill_id, position, zone, signal, custom_title, notes)
  SELECT coalesce((value->>'id')::uuid, gen_random_uuid()), v_plan.id,
         (value->>'drill_id')::uuid, ordinality - 1, value->>'zone', nullif(trim(value->>'signal'), ''),
         nullif(trim(value->>'custom_title'), ''), value->>'notes'
  FROM jsonb_array_elements(p_items) WITH ORDINALITY AS item(value, ordinality);

  RETURN v_plan;
END;
$$;

REVOKE ALL ON FUNCTION public.save_match_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_match_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB) TO authenticated;
