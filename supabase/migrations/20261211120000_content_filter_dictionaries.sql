-- Localized filter labels for numeric player ranges and the drills.access enum.
INSERT INTO public.dictionary_terms (list, code, sort, label_pl, label_en, label_es)
VALUES
  ('players', '4_6',   1, '4–6',         '4–6',          '4–6'),
  ('players', '7_9',   2, '7–9',         '7–9',          '7–9'),
  ('players', '10_12', 3, '10–12',       '10–12',        '10–12'),
  ('players', '13_up', 4, '13 i więcej', '13 and over',  '13 o más'),
  ('access',  'free',  1, 'Darmowe',     'Free',         'Gratis'),
  ('access',  'premium', 2, 'Premium',  'Premium',      'Premium')
ON CONFLICT (list, code) DO NOTHING;
