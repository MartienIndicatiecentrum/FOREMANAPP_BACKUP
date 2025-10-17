-- ========================================
-- MIGRATION: Create Signature Storage Bucket
-- Created: 2025-10-17
-- Purpose: Set up storage bucket for work order digital signatures
-- ========================================

-- ========================================
-- 1. CREATE STORAGE BUCKET FOR SIGNATURES
-- ========================================

-- Create storage bucket for work order signatures
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'work-order-signatures',
  'work-order-signatures',
  true,  -- Public bucket for easy retrieval
  2097152,  -- 2MB file size limit
  ARRAY['image/png', 'image/jpeg', 'image/jpg']  -- Allow only image formats
)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 2. STORAGE POLICIES
-- ========================================

-- Allow authenticated users to upload signatures (client portal users and office staff)
CREATE POLICY "Authenticated users can upload signatures"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'work-order-signatures');

-- Allow public read access to signatures (needed for viewing in client portal and office)
CREATE POLICY "Public can view signatures"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'work-order-signatures');

-- Only admins can delete signatures
CREATE POLICY "Only admins can delete signatures"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'work-order-signatures'
    AND public.has_role(auth.uid(), 'ADMIN')
  );

-- ========================================
-- 3. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SIGNATURE STORAGE BUCKET CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Bucket: work-order-signatures';
    RAISE NOTICE 'Public Access: ✓ Enabled for viewing';
    RAISE NOTICE 'File Size Limit: 2MB';
    RAISE NOTICE 'Allowed Types: PNG, JPEG, JPG';
    RAISE NOTICE '';
    RAISE NOTICE 'Storage Policies:';
    RAISE NOTICE '  - ✓ Authenticated users can upload';
    RAISE NOTICE '  - ✓ Public can view signatures';
    RAISE NOTICE '  - ✓ Only admins can delete';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Test signature upload from client portal
-- 2. Verify signature display in both portals
-- 3. Test complete approval workflow with signature
-- ========================================
