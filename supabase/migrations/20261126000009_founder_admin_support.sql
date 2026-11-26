-- Founder Super Admin Schema Extensions
ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS resolved_at timestamptz;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_super_admin boolean NOT NULL DEFAULT false;

ALTER TABLE public.messes
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
