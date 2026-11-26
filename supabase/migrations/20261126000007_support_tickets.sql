-- Description: Create support_tickets table with RLS for public submissions
-- Enables customer and owner support and grievance redressal under Indian IT / DPDP Act

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  contact_email text NOT NULL,
  phone text,
  role text CHECK (role IN ('student', 'owner', 'visitor')),
  mess_code text,
  category text CHECK (category IN ('login_otp', 'billing_khata', 'data_deletion', 'bug_report', 'other')),
  subject text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'support_tickets' AND policyname = 'Public and users can insert support tickets'
  ) THEN
    CREATE POLICY "Public and users can insert support tickets"
    ON public.support_tickets
    FOR INSERT
    WITH CHECK (true);
  END IF;
END $$;
