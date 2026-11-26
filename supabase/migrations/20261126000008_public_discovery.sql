-- Add public discovery columns to messes
ALTER TABLE public.messes
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS area_landmark text,
  ADD COLUMN IF NOT EXISTS diet_type text NOT NULL DEFAULT 'pure_veg' CHECK (diet_type IN ('pure_veg', 'veg_nonveg'));

CREATE INDEX IF NOT EXISTS idx_messes_public_discovery 
  ON public.messes (is_public, is_published) 
  WHERE is_public = true AND is_published = true;
