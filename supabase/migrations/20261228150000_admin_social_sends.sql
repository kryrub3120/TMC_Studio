-- Publishing through Buffer: at most one send per post, and no quiet changes to a post Buffer holds.
-- Only the admin-buffer function (main admin) and the nightly refresh, both service role, write here.

CREATE TABLE public.social_sends (
  -- The primary key is the claim: of two clicks only one gets the row.
  post_id        UUID PRIMARY KEY REFERENCES public.social_posts(id) ON DELETE RESTRICT,
  -- 'unknown': Buffer did not answer, so it has to be looked up there before anything is sent again.
  state          TEXT NOT NULL DEFAULT 'sending' CHECK (state IN ('sending', 'unknown', 'queued', 'sent')),
  buffer_post_id TEXT,
  media_url      TEXT CHECK (media_url IS NULL OR (media_url ~ '^https://' AND char_length(media_url) <= 500)),
  -- As Buffer counts them, by type. A number it does not have arrives as 0.
  metrics        JSONB,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.social_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.social_sends FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.social_sends TO service_role;
GRANT SELECT, UPDATE ON TABLE public.social_posts TO service_role;

CREATE FUNCTION public.social_posts_in_buffer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (OLD.caption, OLD.scheduled_at, OLD.account_id, OLD.channel)
       IS DISTINCT FROM (NEW.caption, NEW.scheduled_at, NEW.account_id, NEW.channel)
     AND EXISTS (SELECT 1 FROM public.social_sends s WHERE s.post_id = OLD.id AND s.state <> 'sent') THEN
    RAISE EXCEPTION 'in_buffer' USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER social_posts_in_buffer BEFORE UPDATE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.social_posts_in_buffer();
REVOKE ALL ON FUNCTION public.social_posts_in_buffer() FROM PUBLIC, anon, authenticated;
