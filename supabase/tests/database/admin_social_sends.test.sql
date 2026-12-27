BEGIN;
SELECT plan(4);

SELECT ok(NOT has_table_privilege('authenticated', 'public.social_sends', 'SELECT'), 'signed-in users cannot read sends');

INSERT INTO public.social_posts (id, code, title, channel, caption, target)
  VALUES ('00000000-0000-4000-8000-0000000000bb', 'send-test', 'Test', 'x', 'first', '/board');
INSERT INTO public.social_sends (post_id, state) VALUES ('00000000-0000-4000-8000-0000000000bb', 'queued');

SELECT throws_ok($$UPDATE public.social_posts SET caption = 'second' WHERE code = 'send-test'$$,
  '55000', 'in_buffer', 'a post Buffer holds cannot change quietly');
SELECT lives_ok($$UPDATE public.social_posts SET posted_url = 'https://x.com/a/1' WHERE code = 'send-test'$$,
  'the address of the published post can still be noted');
SELECT throws_ok($$DELETE FROM public.social_posts WHERE code = 'send-test'$$, '23503', NULL, 'nor can it be removed');

SELECT * FROM finish();
ROLLBACK;
