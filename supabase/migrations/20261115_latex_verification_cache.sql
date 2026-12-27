-- Scholarly 公式与推导验算助手：云端验算报告持久化缓存与高频推导复用表
CREATE TABLE IF NOT EXISTS public.latex_verification_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formula_hash VARCHAR(64) NOT NULL UNIQUE,
  mode VARCHAR(32) NOT NULL CHECK (mode IN ('comprehensive', 'equivalence', 'dimensions', 'expand_steps')),
  latex_snippet TEXT NOT NULL,
  context_snippet TEXT,
  deep_thinking BOOLEAN NOT NULL DEFAULT false,
  report_text TEXT NOT NULL,
  reasoning_text TEXT,
  first_verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  first_verified_user_name VARCHAR(128) NOT NULL DEFAULT '学术同行',
  hit_count INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_latex_verify_cache_hash
  ON public.latex_verification_cache (formula_hash);

CREATE INDEX IF NOT EXISTS idx_latex_verify_cache_mode
  ON public.latex_verification_cache (mode);

CREATE INDEX IF NOT EXISTS idx_latex_verify_cache_user_created
  ON public.latex_verification_cache (first_verified_by, created_at DESC);

ALTER TABLE public.latex_verification_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read latex verification cache" ON public.latex_verification_cache;
CREATE POLICY "Anyone can read latex verification cache"
  ON public.latex_verification_cache
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert latex verification cache" ON public.latex_verification_cache;
CREATE POLICY "Authenticated users can insert latex verification cache"
  ON public.latex_verification_cache
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = first_verified_by OR first_verified_by IS NULL);

DROP POLICY IF EXISTS "Authenticated users can update latex verification cache" ON public.latex_verification_cache;
CREATE POLICY "Authenticated users can update latex verification cache"
  ON public.latex_verification_cache
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.update_latex_verification_cache_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_latex_verification_cache_updated_at ON public.latex_verification_cache;
CREATE TRIGGER trg_latex_verification_cache_updated_at
  BEFORE UPDATE ON public.latex_verification_cache
  FOR EACH ROW
  EXECUTE FUNCTION public.update_latex_verification_cache_updated_at();

CREATE OR REPLACE FUNCTION public.increment_latex_verify_cache_hits(target_hash VARCHAR(64))
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.latex_verification_cache
  SET hit_count = hit_count + 1,
      updated_at = NOW()
  WHERE formula_hash = target_hash;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_latex_verify_cache_hits(VARCHAR) TO authenticated, anon;
