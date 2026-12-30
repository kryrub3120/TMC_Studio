-- TMC Admin: English and Spanish texts of a drill are kept in its draft (admin_drafts.details.translations).
-- No table changes and no data changes: one new check, and admin_save_draft stores one more field.
-- admin_draft_json already returns everything in `details`.

CREATE FUNCTION public.admin_validate_translations(p_translations JSONB)
RETURNS VOID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_locale TEXT;
  v_texts JSONB;
  v_field TEXT;
  v_value JSONB;
BEGIN
  IF p_translations IS NULL THEN
    RETURN;
  END IF;
  IF jsonb_typeof(p_translations) <> 'object' THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;
  FOR v_locale, v_texts IN SELECT * FROM jsonb_each(p_translations) LOOP
    IF v_locale NOT IN ('en', 'es') OR jsonb_typeof(v_texts) <> 'object' THEN
      RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
    END IF;
    FOR v_field, v_value IN SELECT * FROM jsonb_each(v_texts) LOOP
      IF v_field IN ('title', 'description', 'zone') THEN
        IF jsonb_typeof(v_value) <> 'string' OR char_length(v_value #>> '{}') >
          (CASE v_field WHEN 'title' THEN 500 WHEN 'zone' THEN 1000 ELSE 20000 END) THEN
          RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
        END IF;
      ELSIF v_field IN ('steps', 'coaching', 'mistakes', 'easier', 'harder', 'variants') THEN
        IF jsonb_typeof(v_value) <> 'array' THEN
          RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
        END IF;
        IF jsonb_array_length(v_value) > 200 THEN
          RAISE EXCEPTION 'draft_limit_exceeded' USING ERRCODE = '22023';
        END IF;
        IF EXISTS (
          SELECT 1 FROM jsonb_array_elements(v_value) AS item
          WHERE jsonb_typeof(item) <> 'string' OR char_length(item #>> '{}') > 8000
        ) THEN
          RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
        END IF;
      ELSE
        RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
      END IF;
    END LOOP;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_validate_translations(JSONB) FROM PUBLIC, anon, authenticated;

-- As in 20261222180000_admin_publish.sql, plus the two places that mention translations.
CREATE OR REPLACE FUNCTION public.admin_save_draft(p_draft JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_owner BOOLEAN;
  v_row public.admin_drafts;
  v_id TEXT;
  v_kind TEXT;
  v_revision INTEGER;
  v_project_id TEXT;
  v_board JSONB;
  v_details JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  v_owner := public.admin_is_owner();
  IF NOT v_owner AND NOT public.admin_has_any_role() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  PERFORM public.admin_validate_draft(p_draft);
  PERFORM public.admin_validate_translations(p_draft -> 'translations');

  v_id := p_draft ->> 'id';
  v_kind := p_draft ->> 'kind';
  v_revision := (p_draft ->> 'revision')::integer;
  v_project_id := CASE
    WHEN jsonb_typeof(p_draft -> 'projectId') = 'string' THEN p_draft ->> 'projectId'
    ELSE NULL
  END;
  v_board := CASE
    WHEN jsonb_typeof(p_draft -> 'board') = 'object' THEN p_draft -> 'board'
    ELSE NULL
  END;

  SELECT coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) INTO v_details
  FROM jsonb_each_text(p_draft) AS e
  WHERE e.value <> '' AND e.key IN
    ('format', 'rondoType', 'positional', 'fieldShape', 'side', 'solutionType', 'throwDirection');
  IF coalesce(p_draft -> 'translations', '{}'::jsonb) <> '{}'::jsonb THEN
    v_details := v_details || jsonb_build_object('translations', p_draft -> 'translations');
  END IF;

  IF NOT v_owner AND NOT public.admin_has_role(v_kind) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  -- Serializuje równoległe zapisy tego samego id (także pierwszy insert).
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('public.admin_drafts:' || v_id, 0)
  );

  SELECT * INTO v_row
  FROM public.admin_drafts d
  WHERE d.id = v_id
  FOR UPDATE;

  IF NOT FOUND THEN
    IF v_revision <> 0 THEN
      RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
    END IF;

    INSERT INTO public.admin_drafts (
      id, kind, author_id, revision, title, description, players, zone, phase, unit, goal, age, level,
      steps, coaching, mistakes, easier, harder, variants,
      access, project_id, board, details
    ) VALUES (
      v_id, v_kind, v_user_id, 1,
      p_draft ->> 'title', p_draft ->> 'description', p_draft ->> 'players', p_draft ->> 'zone',
      coalesce(p_draft ->> 'phase', ''), coalesce(p_draft ->> 'unit', ''), coalesce(p_draft ->> 'goal', ''),
      coalesce(p_draft ->> 'age', ''), coalesce(p_draft ->> 'level', ''),
      p_draft -> 'steps', p_draft -> 'coaching', p_draft -> 'mistakes', p_draft -> 'easier',
      p_draft -> 'harder', p_draft -> 'variants',
      p_draft ->> 'access', v_project_id, v_board, v_details
    )
    RETURNING * INTO v_row;
  ELSE
    -- Tylko owner albo autor z bieżącą (nie cofniętą) rolą w bibliotece szkicu.
    IF NOT v_owner
       AND NOT (v_row.author_id = v_user_id AND public.admin_has_role(v_row.kind)) THEN
      RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
    END IF;

    IF v_row.kind <> v_kind THEN
      RAISE EXCEPTION 'draft_kind_immutable' USING ERRCODE = '22023';
    END IF;

    IF v_revision <> v_row.revision THEN
      RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
    END IF;


    UPDATE public.admin_drafts
    SET title = p_draft ->> 'title',
        description = p_draft ->> 'description',
        players = p_draft ->> 'players',
        zone = p_draft ->> 'zone',
        phase = coalesce(p_draft ->> 'phase', ''),
        unit = coalesce(p_draft ->> 'unit', ''),
        goal = coalesce(p_draft ->> 'goal', ''),
        age = coalesce(p_draft ->> 'age', ''),
        level = coalesce(p_draft ->> 'level', ''),
        steps = p_draft -> 'steps',
        coaching = p_draft -> 'coaching',
        mistakes = p_draft -> 'mistakes',
        easier = p_draft -> 'easier',
        harder = p_draft -> 'harder',
        variants = p_draft -> 'variants',
        access = p_draft ->> 'access',
        project_id = v_project_id,
        board = v_board,
        details = v_details,
        revision = v_row.revision + 1,
        updated_at = pg_catalog.clock_timestamp()
    WHERE id = v_id
      AND revision = v_row.revision
    RETURNING * INTO v_row;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
    END IF;
  END IF;

  RETURN public.admin_draft_json(v_row);
END;
$$;
