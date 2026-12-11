-- Persist the entire Rondopedia plan in one transaction. Replacing the order
-- row by row would collide with the unique (plan_id, position) constraint.
ALTER TABLE public.training_plans ADD COLUMN goal TEXT;

CREATE OR REPLACE FUNCTION public.enforce_free_plan_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF public.has_library_access(NEW.library) THEN
    RETURN NEW;
  END IF;

  -- Two concurrent requests for the last Free slot must not both see it.
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    'training_plans:' || NEW.user_id::text || ':' || NEW.library, 0
  ));
  IF (SELECT count(*) FROM public.training_plans p
      WHERE p.user_id = NEW.user_id AND p.library = NEW.library) >= 3 THEN
    RAISE EXCEPTION 'plan_limit_reached' USING ERRCODE = 'P0001', HINT = 'free_limit_3';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.save_training_plan(
  p_id UUID, p_expected_updated_at TIMESTAMPTZ, p_name TEXT,
  p_date DATE, p_group TEXT, p_goal TEXT, p_items JSONB
)
RETURNS public.training_plans
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_plan public.training_plans;
  v_previous UUID[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) > 32767 THEN
    RAISE EXCEPTION 'invalid_plan_items' USING ERRCODE = '22023';
  END IF;
  IF p_goal IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.dictionary_terms WHERE list = 'rondo_goal' AND code = p_goal
  ) THEN
    RAISE EXCEPTION 'invalid_plan_goal' USING ERRCODE = '22023';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.training_plans (user_id, library, kind, name, plan_date, age_group, goal)
    VALUES (v_user_id, 'rondo', 'session', trim(p_name), p_date, p_group, p_goal)
    RETURNING * INTO v_plan;
  ELSE
    UPDATE public.training_plans
    SET name = trim(p_name), plan_date = p_date, age_group = p_group, goal = p_goal,
        updated_at = clock_timestamp()
    WHERE id = p_id AND user_id = v_user_id AND library = 'rondo' AND updated_at = p_expected_updated_at
    RETURNING * INTO v_plan;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'plan_changed' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  SELECT array_agg(DISTINCT drill_id) FILTER (WHERE drill_id IS NOT NULL) INTO v_previous
    FROM public.training_plan_items WHERE plan_id = v_plan.id;
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS value
    WHERE value->>'drill_id' IS NOT NULL
      AND NOT coalesce((value->>'drill_id')::uuid = ANY(v_previous), false)
      AND NOT EXISTS (
        SELECT 1 FROM public.drills
        WHERE id = (value->>'drill_id')::uuid AND library = 'rondo'
      )
  ) THEN
    RAISE EXCEPTION 'invalid_plan_drill' USING ERRCODE = '22023';
  END IF;

  DELETE FROM public.training_plan_items WHERE plan_id = v_plan.id;
  INSERT INTO public.training_plan_items (id, plan_id, drill_id, position, minutes, custom_title, notes)
  SELECT coalesce((value->>'id')::uuid, gen_random_uuid()), v_plan.id,
         (value->>'drill_id')::uuid, ordinality - 1, (value->>'minutes')::smallint,
         nullif(trim(value->>'custom_title'), ''), value->>'notes'
  FROM jsonb_array_elements(p_items) WITH ORDINALITY AS item(value, ordinality);

  RETURN v_plan;
END;
$$;

REVOKE ALL ON FUNCTION public.save_training_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_training_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB) TO authenticated;
