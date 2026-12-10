-- =====================================================================
-- Content library for Rondopedia, Throwinpedia and Tactics Made Clear
-- (task C2-1 in docs/content-sites/TASKS.md, plan: IMPLEMENTATION_PLAN.md).
--
-- Drills (rondos and throw-ins), dictionaries, collections, saved drills,
-- training / match plans, Premium entitlements and newsletter subscribers,
-- in the shared TMC Supabase project. Nothing here changes existing TMC
-- Studio tables or functions; profiles.subscription_tier is untouched.
--
-- Access model (pgTAP: supabase/tests/database/content_access.test.sql):
--   * anon and authenticated read metadata of published drills, and the
--     full content + diagram of FREE drills only;
--   * Premium content and diagrams need an active entitlement for that
--     library (rondo_premium / throwin_premium) or 'pass';
--   * editorial notes and subscribers: service_role only;
--   * saved drills and plans: owner only; Free accounts keep at most 3
--     plans per library (decision D3, proposal);
--   * entitlements are written only by the Stripe webhook (service_role).
-- The sheet tab "Katalog" (third-party material) never goes into this DB.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SŁOWNIKI
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dictionary_terms (
  list      TEXT NOT NULL,          -- np. 'age', 'rondo_goal', 'zone'
  code      TEXT NOT NULL CHECK (code ~ '^[a-z0-9_]+$'),
  sort      SMALLINT NOT NULL DEFAULT 0,
  label_pl  TEXT NOT NULL,          -- dokładnie jak w arkuszu (import mapuje po tej etykiecie)
  label_en  TEXT NOT NULL,
  label_es  TEXT,                   -- uzupełnia Gemini, zatwierdza Krystian
  PRIMARY KEY (list, code),
  UNIQUE (list, label_pl)
);

ALTER TABLE public.dictionary_terms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dictionary_terms_public_read" ON public.dictionary_terms
  FOR SELECT TO anon, authenticated USING (true);

-- Sprawdza, czy wszystkie kody należą do słownika. Używane w triggerach.
CREATE OR REPLACE FUNCTION public.assert_dictionary_codes(p_list TEXT, p_codes TEXT[])
RETURNS VOID
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  v_missing TEXT;
BEGIN
  SELECT c INTO v_missing
  FROM unnest(coalesce(p_codes, '{}')) AS c
  WHERE NOT EXISTS (
    SELECT 1 FROM public.dictionary_terms t WHERE t.list = p_list AND t.code = c
  )
  LIMIT 1;
  IF v_missing IS NOT NULL THEN
    RAISE EXCEPTION 'Unknown % code: %', p_list, v_missing USING ERRCODE = '22023';
  END IF;
END;
$$;

-- ---------------------------------------------------------------------
-- 2. ĆWICZENIA (wspólne dla rond i autów)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.drills (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE,                 -- R-001, A-001 (kolumna „ID”)
  library       TEXT NOT NULL CHECK (library IN ('rondo', 'throwin')),
  status        TEXT NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft', 'in_progress', 'ready', 'archived')),
  access        TEXT NOT NULL DEFAULT 'free' CHECK (access IN ('free', 'premium')),
  main_goal     TEXT NOT NULL,                        -- słownik rondo_goal / throwin_goal
  extra_goals   TEXT[] NOT NULL DEFAULT '{}',         -- te same słowniki
  age_groups    TEXT[] NOT NULL DEFAULT '{}',         -- słownik age
  level         TEXT,                                 -- słownik level
  innovation    TEXT,                                 -- słownik innovation
  thumb_path    TEXT,  -- miniatura w publicznym buckecie content-thumbs (dla Premium: tylko ustawienie, bez strzałek)
  has_video     BOOLEAN NOT NULL DEFAULT false,       -- sam fakt jest publiczny, link jest w drill_assets
  sort_weight   SMALLINT NOT NULL DEFAULT 0,          -- ręczne wyróżnienie na stronach startowych
  published_at  TIMESTAMPTZ,                          -- ustawiane przy pierwszym statusie 'ready'
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT drills_code_matches_library CHECK (
    (library = 'rondo'   AND code ~ '^R-[0-9]{3,4}$') OR
    (library = 'throwin' AND code ~ '^A-[0-9]{3,4}$')
  )
);

CREATE INDEX IF NOT EXISTS idx_drills_listing ON public.drills (library, status, access, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_drills_age ON public.drills USING GIN (age_groups);
CREATE INDEX IF NOT EXISTS idx_drills_extra_goals ON public.drills USING GIN (extra_goals);

-- Widoczność publiczna: gotowe i opublikowane.
CREATE OR REPLACE FUNCTION public.is_drill_public(p_drill_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.drills d
    WHERE d.id = p_drill_id AND d.status = 'ready' AND d.published_at <= now()
  );
$$;

CREATE OR REPLACE FUNCTION public.validate_drill()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_goal_list TEXT := CASE NEW.library WHEN 'rondo' THEN 'rondo_goal' ELSE 'throwin_goal' END;
BEGIN
  PERFORM public.assert_dictionary_codes(v_goal_list, ARRAY[NEW.main_goal]);
  PERFORM public.assert_dictionary_codes(v_goal_list, NEW.extra_goals);
  PERFORM public.assert_dictionary_codes('age', NEW.age_groups);
  IF NEW.level IS NOT NULL THEN PERFORM public.assert_dictionary_codes('level', ARRAY[NEW.level]); END IF;
  IF NEW.innovation IS NOT NULL THEN PERFORM public.assert_dictionary_codes('innovation', ARRAY[NEW.innovation]); END IF;
  IF NEW.status = 'ready' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER drills_validate BEFORE INSERT OR UPDATE ON public.drills
  FOR EACH ROW EXECUTE FUNCTION public.validate_drill();

-- Dane redakcyjne: tylko service_role (brak polityk = brak dostępu dla anon/authenticated).
-- Kolumny „Źródło / inspiracja” i „Notatki” nie mogą być w tabeli czytanej publicznie,
-- bo RLS działa na wierszach, nie na kolumnach.
CREATE TABLE IF NOT EXISTS public.drill_editorial (
  drill_id      UUID PRIMARY KEY REFERENCES public.drills(id) ON DELETE CASCADE,
  source_note   TEXT,
  notes         TEXT,
  sheet_row     INTEGER,
  imported_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.drill_editorial ENABLE ROW LEVEL SECURITY;

-- Szczegóły ronda (publiczne: służą do filtrów i nagłówka karty).
CREATE TABLE IF NOT EXISTS public.rondo_details (
  drill_id     UUID PRIMARY KEY REFERENCES public.drills(id) ON DELETE CASCADE,
  format       TEXT NOT NULL CHECK (format ~ '^[0-9]+(\+[0-9]+)?v[0-9]+(\+[0-9]+)?$'), -- 4v2, 5v2+1, 4+2v2
  rondo_type   TEXT NOT NULL,          -- słownik rondo_type
  positional   TEXT,                   -- słownik positional
  players      SMALLINT NOT NULL CHECK (players BETWEEN 2 AND 30),
  field_shape  TEXT,                   -- słownik field_shape (nowy, propozycja)
  work_min     NUMERIC(4,1),           -- z „Czas (seria / przerwa)”, górna wartość zakresu
  rest_min     NUMERIC(4,1),
  sets         SMALLINT
);
CREATE INDEX IF NOT EXISTS idx_rondo_players ON public.rondo_details (players);

-- Szczegóły autu (publiczne).
CREATE TABLE IF NOT EXISTS public.throwin_details (
  drill_id           UUID PRIMARY KEY REFERENCES public.drills(id) ON DELETE CASCADE,
  zone               TEXT NOT NULL,    -- słownik zone: ultra_low | low | middle | high | several
  side               TEXT NOT NULL,    -- słownik side: left | right | both
  solution_type      TEXT NOT NULL,    -- słownik solution_type
  throw_direction    TEXT,             -- słownik throw_direction
  players_in_action  SMALLINT CHECK (players_in_action BETWEEN 1 AND 11)
);
CREATE INDEX IF NOT EXISTS idx_throwin_zone ON public.throwin_details (zone);

CREATE OR REPLACE FUNCTION public.validate_drill_details()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF TG_TABLE_NAME = 'rondo_details' THEN
    PERFORM public.assert_dictionary_codes('rondo_type', ARRAY[NEW.rondo_type]);
    IF NEW.positional IS NOT NULL THEN PERFORM public.assert_dictionary_codes('positional', ARRAY[NEW.positional]); END IF;
    IF NEW.field_shape IS NOT NULL THEN PERFORM public.assert_dictionary_codes('field_shape', ARRAY[NEW.field_shape]); END IF;
  ELSE
    PERFORM public.assert_dictionary_codes('zone', ARRAY[NEW.zone]);
    PERFORM public.assert_dictionary_codes('side', ARRAY[NEW.side]);
    PERFORM public.assert_dictionary_codes('solution_type', ARRAY[NEW.solution_type]);
    IF NEW.throw_direction IS NOT NULL THEN PERFORM public.assert_dictionary_codes('throw_direction', ARRAY[NEW.throw_direction]); END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER rondo_details_validate BEFORE INSERT OR UPDATE ON public.rondo_details
  FOR EACH ROW EXECUTE FUNCTION public.validate_drill_details();
CREATE TRIGGER throwin_details_validate BEFORE INSERT OR UPDATE ON public.throwin_details
  FOR EACH ROW EXECUTE FUNCTION public.validate_drill_details();

-- Teksty publiczne (zajawka, SEO, fakty). Dla Premium to wszystko, co widzi gość.
CREATE TABLE IF NOT EXISTS public.drill_translations (
  drill_id         UUID NOT NULL REFERENCES public.drills(id) ON DELETE CASCADE,
  locale           TEXT NOT NULL CHECK (locale IN ('pl', 'en', 'es')),
  slug             TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            TEXT NOT NULL,
  summary          TEXT NOT NULL,        -- 1–2 zdania, także dla Premium
  area             TEXT,                 -- „Wymiary pola”, np. 10×10 m (młodsi: 12×12 m)
  equipment        TEXT,                 -- „Sprzęt”
  duration_note    TEXT,                 -- „Czas (seria / przerwa)” w czytelnej formie
  tags             TEXT[] NOT NULL DEFAULT '{}', -- „Cele dodatkowe” spoza słownika (np. komunikacja)
  seo_title        TEXT,
  seo_description  TEXT,
  is_complete      BOOLEAN NOT NULL DEFAULT false, -- strona w tym języku powstaje tylko, gdy true
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (drill_id, locale),
  UNIQUE (locale, slug)
);

-- Pełna treść ćwiczenia. Darmowe: każdy. Premium: tylko z dostępem (RLS niżej).
CREATE TABLE IF NOT EXISTS public.drill_contents (
  drill_id         UUID NOT NULL,
  locale           TEXT NOT NULL,
  description      TEXT NOT NULL,                 -- „Opis i zasady” / „Przebieg” (wstęp)
  setup            TEXT,                          -- „Ustawienie wyjściowe” (auty)
  steps            JSONB NOT NULL DEFAULT '[]',   -- [{ "n": 1, "body": "…", "badge": "7" }]
  roles            JSONB NOT NULL DEFAULT '[]',   -- [{ "no": "7", "task": "narożnik pola karnego" }]
  signal           TEXT,                          -- „Sygnał (kod)”
  coaching_points  TEXT[] NOT NULL DEFAULT '{}',
  mistakes         TEXT[] NOT NULL DEFAULT '{}',
  easier           TEXT[] NOT NULL DEFAULT '{}',  -- „Progresja – łatwiej”
  harder           TEXT[] NOT NULL DEFAULT '{}',  -- „Progresja – trudniej”
  variants         TEXT[] NOT NULL DEFAULT '{}',  -- „Warianty / decyzje”
  safety           TEXT,                          -- „Zabezpieczenie (druga piłka, asekuracja)”
  practice         TEXT,                          -- „Ćwiczenie treningowe (jak trenować)”
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (drill_id, locale),
  FOREIGN KEY (drill_id, locale) REFERENCES public.drill_translations(drill_id, locale) ON DELETE CASCADE,
  CHECK (jsonb_typeof(steps) = 'array' AND jsonb_typeof(roles) = 'array')
);

-- Diagram (dokument TMC Studio) i wideo. Ten sam dostęp co drill_contents.
CREATE TABLE IF NOT EXISTS public.drill_assets (
  drill_id           UUID PRIMARY KEY REFERENCES public.drills(id) ON DELETE CASCADE,
  board_document     JSONB,      -- BoardDocument z @tmc/core, przechodzi validateBoardDocument
  source_project_id  UUID,       -- projekt TMC Studio, z którego skopiowano diagram
  video_url          TEXT,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stare adresy po zmianie sluga (301). Generator buildu dopisuje je do _redirects.
CREATE TABLE IF NOT EXISTS public.drill_slug_aliases (
  locale     TEXT NOT NULL CHECK (locale IN ('pl', 'en', 'es')),
  old_slug   TEXT NOT NULL,
  drill_id   UUID NOT NULL REFERENCES public.drills(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (locale, old_slug)
);

-- ---------------------------------------------------------------------
-- 3. KOLEKCJE (Rondopedia; w Throwinpedii opcjonalnie później)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.collections (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code          TEXT NOT NULL UNIQUE CHECK (code ~ '^K-[0-9]{3}$'),
  library       TEXT NOT NULL CHECK (library IN ('rondo', 'throwin')),
  access        TEXT NOT NULL DEFAULT 'free' CHECK (access IN ('free', 'premium')),
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'archived')),
  age_groups    TEXT[] NOT NULL DEFAULT '{}',
  cover_path    TEXT,
  sort          SMALLINT NOT NULL DEFAULT 0,
  featured      BOOLEAN NOT NULL DEFAULT false,
  published_at  TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collection_translations (
  collection_id  UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  locale         TEXT NOT NULL CHECK (locale IN ('pl', 'en', 'es')),
  slug           TEXT NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title          TEXT NOT NULL,
  intro          TEXT NOT NULL,
  seo_title      TEXT,
  seo_description TEXT,
  PRIMARY KEY (collection_id, locale),
  UNIQUE (locale, slug)
);

CREATE TABLE IF NOT EXISTS public.collection_items (
  collection_id  UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  drill_id       UUID NOT NULL REFERENCES public.drills(id) ON DELETE CASCADE,
  position       SMALLINT NOT NULL,
  why            JSONB NOT NULL DEFAULT '{}',   -- „Dlaczego tutaj”: {"pl": "…", "en": "…"}
  PRIMARY KEY (collection_id, drill_id),
  UNIQUE (collection_id, position)
);

-- ---------------------------------------------------------------------
-- 4. KONTO: ZAPISANE I PLANY
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_drills (
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  drill_id    UUID NOT NULL REFERENCES public.drills(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, drill_id)
);

CREATE TABLE IF NOT EXISTS public.training_plans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  library     TEXT NOT NULL CHECK (library IN ('rondo', 'throwin')),
  kind        TEXT NOT NULL CHECK (kind IN ('session', 'match')),  -- trening (ronda) / mecz (auty)
  name        TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  plan_date   DATE,
  opponent    TEXT CHECK (char_length(opponent) <= 120),
  age_group   TEXT,
  notes       TEXT CHECK (char_length(notes) <= 4000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((library = 'rondo' AND kind = 'session') OR (library = 'throwin' AND kind = 'match'))
);
CREATE INDEX IF NOT EXISTS idx_training_plans_user ON public.training_plans (user_id, library);

CREATE TABLE IF NOT EXISTS public.training_plan_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id       UUID NOT NULL REFERENCES public.training_plans(id) ON DELETE CASCADE,
  drill_id      UUID REFERENCES public.drills(id) ON DELETE SET NULL,  -- NULL = własny blok
  position      SMALLINT NOT NULL,
  minutes       SMALLINT CHECK (minutes BETWEEN 1 AND 120),
  zone          TEXT,                 -- plan meczowy: jedna pozycja na strefę
  signal        TEXT CHECK (char_length(signal) <= 120),
  custom_title  TEXT CHECK (char_length(custom_title) <= 120),
  notes         TEXT CHECK (char_length(notes) <= 1000),
  UNIQUE (plan_id, position),
  CHECK (drill_id IS NOT NULL OR custom_title IS NOT NULL)
);

-- ---------------------------------------------------------------------
-- 5. DOSTĘP PREMIUM (Stripe → webhook → entitlements)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.entitlements (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product                 TEXT NOT NULL CHECK (product IN ('rondo_premium', 'throwin_premium', 'pass')),
  status                  TEXT NOT NULL CHECK (status IN
                            ('trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused')),
  stripe_subscription_id  TEXT NOT NULL UNIQUE,
  stripe_price_id         TEXT NOT NULL,
  billing_cycle           TEXT CHECK (billing_cycle IN ('monthly', 'yearly')),
  trial_end               TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  cancel_at_period_end    BOOLEAN NOT NULL DEFAULT false,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_entitlements_user ON public.entitlements (user_id, status);

-- Czy zalogowany użytkownik ma dostęp do biblioteki ('rondo' | 'throwin').
-- SECURITY DEFINER zgodnie z CLAUDE.md: search_path, auth.uid(), REVOKE.
CREATE OR REPLACE FUNCTION public.has_library_access(p_library TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.entitlements e
    WHERE e.user_id = auth.uid()
      AND e.status IN ('trialing', 'active', 'past_due')
      AND (e.current_period_end IS NULL OR e.current_period_end > now() - interval '3 days')
      AND (
        e.product = 'pass'
        OR (p_library = 'rondo'   AND e.product = 'rondo_premium')
        OR (p_library = 'throwin' AND e.product = 'throwin_premium')
      )
  );
$$;
REVOKE ALL ON FUNCTION public.has_library_access(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_library_access(TEXT) TO authenticated;

-- Limit darmowego konta: 3 plany na bibliotekę (PROPOZYCJA, decyzja D3 w planie).
CREATE OR REPLACE FUNCTION public.enforce_free_plan_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF public.has_library_access(NEW.library) THEN
    RETURN NEW;
  END IF;
  IF (SELECT count(*) FROM public.training_plans p
      WHERE p.user_id = NEW.user_id AND p.library = NEW.library) >= 3 THEN
    RAISE EXCEPTION 'plan_limit_reached' USING ERRCODE = 'P0001', HINT = 'free_limit_3';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER training_plans_free_limit BEFORE INSERT ON public.training_plans
  FOR EACH ROW EXECUTE FUNCTION public.enforce_free_plan_limit();

-- ---------------------------------------------------------------------
-- 6. NEWSLETTER I LISTY E-BOOKÓW (zapis tylko przez funkcję Netlify)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscribers (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT NOT NULL CHECK (email = lower(email) AND position('@' IN email) > 1),
  list                TEXT NOT NULL CHECK (list IN ('newsletter_rondo', 'newsletter_throwin', 'ebook_rondo_50', 'ebook_throwin')),
  locale              TEXT NOT NULL DEFAULT 'pl' CHECK (locale IN ('pl', 'en', 'es')),
  source_site         TEXT NOT NULL CHECK (source_site IN ('rondopedia.com', 'throwinpedia.com', 'tacticsmadeclear.store')),
  consent_version     TEXT NOT NULL,          -- wersja treści zgody, np. '2026-12-v1'
  consent_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirm_token_hash  TEXT,                   -- sha256 tokenu z e-maila double opt-in
  confirmed_at        TIMESTAMPTZ,
  unsubscribed_at     TIMESTAMPTZ,
  UNIQUE (email, list)
);
ALTER TABLE public.subscribers ENABLE ROW LEVEL SECURITY;  -- brak polityk: tylko service_role

-- ---------------------------------------------------------------------
-- 7. RLS
-- ---------------------------------------------------------------------
ALTER TABLE public.drills                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rondo_details           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.throwin_details         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drill_translations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drill_contents          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drill_assets            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drill_slug_aliases      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_drills            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_plans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_plan_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlements            ENABLE ROW LEVEL SECURITY;

-- Metadane opublikowanych ćwiczeń: publiczne (także Premium – to zajawka i filtry).
CREATE POLICY "drills_public_read" ON public.drills
  FOR SELECT TO anon, authenticated USING (status = 'ready' AND published_at <= now());
CREATE POLICY "rondo_details_public_read" ON public.rondo_details
  FOR SELECT TO anon, authenticated USING (public.is_drill_public(drill_id));
CREATE POLICY "throwin_details_public_read" ON public.throwin_details
  FOR SELECT TO anon, authenticated USING (public.is_drill_public(drill_id));
CREATE POLICY "drill_translations_public_read" ON public.drill_translations
  FOR SELECT TO anon, authenticated USING (is_complete AND public.is_drill_public(drill_id));
CREATE POLICY "drill_slug_aliases_public_read" ON public.drill_slug_aliases
  FOR SELECT TO anon, authenticated USING (true);

-- Pełna treść i diagram: darmowe dla wszystkich…
CREATE POLICY "drill_contents_free_read" ON public.drill_contents
  FOR SELECT TO anon, authenticated USING (EXISTS (
    SELECT 1 FROM public.drills d
    WHERE d.id = drill_id AND d.status = 'ready' AND d.published_at <= now() AND d.access = 'free'));
CREATE POLICY "drill_assets_free_read" ON public.drill_assets
  FOR SELECT TO anon, authenticated USING (EXISTS (
    SELECT 1 FROM public.drills d
    WHERE d.id = drill_id AND d.status = 'ready' AND d.published_at <= now() AND d.access = 'free'));
-- …Premium tylko dla zalogowanych z dostępem (anon nie ma EXECUTE na has_library_access,
-- dlatego ta polityka jest wyłącznie TO authenticated).
CREATE POLICY "drill_contents_premium_read" ON public.drill_contents
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.drills d
    WHERE d.id = drill_id AND d.status = 'ready' AND d.published_at <= now()
      AND d.access = 'premium' AND public.has_library_access(d.library)));
CREATE POLICY "drill_assets_premium_read" ON public.drill_assets
  FOR SELECT TO authenticated USING (EXISTS (
    SELECT 1 FROM public.drills d
    WHERE d.id = drill_id AND d.status = 'ready' AND d.published_at <= now()
      AND d.access = 'premium' AND public.has_library_access(d.library)));

-- Kolekcje: publiczne metadane i lista (tytuły rond Premium są zajawką).
CREATE POLICY "collections_public_read" ON public.collections
  FOR SELECT TO anon, authenticated USING (status = 'ready' AND published_at <= now());
CREATE POLICY "collection_translations_public_read" ON public.collection_translations
  FOR SELECT TO anon, authenticated USING (EXISTS (
    SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.status = 'ready' AND c.published_at <= now()));
CREATE POLICY "collection_items_public_read" ON public.collection_items
  FOR SELECT TO anon, authenticated USING (EXISTS (
    SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.status = 'ready' AND c.published_at <= now()));

-- Dane użytkownika: tylko właściciel.
CREATE POLICY "saved_drills_own" ON public.saved_drills
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "training_plans_own" ON public.training_plans
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "training_plan_items_own" ON public.training_plan_items
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.training_plans p WHERE p.id = plan_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.training_plans p WHERE p.id = plan_id AND p.user_id = auth.uid()));
CREATE POLICY "entitlements_own_read" ON public.entitlements
  FOR SELECT TO authenticated USING (user_id = auth.uid());
-- Brak INSERT/UPDATE/DELETE dla authenticated na entitlements: pisze tylko webhook (service_role).

-- updated_at (istniejąca funkcja z initial_schema)
CREATE TRIGGER training_plans_updated_at BEFORE UPDATE ON public.training_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER entitlements_updated_at BEFORE UPDATE ON public.entitlements
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Uprawnienia funkcji pomocniczych (jak w 20260925000000_harden_function_privileges.sql)
REVOKE ALL ON FUNCTION public.assert_dictionary_codes(TEXT, TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_drill() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_drill_details() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_free_plan_limit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_drill_public(UUID) TO anon, authenticated;
-- Import działa jako service_role, a trigger validate_drill woła assert_dictionary_codes.
GRANT EXECUTE ON FUNCTION public.assert_dictionary_codes(TEXT, TEXT[]) TO service_role;
-- UWAGA przy wdrożeniu: trigger enforce_free_plan_limit wywołuje has_library_access jako
-- authenticated (ma EXECUTE). Sprawdź w pgTAP, że INSERT czwartego planu przez Free
-- kończy się 'plan_limit_reached', a przez użytkownika z Premium/Pass przechodzi.

-- ---------------------------------------------------------------------
-- 8. STORAGE
-- ---------------------------------------------------------------------
-- Public bucket 'content-thumbs': SVG/PNG thumbnails and OG images written by the
-- import (service_role only; no storage.objects policies for anon/authenticated,
-- public URLs work because the bucket is public).
-- Private bucket 'ebooks' comes later (stage 2), with signed URLs from a function.
DO LANGUAGE plpgsql $$
BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('content-thumbs', 'content-thumbs', true)
  ON CONFLICT (id) DO NOTHING;
EXCEPTION
  WHEN undefined_table OR invalid_schema_name THEN
    RAISE NOTICE 'storage.buckets not available, skipping content-thumbs bucket';
END;
$$;

-- ---------------------------------------------------------------------
-- 8b. TABLE PRIVILEGES (defence in depth on top of RLS)
-- ---------------------------------------------------------------------
-- Supabase grants ALL on new public tables to anon and authenticated. RLS already
-- blocks writes without policies, but TRUNCATE ignores RLS and REFERENCES/TRIGGER
-- are never needed by clients, so keep only what each table is for.
REVOKE ALL ON
  public.dictionary_terms, public.drills, public.drill_editorial, public.rondo_details,
  public.throwin_details, public.drill_translations, public.drill_contents, public.drill_assets,
  public.drill_slug_aliases, public.collections, public.collection_translations,
  public.collection_items, public.saved_drills, public.training_plans,
  public.training_plan_items, public.entitlements, public.subscribers
FROM anon, authenticated;

-- Public catalogue: read only (rows filtered by RLS).
GRANT SELECT ON
  public.dictionary_terms, public.drills, public.rondo_details, public.throwin_details,
  public.drill_translations, public.drill_contents, public.drill_assets,
  public.drill_slug_aliases, public.collections, public.collection_translations,
  public.collection_items
TO anon, authenticated;

-- Signed-in users: own saved drills and plans (rows filtered by RLS), own entitlements read only.
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.saved_drills, public.training_plans, public.training_plan_items
TO authenticated;
GRANT SELECT ON public.entitlements TO authenticated;
-- drill_editorial and subscribers: no grants at all (service_role only).

-- ---------------------------------------------------------------------
-- 9. SŁOWNIKI – SEED (kody nadane tutaj, etykiety PL/EN 1:1 z zakładek „Słowniki”)
-- ---------------------------------------------------------------------
INSERT INTO public.dictionary_terms (list, code, sort, label_pl, label_en) VALUES
  -- wspólne
  ('age', 'u6_u8',          1, 'U6–U8',            'U6–U8'),
  ('age', 'u9_u11',         2, 'U9–U11',           'U9–U11'),
  ('age', 'u12_u13',        3, 'U12–U13',          'U12–U13'),
  ('age', 'u14_u15',        4, 'U14–U15',          'U14–U15'),
  ('age', 'u16_u19',        5, 'U16–U19',          'U16–U19'),
  ('age', 'senior',         6, 'Seniorzy',         'Senior'),
  ('age', 'adult_amateur',  7, 'Dorośli amatorzy', 'Adult amateurs'),
  ('level', 'beginner',     1, 'Podstawowy',       'Beginner'),
  ('level', 'intermediate', 2, 'Średni',           'Intermediate'),
  ('level', 'advanced',     3, 'Zaawansowany',     'Advanced'),
  ('innovation', 'innovative',  1, 'Innowacyjne',  'Innovative'),
  ('innovation', 'standard',    2, 'Standardowe',  'Standard'),
  ('innovation', 'unspecified', 3, 'Nieokreślone', 'Unspecified'),
  -- ronda
  ('rondo_type', 'classic',     1, 'Klasyczne (keep-away)',        'Classic keep-away'),
  ('rondo_type', 'positional',  2, 'Pozycyjne',                    'Positional'),
  ('rondo_type', 'neutrals',    3, 'Z neutralnymi (jokerami)',     'With neutral players'),
  ('rondo_type', 'transition',  4, 'Z przejściem (transition)',    'Transition'),
  ('rondo_type', 'goals',       5, 'Z bramkami / wykończeniem',    'With goals / finishing'),
  ('rondo_type', 'three_team',  6, 'Trzy drużyny',                 'Three-team'),
  ('rondo_type', 'pressing',    7, 'Pressing / counterpressing',   'Pressing / counter-pressing'),
  ('rondo_type', 'multi_set',   8, 'Zestaw kilku rond',            'Multi-rondo set'),
  ('rondo_goal', 'possession',        1, 'Utrzymanie piłki',                          'Keeping possession'),
  ('rondo_goal', 'passing_receiving', 2, 'Podania i przyjęcie',                       'Passing and receiving'),
  ('rondo_goal', 'between_lines',     3, 'Gra między liniami / podanie przenikające', 'Playing between the lines (splitting pass)'),
  ('rondo_goal', 'switch_width',      4, 'Zmiana strony / szerokość',                 'Switching play / width'),
  ('rondo_goal', 'beat_press',        5, 'Wyjście spod pressingu',                    'Playing out of pressure'),
  ('rondo_goal', 'press_win_ball',    6, 'Pressing i odbiór',                         'Pressing and winning the ball'),
  ('rondo_goal', 'transitions',       7, 'Przejścia (obrona ↔ atak)',                 'Transitions (defence ↔ attack)'),
  ('rondo_goal', 'finishing',         8, 'Wykończenie / strzał',                      'Finishing / shooting'),
  ('rondo_goal', 'scanning',          9, 'Orientacja i skanowanie',                   'Scanning and awareness'),
  ('rondo_goal', 'warm_up',          10, 'Rozgrzewka / aktywacja',                    'Warm-up / activation'),
  ('positional', 'positional',     1, 'Pozycyjne',    'Positional'),
  ('positional', 'non_positional', 2, 'Apozycyjne',   'Non-positional'),
  ('positional', 'both',           3, 'Obie',         'Both'),
  ('positional', 'unspecified',    4, 'Nieokreślone', 'Undetermined'),
  -- nowy słownik (PROPOZYCJA; w arkuszu „Kształt pola” to wolny tekst, np. „kwadrat”)
  ('field_shape', 'square',    1, 'kwadrat',     'Square'),
  ('field_shape', 'rectangle', 2, 'prostokąt',   'Rectangle'),
  ('field_shape', 'circle',    3, 'koło',        'Circle'),
  ('field_shape', 'diamond',   4, 'romb',        'Diamond'),
  ('field_shape', 'hexagon',   5, 'sześciokąt',  'Hexagon'),
  ('field_shape', 'other',     6, 'inny',        'Other'),
  -- auty
  ('zone', 'ultra_low', 1, 'Ultraniska',  'Ultra-low (next to own box)'),
  ('zone', 'low',       2, 'Niska',       'Low (defensive third)'),
  ('zone', 'middle',    3, 'Średnia',     'Middle (middle third)'),
  ('zone', 'high',      4, 'Wysoka',      'High (attacking third)'),
  ('zone', 'several',   5, 'Wiele stref', 'Several zones'),
  ('side', 'left',  1, 'Lewa',  'Left'),
  ('side', 'right', 2, 'Prawa', 'Right'),
  ('side', 'both',  3, 'Obie',  'Both'),
  ('solution_type', 'direct_long_box',    1, 'Bezpośredni – długi w pole karne',      'Direct – long throw into the box'),
  ('solution_type', 'long_flick_behind',  2, 'Długi – na zgranie / za linię obrony',  'Long – flick-on / in behind'),
  ('solution_type', 'short_back',         3, 'Krótki – do tyłu (utrzymanie)',         'Short – backwards (retain)'),
  ('solution_type', 'short_forward_line', 4, 'Krótki – do przodu wzdłuż linii',       'Short – forward down the line'),
  ('solution_type', 'short_inside',       5, 'Krótki – do środka',                    'Short – inside'),
  ('solution_type', 'combination',        6, 'Kombinacja (ściana / trzeci zawodnik)', 'Combination (wall pass / third man)'),
  ('solution_type', 'switch_after',       7, 'Zmiana strony po aucie',                'Switch of play after throw'),
  ('solution_type', 'quick_throw',        8, 'Szybki aut (zaskoczenie)',              'Quick throw (surprise)'),
  ('solution_type', 'overload',           9, 'Przeciążenie strefy (overload)',        'Overload near the ball'),
  ('solution_type', 'technique',         10, 'Technika wrzutu',                       'Throwing technique'),
  ('solution_type', 'multi_set',         11, 'Zestaw kilku rozwiązań',                'Set of several solutions'),
  ('throwin_goal', 'chance_shot',     1, 'Sytuacja bramkowa / strzał',           'Goal chance / shot'),
  ('throwin_goal', 'cross_box_entry', 2, 'Dośrodkowanie / wejście w pole karne', 'Cross / box entry'),
  ('throwin_goal', 'possession',      3, 'Utrzymanie posiadania',                'Keeping possession'),
  ('throwin_goal', 'territory',       4, 'Zyskanie terenu',                      'Gaining territory'),
  ('throwin_goal', 'switch_escape',   5, 'Zmiana strony / wyjście z presji',     'Switch / escaping pressure'),
  ('throwin_goal', 'beat_press',      6, 'Wyjście spod pressingu',               'Playing out of pressure'),
  ('throwin_goal', 'second_ball',     7, 'Druga piłka / kontrpressing',          'Second ball / counter-press'),
  ('throwin_goal', 'surprise',        8, 'Zaskoczenie (szybkie wznowienie)',     'Surprise (quick restart)'),
  ('throwin_goal', 'technique_range', 9, 'Technika i zasięg wrzutu',             'Throw technique and range'),
  ('throw_direction', 'forward',  1, 'Do przodu',   'Forward'),
  ('throw_direction', 'backward', 2, 'Do tyłu',     'Backward'),
  ('throw_direction', 'inside',   3, 'Do środka',   'Inside'),
  ('throw_direction', 'into_box', 4, 'W pole karne', 'Into the box'),
  ('throw_direction', 'various',  5, 'Różne',       'Various')
ON CONFLICT (list, code) DO UPDATE
  SET sort = EXCLUDED.sort, label_pl = EXCLUDED.label_pl, label_en = EXCLUDED.label_en;

-- Status z arkusza (mapowany w skrypcie importu, nie w tabeli):
--   „Do klasyfikacji” → draft, „W opracowaniu” → in_progress, „Gotowe” → ready,
--   „Duplikat / odrzucone” → archived.
-- „Pozycyjne?” jest w arkuszu rond; „Typ materiału” i „Wideo?” dotyczą zakładki
-- „Katalog” i nie są importowane.
