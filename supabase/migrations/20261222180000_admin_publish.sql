-- TMC Admin: publish a draft straight to Rondopedia, Throwinpedia or Defensopedia.
--   * drafts carry every field the public library needs (rondos and throw-ins lacked most of them),
--   * admin_publications links a draft to its permanent drill code and publication state,
--   * only the owner publishes. The public tables are still written by the server (service_role) only.

ALTER TABLE public.admin_drafts
  DROP CONSTRAINT admin_defence_only,
  ADD CONSTRAINT admin_defence_only CHECK (kind = 'defence' OR (phase = '' AND unit = '')),
  ADD COLUMN details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object');

CREATE TABLE public.admin_publications (
  draft_id    TEXT PRIMARY KEY REFERENCES public.admin_drafts(id),
  code        TEXT NOT NULL UNIQUE CHECK (code ~ '^[RAD]-[0-9]{3}$'),
  status      TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved', 'published', 'hidden')),
  revision    INTEGER,
  slug        TEXT,
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_publications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_publications FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, UPDATE ON TABLE public.admin_publications TO service_role;

-- One shape of a draft for every RPC. Optional fields appear only when they are filled in.
CREATE FUNCTION public.admin_draft_json(p_row public.admin_drafts)
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'id', p_row.id, 'kind', p_row.kind, 'revision', p_row.revision,
    'title', p_row.title, 'description', p_row.description, 'players', p_row.players, 'zone', p_row.zone,
    'steps', p_row.steps, 'coaching', p_row.coaching, 'mistakes', p_row.mistakes,
    'easier', p_row.easier, 'harder', p_row.harder, 'variants', p_row.variants,
    'access', p_row.access, 'projectId', p_row.project_id, 'board', p_row.board
  ) || CASE WHEN p_row.kind = 'defence' THEN
    jsonb_build_object('phase', p_row.phase, 'unit', p_row.unit, 'goal', p_row.goal,
      'age', p_row.age, 'level', p_row.level)
  ELSE
    jsonb_strip_nulls(jsonb_build_object('goal', nullif(p_row.goal, ''),
      'age', nullif(p_row.age, ''), 'level', nullif(p_row.level, '')))
  END || p_row.details;
$$;

CREATE OR REPLACE FUNCTION public.admin_validate_draft(p_draft JSONB)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  v_field TEXT;
  v_list TEXT;
  v_kinds TEXT[];
  v_id TEXT;
  v_revision_text TEXT;
BEGIN
  IF p_draft IS NULL OR jsonb_typeof(p_draft) <> 'object' THEN
    RAISE EXCEPTION 'invalid_draft' USING ERRCODE = '22023';
  END IF;

  IF octet_length(p_draft::text) > 6291456 THEN
    RAISE EXCEPTION 'draft_too_large' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'id') IS DISTINCT FROM 'string' THEN
    RAISE EXCEPTION 'invalid_draft_id' USING ERRCODE = '22023';
  END IF;
  v_id := p_draft ->> 'id';
  IF char_length(v_id) < 1
     OR char_length(v_id) > 128
     OR v_id <> btrim(v_id)
     OR v_id ~ '[[:cntrl:]]' THEN
    RAISE EXCEPTION 'invalid_draft_id' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'kind') IS DISTINCT FROM 'string'
     OR coalesce(p_draft ->> 'kind', '') NOT IN ('rondo', 'throwin', 'defence') THEN
    RAISE EXCEPTION 'invalid_draft_kind' USING ERRCODE = '22023';
  END IF;

  v_revision_text := p_draft ->> 'revision';
  IF jsonb_typeof(p_draft -> 'revision') IS DISTINCT FROM 'number'
     OR v_revision_text IS NULL
     OR v_revision_text !~ '^[0-9]{1,9}$' THEN
    RAISE EXCEPTION 'invalid_draft_revision' USING ERRCODE = '22023';
  END IF;

  -- Incomplete drafts may omit these fields. Supplied codes must match the public dictionary.
  FOR v_field, v_list, v_kinds IN
    SELECT * FROM (VALUES
      ('phase',          'defence_phase',   ARRAY['defence']),
      ('unit',           'defence_unit',    ARRAY['defence']),
      ('rondoType',      'rondo_type',      ARRAY['rondo']),
      ('positional',     'positional',      ARRAY['rondo']),
      ('fieldShape',     'field_shape',     ARRAY['rondo']),
      ('side',           'side',            ARRAY['throwin']),
      ('solutionType',   'solution_type',   ARRAY['throwin']),
      ('throwDirection', 'throw_direction', ARRAY['throwin']),
      ('goal',           (p_draft ->> 'kind') || '_goal', ARRAY['rondo', 'throwin', 'defence']),
      ('age',            'age',             ARRAY['rondo', 'throwin', 'defence']),
      ('level',          'level',           ARRAY['rondo', 'throwin', 'defence'])
    ) AS f (field, list, kinds)
  LOOP
    IF pg_catalog.jsonb_exists(p_draft, v_field) AND (
      jsonb_typeof(p_draft -> v_field) IS DISTINCT FROM 'string'
      OR (p_draft ->> v_field <> '' AND (
        p_draft ->> 'kind' <> ALL (v_kinds) OR NOT EXISTS (
          SELECT 1 FROM public.dictionary_terms WHERE list = v_list AND code = p_draft ->> v_field
        )
      ))
    ) THEN
      RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
    END IF;
  END LOOP;
  IF pg_catalog.jsonb_exists(p_draft, 'format') AND (
    jsonb_typeof(p_draft -> 'format') IS DISTINCT FROM 'string'
    OR char_length(p_draft ->> 'format') > 50
    OR (p_draft ->> 'format' <> '' AND p_draft ->> 'kind' <> 'rondo')
  ) THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'title') IS DISTINCT FROM 'string'
     OR char_length(p_draft ->> 'title') > 500 THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'description') IS DISTINCT FROM 'string'
     OR char_length(p_draft ->> 'description') > 20000 THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'players') IS DISTINCT FROM 'string'
     OR char_length(p_draft ->> 'players') > 1000 THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_draft -> 'zone') IS DISTINCT FROM 'string'
     OR char_length(p_draft ->> 'zone') > 1000 THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  FOREACH v_field IN ARRAY
    ARRAY['steps', 'coaching', 'mistakes', 'easier', 'harder', 'variants']
  LOOP
    IF jsonb_typeof(p_draft -> v_field) IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
    END IF;
    IF jsonb_array_length(p_draft -> v_field) > 200 THEN
      RAISE EXCEPTION 'draft_limit_exceeded' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_draft -> v_field) AS item
      WHERE jsonb_typeof(item) <> 'string'
         OR char_length(item #>> '{}') > 8000
    ) THEN
      RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
    END IF;
  END LOOP;


  IF jsonb_typeof(p_draft -> 'access') IS DISTINCT FROM 'string'
     OR coalesce(p_draft ->> 'access', '') NOT IN ('free', 'premium') THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF NOT pg_catalog.jsonb_exists(p_draft, 'projectId')
     OR jsonb_typeof(p_draft -> 'projectId') NOT IN ('null', 'string')
     OR (jsonb_typeof(p_draft -> 'projectId') = 'string'
         AND char_length(p_draft ->> 'projectId') > 200) THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;

  IF NOT pg_catalog.jsonb_exists(p_draft, 'board')
     OR jsonb_typeof(p_draft -> 'board') NOT IN ('null', 'object') THEN
    RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(p_draft -> 'board') = 'object' THEN
    PERFORM public.admin_validate_board(p_draft -> 'board');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_drafts()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_owner BOOLEAN;
  v_drafts JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  v_owner := public.admin_is_owner();
  IF NOT v_owner AND NOT public.admin_has_any_role() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(
    jsonb_agg(
      public.admin_draft_json(d)
      ORDER BY d.updated_at DESC, d.id ASC
    ),
    '[]'::jsonb
  )
  INTO v_drafts
  FROM public.admin_drafts d
  WHERE v_owner
     OR (d.author_id = v_user_id AND public.admin_has_role(d.kind));

  RETURN v_drafts;
END;
$$;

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

-- Checks the owner and the revision, then reserves a permanent code. Codes start at 501, because
-- lower ones belong to the Google sheets and 9xx to the samples.
CREATE FUNCTION public.admin_begin_publish(p_draft_id TEXT, p_revision INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.admin_drafts;
  v_code TEXT;
  v_prefix TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_is_owner() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM public.admin_drafts WHERE id = p_draft_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'draft_not_found' USING ERRCODE = 'P0002';
  END IF;
  IF p_revision IS DISTINCT FROM v_row.revision THEN
    RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('public.admin_publications', 0));
  SELECT code INTO v_code FROM public.admin_publications WHERE draft_id = p_draft_id;
  IF v_code IS NULL THEN
    v_prefix := CASE v_row.kind WHEN 'rondo' THEN 'R-' WHEN 'throwin' THEN 'A-' ELSE 'D-' END;
    SELECT v_prefix || n INTO v_code
    FROM pg_catalog.generate_series(501, 899) AS n
    WHERE NOT EXISTS (SELECT 1 FROM public.drills d WHERE d.code = v_prefix || n)
      AND NOT EXISTS (SELECT 1 FROM public.admin_publications p WHERE p.code = v_prefix || n)
    ORDER BY n LIMIT 1;
    IF v_code IS NULL THEN
      RAISE EXCEPTION 'no_free_code' USING ERRCODE = '54000';
    END IF;
    INSERT INTO public.admin_publications (draft_id, code) VALUES (p_draft_id, v_code);
  END IF;

  RETURN jsonb_build_object('code', v_code, 'draft', public.admin_draft_json(v_row));
END;
$$;

CREATE FUNCTION public.admin_list_publications()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_is_owner() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(jsonb_build_object('draftId', p.draft_id, 'code', p.code,
      'status', p.status, 'revision', p.revision, 'slug', p.slug) ORDER BY p.code), '[]'::jsonb)
    FROM public.admin_publications p
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_draft_json(public.admin_drafts) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_begin_publish(TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_publications() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_begin_publish(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_publications() TO authenticated;
