-- C2-4: every dictionary term has PL, EN and ES labels.
begin;
select plan(3);

select cmp_ok((select count(*)::int from public.dictionary_terms), '>=', 70, 'dictionaries are seeded');
select is(
  (select count(*)::int from public.dictionary_terms where coalesce(btrim(label_es), '') = ''),
  0, 'no dictionary term is missing label_es');
select is(
  (select label_es from public.dictionary_terms where list = 'zone' and code = 'high'),
  'Alta (tercio ofensivo)', 'label_es is matched by list and code');

select * from finish();
rollback;
