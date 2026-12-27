-- Trash: a deleted project can be restored for 7 days, then it is removed for good.
ALTER TABLE public.projects
  ADD COLUMN deleted_at TIMESTAMPTZ,
  -- Who moved it to Trash (shown once clubs share a Trash).
  ADD COLUMN deleted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX idx_projects_deleted_at ON public.projects(deleted_at) WHERE deleted_at IS NOT NULL;

-- Only the owner moves a project to Trash or back (the same rule as deleting it),
-- the server sets the time and the person, and nothing writes into a trashed project:
-- a board still open somewhere must not change the copy that waits there.
CREATE FUNCTION public.guard_project_trash()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    -- auth.uid() is NULL for the service role and for SQL run by the database itself.
    IF auth.uid() IS NOT NULL THEN
      IF OLD.user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Only the project owner can delete or restore it' USING ERRCODE = '42501';
      END IF;
      IF NEW.deleted_at IS NOT NULL THEN
        NEW.deleted_at := now();
        NEW.deleted_by := auth.uid();
      END IF;
    END IF;
    IF NEW.deleted_at IS NULL THEN
      NEW.deleted_by := NULL;
    END IF;
  ELSE
    IF auth.uid() IS NOT NULL AND NEW.deleted_by IS NOT NULL THEN
      NEW.deleted_by := OLD.deleted_by;
    END IF;
    IF OLD.deleted_at IS NOT NULL
       AND (NEW.document IS DISTINCT FROM OLD.document OR NEW.name IS DISTINCT FROM OLD.name) THEN
      RAISE EXCEPTION 'project_trashed' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_project_trash() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER guard_project_trash
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.guard_project_trash();

-- A link for players stops while its project is in Trash and works again after restore.
CREATE OR REPLACE FUNCTION public.get_shared_animation(p_id TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object('title', s.title, 'view', s.view, 'payload', s.payload)
  FROM public.shared_animations s
  WHERE s.id = p_id AND s.revoked_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = s.project_id AND p.deleted_at IS NOT NULL);
$$;

CREATE OR REPLACE FUNCTION public.get_shared_preview(p_id TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.preview FROM public.shared_animations s
  WHERE s.id = p_id AND s.revoked_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = s.project_id AND p.deleted_at IS NOT NULL);
$$;

-- The daily cleanup.
CREATE FUNCTION public.purge_trashed_projects()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  DELETE FROM public.projects WHERE deleted_at < now() - INTERVAL '7 days';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_trashed_projects() FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('purge-trashed-projects', '17 3 * * *', 'SELECT public.purge_trashed_projects()');
