-- Add special meal custom pricing columns
ALTER TABLE public.menus
ADD COLUMN IF NOT EXISTS apply_special_surcharge_to_monthly boolean not null default false;

ALTER TABLE public.menus
ADD COLUMN IF NOT EXISTS special_price numeric;

ALTER TABLE public.meal_entries
ADD COLUMN IF NOT EXISTS unit_price numeric;
