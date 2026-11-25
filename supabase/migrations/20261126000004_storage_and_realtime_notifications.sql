-- Migration: 20261126000004_storage_and_realtime_notifications.sql
-- Description: Create mess-assets storage bucket and enable realtime on notifications table

-- 1. Create storage bucket for mess assets (UPI QR codes, logos, standees)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'mess-assets',
  'mess-assets',
  true,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE 
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

-- 2. Storage Policies for mess-assets
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public view mess assets'
  ) THEN
    CREATE POLICY "Public view mess assets" ON storage.objects
      FOR SELECT USING (bucket_id = 'mess-assets');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated upload mess assets'
  ) THEN
    CREATE POLICY "Authenticated upload mess assets" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = 'mess-assets' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated update mess assets'
  ) THEN
    CREATE POLICY "Authenticated update mess assets" ON storage.objects
      FOR UPDATE USING (bucket_id = 'mess-assets' AND auth.role() = 'authenticated');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated delete mess assets'
  ) THEN
    CREATE POLICY "Authenticated delete mess assets" ON storage.objects
      FOR DELETE USING (bucket_id = 'mess-assets' AND auth.role() = 'authenticated');
  END IF;
END $$;

-- 3. Add notifications to Supabase Realtime
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
END $$;
