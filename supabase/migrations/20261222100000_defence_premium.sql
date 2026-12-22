-- Standalone Defensopedia does not include Studio or the other libraries.
ALTER TABLE public.entitlements
  DROP CONSTRAINT entitlements_product_check,
  ADD CONSTRAINT entitlements_product_check
    CHECK (product IN ('rondo_premium', 'throwin_premium', 'defence_premium', 'pass'));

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
        OR (p_library = 'defence' AND e.product = 'defence_premium')
        OR (p_library = 'throwin' AND e.product = 'throwin_premium')
      )
  );
$$;
REVOKE ALL ON FUNCTION public.has_library_access(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_library_access(TEXT) TO authenticated;

-- Published metadata remains public. Only a paid account can read the
-- ordered items and coaching notes of a Premium defence collection.
CREATE POLICY defence_collection_items_guest ON public.collection_items
  AS RESTRICTIVE FOR SELECT TO anon
  USING (EXISTS (
    SELECT 1 FROM public.collections c WHERE c.id = collection_id
      AND (c.library <> 'defence' OR c.access = 'free')
  ));

CREATE POLICY defence_collection_items_member ON public.collection_items
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.collections c WHERE c.id = collection_id
      AND (c.library <> 'defence' OR c.access = 'free' OR public.has_library_access('defence'))
  ));

ALTER TABLE public.subscribers
  DROP CONSTRAINT subscribers_list_check,
  ADD CONSTRAINT subscribers_list_check CHECK (list IN ('newsletter_rondo', 'newsletter_throwin', 'ebook_rondo_50', 'ebook_throwin', 'ebook_defence'));
