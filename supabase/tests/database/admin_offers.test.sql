BEGIN;
SELECT plan(5);

SELECT ok(NOT has_table_privilege('authenticated', 'public.offers', 'SELECT'), 'signed-in users cannot read offers');
SELECT ok(NOT has_table_privilege('anon', 'public.offer_signatures', 'SELECT'), 'visitors cannot read signatures');
SELECT is((SELECT public FROM storage.buckets WHERE id = 'offers'), false, 'sent files are in a private bucket');

INSERT INTO public.offers (id, data) VALUES ('00000000-0000-4000-8000-0000000000aa', '{}');
UPDATE public.offers SET status = 'sent', sent_at = now() WHERE id = '00000000-0000-4000-8000-0000000000aa';

SELECT throws_ok($$UPDATE public.offers SET data = '{"price": 1}'$$, '55000', 'offer_sent', 'a sent offer cannot change');
SELECT throws_ok($$DELETE FROM public.offers$$, '55000', 'offer_sent', 'nor be removed');

SELECT * FROM finish();
ROLLBACK;
