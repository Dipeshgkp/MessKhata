-- Description: Storage bucket path scoping and security hardening for mess-assets
-- Prevents cross-tenant asset tampering and enforces folder-level ownership

-- 1. Tighten upload policy to own mess folder
ALTER POLICY "Authenticated upload mess assets" ON storage.objects
WITH CHECK (
  bucket_id = 'mess-assets'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM public.messes
    WHERE messes.id::text = (storage.foldername(name))[1]
      AND messes.owner_id = auth.uid()
  )
);

-- 2. Tighten update policy to own mess folder
ALTER POLICY "Authenticated update mess assets" ON storage.objects
USING (
  bucket_id = 'mess-assets'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM public.messes
    WHERE messes.id::text = (storage.foldername(name))[1]
      AND messes.owner_id = auth.uid()
  )
)
WITH CHECK (
  bucket_id = 'mess-assets'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM public.messes
    WHERE messes.id::text = (storage.foldername(name))[1]
      AND messes.owner_id = auth.uid()
  )
);

-- 3. Tighten delete policy to own mess folder
ALTER POLICY "Authenticated delete mess assets" ON storage.objects
USING (
  bucket_id = 'mess-assets'
  AND auth.role() = 'authenticated'
  AND EXISTS (
    SELECT 1 FROM public.messes
    WHERE messes.id::text = (storage.foldername(name))[1]
      AND messes.owner_id = auth.uid()
  )
);

-- 4. Strict Bucket Configuration (Max 2MB, Images Only)
UPDATE storage.buckets
SET file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'mess-assets';
