-- Add preferred_language to public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language text DEFAULT 'en' CHECK (preferred_language in ('en', 'hi', 'mr'));
