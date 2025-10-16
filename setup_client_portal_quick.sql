-- Quick Setup for Client Portal Tables
-- Run this in Supabase SQL Editor if migrations haven't been applied yet
-- This creates the necessary tables in the public schema for API access

-- ========================================
-- 1. CREATE CLIENT_PORTAL_USERS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS public.client_portal_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    -- Authentication (uses Supabase Auth)
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,

    -- User details
    full_name TEXT NOT NULL,
    phone TEXT,
    job_title TEXT,

    -- Status
    active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login_at TIMESTAMP WITH TIME ZONE,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT client_portal_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_portal_users_email ON public.client_portal_users(email);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_auth_user ON public.client_portal_users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_active ON public.client_portal_users(active);

-- Enable RLS
ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own profile"
    ON public.client_portal_users FOR SELECT
    USING (auth_user_id = auth.uid());

CREATE POLICY "Users can update own profile"
    ON public.client_portal_users FOR UPDATE
    USING (auth_user_id = auth.uid())
    WITH CHECK (auth_user_id = auth.uid());

-- ========================================
-- 2. CREATE CLIENT_ACCESS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS public.client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_portal_user_id UUID NOT NULL REFERENCES public.client_portal_users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,

    -- Permissions
    can_approve BOOLEAN DEFAULT true,
    can_reject BOOLEAN DEFAULT true,
    can_view_history BOOLEAN DEFAULT true,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT unique_user_client UNIQUE (client_portal_user_id, client_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_client_access_user ON public.client_access(client_portal_user_id);
CREATE INDEX IF NOT EXISTS idx_client_access_client ON public.client_access(client_id);

-- Enable RLS
ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own client access"
    ON public.client_access FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM public.client_portal_users cpu
            WHERE cpu.id = client_access.client_portal_user_id
            AND cpu.auth_user_id = auth.uid()
        )
    );

-- ========================================
-- 3. INSERT TEST USER DATA
-- ========================================

-- Insert test portal user linked to existing auth user
INSERT INTO public.client_portal_users (
    auth_user_id,
    email,
    full_name,
    phone,
    job_title,
    active,
    email_verified
)
SELECT
    '16b2da2b-1f97-420a-9420-9c17763068da'::UUID,  -- The auth user ID we created
    'klantportaal@test.nl',
    'Test Gebruiker',
    '+31612345678',
    'Test Beheerder',
    true,
    true
WHERE NOT EXISTS (
    SELECT 1 FROM public.client_portal_users
    WHERE email = 'klantportaal@test.nl'
);

-- Grant access to first active client
INSERT INTO public.client_access (
    client_portal_user_id,
    client_id,
    can_approve,
    can_reject,
    can_view_history
)
SELECT
    cpu.id,
    c.id,
    true,
    true,
    true
FROM public.client_portal_users cpu
CROSS JOIN (SELECT id FROM public.clients WHERE active = true LIMIT 1) c
WHERE cpu.email = 'klantportaal@test.nl'
AND NOT EXISTS (
    SELECT 1 FROM public.client_access ca
    WHERE ca.client_portal_user_id = cpu.id
    AND ca.client_id = c.id
);

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
DECLARE
    portal_users_count INTEGER;
    access_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO portal_users_count FROM public.client_portal_users;
    SELECT COUNT(*) INTO access_count FROM public.client_access;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL SETUP COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Portal Users: %', portal_users_count;
    RAISE NOTICE 'Client Access Records: %', access_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Test Login Credentials:';
    RAISE NOTICE '  Email: klantportaal@test.nl';
    RAISE NOTICE '  Password: klantportaal';
    RAISE NOTICE '========================================';
END $$;
