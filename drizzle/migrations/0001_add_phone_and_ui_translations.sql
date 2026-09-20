ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.ui_translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  language TEXT NOT NULL,
  cache_key TEXT NOT NULL,
  strings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (language, cache_key)
);

GRANT SELECT ON public.ui_translations TO anon;
GRANT SELECT ON public.ui_translations TO authenticated;
GRANT ALL ON public.ui_translations TO service_role;

ALTER TABLE public.ui_translations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read ui translations" ON public.ui_translations;
CREATE POLICY "Anyone can read ui translations"
ON public.ui_translations FOR SELECT
TO anon, authenticated
USING (true);
