-- Extend private editorial drafts only. CREATE OR REPLACE preserves the RPC grants.
ALTER TABLE public.admin_library_roles
  DROP CONSTRAINT admin_library_roles_library_check,
  ADD CONSTRAINT admin_library_roles_library_check CHECK (library IN ('rondo', 'throwin', 'defence'));

ALTER TABLE public.admin_drafts
  DROP CONSTRAINT admin_drafts_kind_check,
  ADD CONSTRAINT admin_drafts_kind_check CHECK (kind IN ('rondo', 'throwin', 'defence')),
  ADD COLUMN phase TEXT NOT NULL DEFAULT '',
  ADD COLUMN unit TEXT NOT NULL DEFAULT '',
  ADD COLUMN age TEXT NOT NULL DEFAULT '',
  ADD COLUMN level TEXT NOT NULL DEFAULT '',
  ADD COLUMN goal TEXT NOT NULL DEFAULT '',
  ADD CONSTRAINT admin_defence_only CHECK (kind = 'defence' OR (phase = '' AND unit = '' AND goal = '' AND age = '' AND level = ''));

CREATE OR REPLACE FUNCTION public.admin_has_role(p_kind TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND coalesce(p_kind, '') IN ('rondo', 'throwin', 'defence')
    AND EXISTS (
      SELECT 1
      FROM public.admin_library_roles r
      WHERE r.user_id = auth.uid()
        AND r.library = p_kind
        AND r.role IN ('editor', 'publisher')
        AND r.revoked_at IS NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.admin_validate_draft(p_draft JSONB)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  v_field TEXT;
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
  FOREACH v_field IN ARRAY ARRAY['phase', 'unit', 'goal', 'age', 'level'] LOOP
    IF p_draft ? v_field AND (
      jsonb_typeof(p_draft -> v_field) IS DISTINCT FROM 'string'
      OR (p_draft ->> v_field <> '' AND (
        p_draft ->> 'kind' <> 'defence' OR NOT EXISTS (
          SELECT 1 FROM public.dictionary_terms
          WHERE list = CASE WHEN v_field IN ('age', 'level') THEN v_field ELSE 'defence_' || v_field END AND code = p_draft ->> v_field
        )
      ))
    ) THEN
      RAISE EXCEPTION 'invalid_draft_field' USING ERRCODE = '22023';
    END IF;
  END LOOP;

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

CREATE OR REPLACE FUNCTION public.admin_access()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_owner BOOLEAN;
  v_kinds JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  v_owner := public.admin_is_owner();

  IF v_owner THEN
    v_kinds := '["rondo","throwin","defence"]'::jsonb;
  ELSE
    SELECT coalesce(jsonb_agg(k.library ORDER BY k.library), '[]'::jsonb)
    INTO v_kinds
    FROM (
      SELECT DISTINCT r.library
      FROM public.admin_library_roles r
      WHERE r.user_id = v_user_id
        AND r.role IN ('editor', 'publisher')
        AND r.revoked_at IS NULL
    ) AS k;
  END IF;

  RETURN jsonb_build_object('owner', v_owner, 'kinds', v_kinds);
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
      jsonb_build_object(
        'id', d.id,
        'kind', d.kind,
        'revision', d.revision,
        'title', d.title,
        'description', d.description,
        'players', d.players,
        'zone', d.zone,
        'steps', d.steps,
        'coaching', d.coaching,
        'mistakes', d.mistakes,
        'easier', d.easier,
        'harder', d.harder,
        'variants', d.variants,
        'access', d.access,
        'projectId', d.project_id,
        'board', d.board
      ) || CASE WHEN d.kind = 'defence' THEN
        jsonb_build_object('phase', d.phase, 'unit', d.unit, 'goal', d.goal,
        'age', d.age, 'level', d.level)
      ELSE '{}'::jsonb END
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
      access, project_id, board
    ) VALUES (
      v_id, v_kind, v_user_id, 1,
      p_draft ->> 'title', p_draft ->> 'description', p_draft ->> 'players', p_draft ->> 'zone',
      coalesce(p_draft ->> 'phase', ''), coalesce(p_draft ->> 'unit', ''), coalesce(p_draft ->> 'goal', ''),
      coalesce(p_draft ->> 'age', ''), coalesce(p_draft ->> 'level', ''),
      p_draft -> 'steps', p_draft -> 'coaching', p_draft -> 'mistakes', p_draft -> 'easier',
      p_draft -> 'harder', p_draft -> 'variants',
      p_draft ->> 'access', v_project_id, v_board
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
        revision = v_row.revision + 1,
        updated_at = pg_catalog.clock_timestamp()
    WHERE id = v_id
      AND revision = v_row.revision
    RETURNING * INTO v_row;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'kind', v_row.kind,
    'revision', v_row.revision,
    'title', v_row.title,
    'description', v_row.description,
    'players', v_row.players,
    'zone', v_row.zone,
    'steps', v_row.steps,
    'coaching', v_row.coaching,
    'mistakes', v_row.mistakes,
    'easier', v_row.easier,
    'harder', v_row.harder,
    'variants', v_row.variants,
    'access', v_row.access,
    'projectId', v_row.project_id,
    'board', v_row.board
  ) || CASE WHEN v_row.kind = 'defence' THEN
    jsonb_build_object('phase', v_row.phase, 'unit', v_row.unit, 'goal', v_row.goal,
        'age', v_row.age, 'level', v_row.level)
  ELSE '{}'::jsonb END;
END;
$$;
