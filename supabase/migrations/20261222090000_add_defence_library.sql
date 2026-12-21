-- =====================================================================
-- Third content library: Defensopedia (defending), library code 'defence'.
--
-- Same model as Rondopedia and Throwinpedia (20261210220000): public metadata,
-- full content of Free drills, Premium behind an entitlement. Drill codes are
-- D-001…; plans are training sessions, as in Rondopedia.
--
-- No product is added: how Defensopedia is sold is not decided. Until then its
-- Premium content opens only with the Pass, which has_library_access() already
-- grants for every library.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. LIBRARY CODE
-- ---------------------------------------------------------------------
ALTER TABLE public.drills
  DROP CONSTRAINT drills_library_check,
  ADD CONSTRAINT drills_library_check CHECK (library IN ('rondo', 'throwin', 'defence')),
  DROP CONSTRAINT drills_code_matches_library,
  ADD CONSTRAINT drills_code_matches_library CHECK (
    (library = 'rondo'   AND code ~ '^R-[0-9]{3,4}$') OR
    (library = 'throwin' AND code ~ '^A-[0-9]{3,4}$') OR
    (library = 'defence' AND code ~ '^D-[0-9]{3,4}$')
  );

ALTER TABLE public.collections
  DROP CONSTRAINT collections_library_check,
  ADD CONSTRAINT collections_library_check CHECK (library IN ('rondo', 'throwin', 'defence'));

ALTER TABLE public.training_plans
  DROP CONSTRAINT training_plans_library_check,
  ADD CONSTRAINT training_plans_library_check CHECK (library IN ('rondo', 'throwin', 'defence')),
  DROP CONSTRAINT training_plans_check,
  ADD CONSTRAINT training_plans_check CHECK (
    (library IN ('rondo', 'defence') AND kind = 'session') OR (library = 'throwin' AND kind = 'match')
  );

-- ---------------------------------------------------------------------
-- 2. DICTIONARIES
-- ---------------------------------------------------------------------
INSERT INTO public.dictionary_terms (list, code, sort, label_pl, label_en, label_es) VALUES
  -- The ten sections named by Krystian (2026-12-21).
  ('defence_phase', 'goal_kick',      1, 'Rzut od bramki rywala',              'Opponent goal kick',             'Saque de meta rival'),
  ('defence_phase', 'high',           2, 'Obrona wysoka',                      'High press',                     'Presión alta'),
  ('defence_phase', 'middle_to_high', 3, 'Skok ze średniej do wysokiej',       'Jump from mid to high',          'Salto de media a alta'),
  ('defence_phase', 'middle',         4, 'Obrona średnia',                     'Mid block',                      'Bloque medio'),
  ('defence_phase', 'low_to_middle',  5, 'Skok z niskiej do średniej',         'Jump from low to mid',           'Salto de baja a media'),
  ('defence_phase', 'low',            6, 'Obrona niska',                       'Low block',                      'Bloque bajo'),
  ('defence_phase', 'box',            7, 'Obrona pola karnego',                'Defending the box',              'Defensa del área'),
  ('defence_phase', 'transition',     8, 'Przejście z ataku do obrony (lejek)', 'Attack-to-defence transition (funnel)', 'Transición ataque-defensa (embudo)'),
  ('defence_phase', 'individual',     9, 'Zachowania indywidualne',            'Individual defending',           'Defensa individual'),
  ('defence_phase', 'goalkeeper',    10, 'Rola bramkarza',                     'The goalkeeper''s role',         'El papel del portero'),
  ('defence_unit', 'player',       1, 'Zawodnik',                 'Single player',        'Un jugador'),
  ('defence_unit', 'back_line',    2, 'Linia obrony',             'Back line',            'Línea defensiva'),
  ('defence_unit', 'midfield',     3, 'Linia pomocy',             'Midfield line',        'Línea de medios'),
  ('defence_unit', 'front_line',   4, 'Linia ataku',              'Front line',           'Línea de ataque'),
  ('defence_unit', 'two_lines',    5, 'Dwie formacje',            'Two lines',            'Dos líneas'),
  ('defence_unit', 'team',         6, 'Cały zespół',              'Whole team',           'Todo el equipo'),
  ('defence_unit', 'goalkeeper',   7, 'Bramkarz z linią obrony',  'Goalkeeper and back line', 'Portero y línea defensiva'),
  ('defence_goal', 'win_ball',        1, 'Odbiór piłki',                       'Winning the ball',               'Recuperar el balón'),
  ('defence_goal', 'steer',           2, 'Kierowanie gry rywala',              'Steering the opponent',          'Orientar al rival'),
  ('defence_goal', 'protect_centre',  3, 'Zamknięcie środka',                  'Protecting the centre',          'Cerrar el centro'),
  ('defence_goal', 'compactness',     4, 'Zwartość między formacjami',         'Compactness between lines',      'Compactar las líneas'),
  ('defence_goal', 'delay',           5, 'Opóźnienie ataku',                   'Delaying the attack',            'Temporizar'),
  ('defence_goal', 'counterpress',    6, 'Kontrpressing po stracie',           'Counter-pressing',               'Presión tras pérdida'),
  ('defence_goal', 'protect_depth',   7, 'Obrona przestrzeni za plecami',      'Protecting the space behind',    'Proteger la espalda'),
  ('defence_goal', 'stop_shot',       8, 'Blokowanie strzałów i dośrodkowań',  'Blocking shots and crosses',     'Bloquear tiros y centros'),
  ('defence_goal', 'cover',           9, 'Asekuracja i komunikacja',           'Cover and communication',        'Coberturas y comunicación')
ON CONFLICT (list, code) DO UPDATE
  SET sort = EXCLUDED.sort, label_pl = EXCLUDED.label_pl, label_en = EXCLUDED.label_en, label_es = EXCLUDED.label_es;

-- ---------------------------------------------------------------------
-- 3. DRILL DETAILS
-- ---------------------------------------------------------------------
CREATE TABLE public.defence_details (
  drill_id  UUID PRIMARY KEY REFERENCES public.drills(id) ON DELETE CASCADE,
  phase     TEXT NOT NULL,   -- dictionary defence_phase
  unit      TEXT NOT NULL,   -- dictionary defence_unit
  format    TEXT CHECK (format ~ '^[0-9]+(\+[0-9]+)?v[0-9]+(\+[0-9]+)?$'),  -- 4v4, 7v6+1
  players   SMALLINT NOT NULL CHECK (players BETWEEN 2 AND 30),
  work_min  NUMERIC(4,1),
  rest_min  NUMERIC(4,1),
  sets      SMALLINT
);
CREATE INDEX idx_defence_phase ON public.defence_details (phase);

ALTER TABLE public.defence_details ENABLE ROW LEVEL SECURITY;
CREATE POLICY "defence_details_public_read" ON public.defence_details
  FOR SELECT TO anon, authenticated USING (public.is_drill_public(drill_id));
REVOKE ALL ON public.defence_details FROM anon, authenticated;
GRANT SELECT ON public.defence_details TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.validate_drill()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  -- Every library names its goal dictionary '<library>_goal'.
  v_goal_list TEXT := NEW.library || '_goal';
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

CREATE FUNCTION public.validate_defence_details()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  PERFORM public.assert_dictionary_codes('defence_phase', ARRAY[NEW.phase]);
  PERFORM public.assert_dictionary_codes('defence_unit', ARRAY[NEW.unit]);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_defence_details() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER defence_details_validate BEFORE INSERT OR UPDATE ON public.defence_details
  FOR EACH ROW EXECUTE FUNCTION public.validate_defence_details();

-- ---------------------------------------------------------------------
-- 4. TRAINING PLANS
-- ---------------------------------------------------------------------
-- p_library defaults to 'rondo', so pages deployed before this change keep working.
DROP FUNCTION public.save_training_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB);
CREATE FUNCTION public.save_training_plan(
  p_id UUID, p_expected_updated_at TIMESTAMPTZ, p_name TEXT,
  p_date DATE, p_group TEXT, p_goal TEXT, p_items JSONB, p_library TEXT DEFAULT 'rondo'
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
  IF p_library IS NULL OR p_library NOT IN ('rondo', 'defence') THEN
    RAISE EXCEPTION 'invalid_plan_library' USING ERRCODE = '22023';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) > 32767 THEN
    RAISE EXCEPTION 'invalid_plan_items' USING ERRCODE = '22023';
  END IF;
  IF p_goal IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.dictionary_terms WHERE list = p_library || '_goal' AND code = p_goal
  ) THEN
    RAISE EXCEPTION 'invalid_plan_goal' USING ERRCODE = '22023';
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.training_plans (user_id, library, kind, name, plan_date, age_group, goal)
    VALUES (v_user_id, p_library, 'session', trim(p_name), p_date, p_group, p_goal)
    RETURNING * INTO v_plan;
  ELSE
    UPDATE public.training_plans
    SET name = trim(p_name), plan_date = p_date, age_group = p_group, goal = p_goal,
        updated_at = clock_timestamp()
    WHERE id = p_id AND user_id = v_user_id AND library = p_library AND updated_at = p_expected_updated_at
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
        WHERE id = (value->>'drill_id')::uuid AND library = p_library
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

REVOKE ALL ON FUNCTION public.save_training_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_training_plan(UUID, TIMESTAMPTZ, TEXT, DATE, TEXT, TEXT, JSONB, TEXT) TO authenticated;
