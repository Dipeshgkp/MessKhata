-- Migration: Add dedicated Paneer and Chicken special meal toggles, student default preference, and choice tracking
ALTER TABLE public.menus
  ADD COLUMN IF NOT EXISTS has_paneer_special boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS paneer_price numeric DEFAULT 100,
  ADD COLUMN IF NOT EXISTS has_chicken_special boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS chicken_price numeric DEFAULT 120;

ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS default_special_choice text CHECK (default_special_choice IN ('paneer', 'chicken') OR default_special_choice IS NULL);

ALTER TABLE public.meal_entries
  ADD COLUMN IF NOT EXISTS special_choice text CHECK (special_choice IN ('paneer', 'chicken') OR special_choice IS NULL);
