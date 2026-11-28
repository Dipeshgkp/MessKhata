-- Add billing cycle configuration to messes and next billing tracking to memberships
ALTER TABLE public.messes 
ADD COLUMN IF NOT EXISTS billing_cycle_type TEXT NOT NULL DEFAULT 'calendar_first';

ALTER TABLE public.memberships 
ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE;

ALTER TABLE public.memberships 
ADD COLUMN IF NOT EXISTS next_billing_date DATE;

ALTER TABLE public.memberships 
ADD COLUMN IF NOT EXISTS last_billed_period_key TEXT;
