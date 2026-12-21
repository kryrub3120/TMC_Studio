-- =====================================================================
-- TMC Admin — prywatne szkice i uprawnienia (P0 / AC21)
--
-- Zakres:
--   * jeden globalny owner panelu (tabela admin_owners),
--   * role editor / publisher per biblioteka (admin_library_roles),
--   * prywatne szkice admina (admin_drafts) z atomową rewizją,
--   * RPC: admin_access(), admin_list_drafts(), admin_save_draft(jsonb)
--     zgodne z kontraktem Draft z apps/admin/src/types.ts.
--
-- Zasady dostępu:
--   * owner widzi i modyfikuje wszystkie szkice w obu bibliotekach,
--   * editor / publisher działa tylko w swojej bibliotece (rondo | throwin),
--   * szkic widzi i modyfikuje wyłącznie owner albo autor, który nadal ma
--     aktywną rolę w bibliotece szkicu (revoked_at IS NULL),
--   * brak roli = brak dostępu (SQLSTATE 42501 w list/save),
--   * konflikt rewizji = SQLSTATE 40001 / message 'conflict',
--   * zapis nie dotyka public.drills ani innych publicznych tabel treści.
--
-- Bezpieczny bootstrap właściciela i ról (tylko operator, nigdy z aplikacji):
--   1. Sprawdź UUID w auth.users w panelu Supabase / SQL (bez e-maila w repo):
--        select id from auth.users where id = '<zweryfikowany-uuid>';
--   2. Nadaj globalnego ownera (jeden wiersz, tabela singleton) w SQL editor
--      jako operator/postgres albo sesją serwerową (service_role):
--        insert into public.admin_owners (user_id)
--        values ('<zweryfikowany-uuid-z-auth.users>')
--        on conflict (singleton) do update
--          set user_id = excluded.user_id,
--              granted_by = excluded.granted_by,
--              granted_at = now();
--      Aby przekazać ownera: ten sam UPSERT z nowym UUID (poprzedni traci rolę).
--      Nie ma RPC ani grantu INSERT/UPDATE dla authenticated — użytkownik nie
--      może samodzielnie nadać sobie ownera ani roli.
--   3. Nadaj rolę biblioteczną (aktywna rola jest unikalna per user+biblioteka):
--        insert into public.admin_library_roles (user_id, library, role, granted_by)
--        values ('<zweryfikowany-uuid>', 'rondo', 'editor', '<uuid-ownera>');
--      Zmiana roli = nowy wpis po ustawieniu revoked_at starego wpisu.
--      Cofnięcie dostępu (natychmiastowe dla kolejnych RPC, bez wylogowania):
--        update public.admin_library_roles
--           set revoked_at = now()
--         where user_id = '<uuid>' and library = 'rondo' and revoked_at is null;
--   Tabele admin_* mają RLS włączone i brak polityk dla klientów; jawne REVOKE
--   odbiera PUBLIC/anon/authenticated wszystkie przywileje tabel i funkcji.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABELE
-- ---------------------------------------------------------------------

-- Jeden globalny właściciel panelu. FK do auth.users pilnuje, że operator
-- może wpisać wyłącznie istniejący, zweryfikowany UUID konta (nie e-mail).
CREATE TABLE IF NOT EXISTS public.admin_owners (
  singleton   BOOLEAN PRIMARY KEY DEFAULT true CHECK (singleton),
  user_id     UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Role redakcyjne per biblioteka. Historia jest miękka (revoked_at), a jedna
-- aktywna rola na (user_id, library) jest wymuszona indeksem częściowym.
CREATE TABLE IF NOT EXISTS public.admin_library_roles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  library     TEXT NOT NULL CHECK (library IN ('rondo', 'throwin')),
  role        TEXT NOT NULL CHECK (role IN ('editor', 'publisher')),
  granted_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at  TIMESTAMPTZ,
  CONSTRAINT admin_library_roles_revoked_after_grant
    CHECK (revoked_at IS NULL OR revoked_at >= granted_at)
);

CREATE UNIQUE INDEX IF NOT EXISTS admin_library_roles_active_unique
  ON public.admin_library_roles (user_id, library)
  WHERE revoked_at IS NULL;

-- Prywatne szkice TMC Admin. id jest tekstem (obsługuje też lokalne,
-- nie-UUID identyfikatory z apps/admin). revision jest licznikiem zapisu:
-- nowy szkic zapisany jako 0 wraca jako 1, kolejne zapisy +1.
CREATE TABLE IF NOT EXISTS public.admin_drafts (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('rondo', 'throwin')),
  author_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision     INTEGER NOT NULL CHECK (revision >= 1),
  title        TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 500),
  description  TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 20000),
  players      TEXT NOT NULL DEFAULT '' CHECK (char_length(players) <= 1000),
  zone         TEXT NOT NULL DEFAULT '' CHECK (char_length(zone) <= 1000),
  steps        JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(steps) = 'array'
                           THEN jsonb_array_length(steps) <= 200 ELSE false END),
  coaching     JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(coaching) = 'array'
                           THEN jsonb_array_length(coaching) <= 200 ELSE false END),
  mistakes     JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(mistakes) = 'array'
                           THEN jsonb_array_length(mistakes) <= 200 ELSE false END),
  easier       JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(easier) = 'array'
                           THEN jsonb_array_length(easier) <= 200 ELSE false END),
  harder       JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(harder) = 'array'
                           THEN jsonb_array_length(harder) <= 200 ELSE false END),
  variants     JSONB NOT NULL DEFAULT '[]'::jsonb
               CHECK (CASE WHEN jsonb_typeof(variants) = 'array'
                           THEN jsonb_array_length(variants) <= 200 ELSE false END),
  access       TEXT NOT NULL DEFAULT 'free' CHECK (access IN ('free', 'premium')),
  project_id   TEXT CHECK (project_id IS NULL OR char_length(project_id) <= 200),
  board        JSONB CHECK (board IS NULL OR jsonb_typeof(board) = 'object'),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT admin_drafts_id_length CHECK (char_length(id) BETWEEN 1 AND 128)
);

CREATE INDEX IF NOT EXISTS admin_drafts_author_idx
  ON public.admin_drafts (author_id, kind);
CREATE INDEX IF NOT EXISTS admin_drafts_updated_idx
  ON public.admin_drafts (updated_at DESC, id);


-- Autor, id ani biblioteka szkicu nie mogą się zmienić przez UPDATE.
CREATE OR REPLACE FUNCTION public.admin_drafts_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'draft_id_immutable' USING ERRCODE = '22023';
  END IF;
  IF NEW.kind IS DISTINCT FROM OLD.kind THEN
    RAISE EXCEPTION 'draft_kind_immutable' USING ERRCODE = '22023';
  END IF;
  IF NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION 'draft_author_immutable' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS admin_drafts_guard ON public.admin_drafts;
CREATE TRIGGER admin_drafts_guard
  BEFORE UPDATE ON public.admin_drafts
  FOR EACH ROW EXECUTE FUNCTION public.admin_drafts_guard();

ALTER TABLE public.admin_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_library_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_drafts ENABLE ROW LEVEL SECURITY;
-- Brak polityk RLS: klienci nie czytają i nie zapisują tabel admin_* bezpośrednio;
-- jedyną ścieżką są funkcje RPC SECURITY DEFINER poniżej.

-- ---------------------------------------------------------------------
-- 2. FUNKCJE POMOCNICZE (wewnętrzne, bez EXECUTE dla klientów)
-- ---------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.admin_owners o
    WHERE o.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_has_any_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.admin_library_roles r
    WHERE r.user_id = auth.uid()
      AND r.role IN ('editor', 'publisher')
      AND r.revoked_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_has_role(p_kind TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND coalesce(p_kind, '') IN ('rondo', 'throwin')
    AND EXISTS (
      SELECT 1
      FROM public.admin_library_roles r
      WHERE r.user_id = auth.uid()
        AND r.library = p_kind
        AND r.role IN ('editor', 'publisher')
        AND r.revoked_at IS NULL
    );
$$;

CREATE OR REPLACE FUNCTION public.admin_is_json_number(p_value JSONB)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT p_value IS NOT NULL
    AND jsonb_typeof(p_value) = 'number'
    AND (p_value #>> '{}') NOT IN ('NaN', 'Infinity', '-Infinity');
$$;


-- Walidacja diagramu (odpowiednik validateBoardDocument z @tmc/core po stronie
-- bazy): wymagane version/name/pitchConfig/steps, niepusty steps (<= 500),
-- każdy krok z id i elements, każdy element z id/type, skończone współrzędne.
CREATE OR REPLACE FUNCTION public.admin_validate_board(p_board JSONB)
RETURNS VOID
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_step JSONB;
  v_element JSONB;
BEGIN
  IF p_board IS NULL THEN
    RETURN;
  END IF;

  IF jsonb_typeof(p_board) <> 'object' THEN
    RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
  END IF;

  IF octet_length(p_board::text) > 5242880 THEN
    RAISE EXCEPTION 'board_too_large' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_board -> 'version') IS DISTINCT FROM 'string'
     OR char_length(p_board ->> 'version') < 1
     OR char_length(p_board ->> 'version') > 64 THEN
    RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_board -> 'name') IS DISTINCT FROM 'string'
     OR char_length(p_board ->> 'name') > 500 THEN
    RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_board -> 'pitchConfig') IS DISTINCT FROM 'object'
     OR NOT public.admin_is_json_number(p_board -> 'pitchConfig' -> 'width')
     OR NOT public.admin_is_json_number(p_board -> 'pitchConfig' -> 'height') THEN
    RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
  END IF;

  IF jsonb_typeof(p_board -> 'steps') IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_board -> 'steps') < 1
     OR jsonb_array_length(p_board -> 'steps') > 500 THEN
    RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
  END IF;

  FOR v_step IN SELECT value FROM jsonb_array_elements(p_board -> 'steps') LOOP
    IF jsonb_typeof(v_step) <> 'object'
       OR jsonb_typeof(v_step -> 'id') IS DISTINCT FROM 'string'
       OR (v_step ->> 'id') = ''
       OR char_length(v_step ->> 'id') > 200
       OR jsonb_typeof(v_step -> 'elements') IS DISTINCT FROM 'array' THEN
      RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
    END IF;

    FOR v_element IN SELECT value FROM jsonb_array_elements(v_step -> 'elements') LOOP
      IF jsonb_typeof(v_element) <> 'object'
         OR jsonb_typeof(v_element -> 'id') IS DISTINCT FROM 'string'
         OR (v_element ->> 'id') = ''
         OR char_length(v_element ->> 'id') > 200
         OR jsonb_typeof(v_element -> 'type') IS DISTINCT FROM 'string'
         OR (v_element ->> 'type') = '' THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;


      IF pg_catalog.jsonb_exists(v_element, 'position') AND (
        jsonb_typeof(v_element -> 'position') <> 'object'
        OR NOT public.admin_is_json_number(v_element -> 'position' -> 'x')
        OR NOT public.admin_is_json_number(v_element -> 'position' -> 'y')
      ) THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;

      IF pg_catalog.jsonb_exists(v_element, 'startPoint') AND (
        jsonb_typeof(v_element -> 'startPoint') <> 'object'
        OR NOT public.admin_is_json_number(v_element -> 'startPoint' -> 'x')
        OR NOT public.admin_is_json_number(v_element -> 'startPoint' -> 'y')
      ) THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;

      IF pg_catalog.jsonb_exists(v_element, 'endPoint') AND (
        jsonb_typeof(v_element -> 'endPoint') <> 'object'
        OR NOT public.admin_is_json_number(v_element -> 'endPoint' -> 'x')
        OR NOT public.admin_is_json_number(v_element -> 'endPoint' -> 'y')
      ) THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;

      IF pg_catalog.jsonb_exists(v_element, 'points') THEN
        IF jsonb_typeof(v_element -> 'points') <> 'array'
           OR EXISTS (
             SELECT 1
             FROM jsonb_array_elements(v_element -> 'points') AS pt
             WHERE NOT public.admin_is_json_number(pt)
           ) THEN
          RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
        END IF;
      END IF;

      IF pg_catalog.jsonb_exists(v_element, 'width')
         AND NOT public.admin_is_json_number(v_element -> 'width') THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;

      IF pg_catalog.jsonb_exists(v_element, 'height')
         AND NOT public.admin_is_json_number(v_element -> 'height') THEN
        RAISE EXCEPTION 'invalid_board' USING ERRCODE = '22023';
      END IF;
    END LOOP;
  END LOOP;
END;
$$;


-- Walidacja i limity obiektu Draft (pola, typy, długości, liczba pozycji,
-- rozmiar całości oraz diagram). Błąd walidacji = SQLSTATE 22023.
CREATE OR REPLACE FUNCTION public.admin_validate_draft(p_draft JSONB)
RETURNS VOID
LANGUAGE plpgsql
IMMUTABLE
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
     OR coalesce(p_draft ->> 'kind', '') NOT IN ('rondo', 'throwin') THEN
    RAISE EXCEPTION 'invalid_draft_kind' USING ERRCODE = '22023';
  END IF;

  v_revision_text := p_draft ->> 'revision';
  IF jsonb_typeof(p_draft -> 'revision') IS DISTINCT FROM 'number'
     OR v_revision_text IS NULL
     OR v_revision_text !~ '^[0-9]{1,9}$' THEN
    RAISE EXCEPTION 'invalid_draft_revision' USING ERRCODE = '22023';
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

-- ---------------------------------------------------------------------
-- 3. RPC KONTRAKTOWE
-- ---------------------------------------------------------------------

-- Zwraca { owner, kinds }. Dla niezalogowanego: 42501. Zalogowany bez ról
-- dostaje owner=false i kinds=[] (informacja o braku dostępu).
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
    v_kinds := '["rondo","throwin"]'::jsonb;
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



-- Lista szkiców widocznych dla wywołującego: owner widzi wszystkie, autor
-- widzi tylko własne szkice w bibliotekach, w których ma aktywną rolę.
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
      )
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

-- Zapis szkicu (nowy: wysłana rewizja 0 -> zapisana i zwrócona 1; istniejący:
-- wysłana rewizja musi równać się zapisanej, wraca +1). Konflikt = 40001.
-- Autor szkicu nigdy nie jest zmieniany; owner może edytować cudzy szkic.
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
      id, kind, author_id, revision, title, description, players, zone,
      steps, coaching, mistakes, easier, harder, variants,
      access, project_id, board
    ) VALUES (
      v_id, v_kind, v_user_id, 1,
      p_draft ->> 'title', p_draft ->> 'description', p_draft ->> 'players', p_draft ->> 'zone',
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
  );
END;
$$;

-- ---------------------------------------------------------------------
-- 4. UPRAWNIENIA (jawne REVOKE/GRANT; bez polegania na domyślnych)
-- ---------------------------------------------------------------------

REVOKE ALL ON TABLE public.admin_owners FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.admin_library_roles FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON TABLE public.admin_drafts FROM PUBLIC, anon, authenticated, service_role;

-- Operator/serwer może zarządzać właścicielem, rolami i odczytać szkice.
-- Klienci przeglądarki (anon, authenticated) nie mają żadnych grantów tabel.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_owners TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_library_roles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_drafts TO service_role;

REVOKE ALL ON FUNCTION public.admin_drafts_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_is_owner() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_has_any_role() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_has_role(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_is_json_number(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_validate_board(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_validate_draft(JSONB) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.admin_access() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_drafts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_save_draft(JSONB) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_access() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_drafts() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_draft(JSONB) TO authenticated;

