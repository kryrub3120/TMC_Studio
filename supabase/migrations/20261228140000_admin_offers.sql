-- TMC Admin offers: drafts, sent offers that can no longer change, the signature and a private place
-- for the sent files. Only the admin-offers function (main admin, service role) reads or writes.

CREATE TABLE public.offer_signatures (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  data       JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.offers (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data       JSONB NOT NULL CHECK (char_length(data::text) <= 8000),
  -- 'unknown': the e-mail service did not answer, so nobody may send again without looking there.
  status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sending', 'sent', 'unknown')),
  -- The signature as it was sent.
  signature  JSONB,
  pdf_path   TEXT,
  message_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  sent_at    TIMESTAMPTZ
);

CREATE FUNCTION public.offers_keep_sent()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF OLD.status = 'sent' THEN
    RAISE EXCEPTION 'offer_sent' USING ERRCODE = '55000';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
CREATE TRIGGER offers_keep_sent BEFORE UPDATE OR DELETE ON public.offers
  FOR EACH ROW EXECUTE FUNCTION public.offers_keep_sent();

ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.offers, public.offer_signatures FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.offers TO service_role;
GRANT SELECT, INSERT ON TABLE public.offer_signatures TO service_role;
REVOKE ALL ON FUNCTION public.offers_keep_sent() FROM PUBLIC, anon, authenticated;

INSERT INTO storage.buckets (id, name, public) VALUES ('offers', 'offers', false) ON CONFLICT (id) DO NOTHING;
