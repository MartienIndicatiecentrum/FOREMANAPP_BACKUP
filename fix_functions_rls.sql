-- Fix RLS policies for functions table
-- This allows authenticated users to read functions

BEGIN;

-- Enable RLS on functions table (if not already enabled)
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated users to read functions" ON public.functions;
DROP POLICY IF EXISTS "Allow office users to manage functions" ON public.functions;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.functions;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON public.functions;

-- Create simple read policy for ALL authenticated users
CREATE POLICY "Allow authenticated users to read functions"
    ON public.functions
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to insert new functions (for custom function feature)
CREATE POLICY "Allow authenticated users to insert functions"
    ON public.functions
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

-- Only office users can update/delete functions
CREATE POLICY "Allow office users to manage functions"
    ON public.functions
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'office'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'office'
        )
    );

COMMIT;

-- Test the policies
SELECT 'Testing functions read access...' as status;
SELECT id, code, label FROM public.functions ORDER BY label LIMIT 5;
