-- ============================================================================
-- QHRT — module certificates
--
-- One certificate key per user per module, issued only after every chapter
-- is complete. The key is created by the server and is not writable by the
-- member.
-- Run after supabase/010_learning_modules.sql. Safe to re-run.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.module_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.learning_modules (id) ON DELETE CASCADE,
  certificate_key TEXT NOT NULL UNIQUE,
  earned_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_module_certificates_user
  ON public.module_certificates (user_id);

ALTER TABLE public.module_certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own module certificates" ON public.module_certificates;
CREATE POLICY "Users can view own module certificates"
  ON public.module_certificates FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT ON public.module_certificates TO authenticated;
GRANT ALL ON public.module_certificates TO service_role;
