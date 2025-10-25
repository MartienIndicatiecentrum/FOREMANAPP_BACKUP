-- ========================================
-- MIGRATION: Unified Auth System
-- Created: 2025-10-18
-- Purpose: Merge staff and client portal auth into one unified system
-- ========================================

-- ========================================
-- BACKUP CHECK: Run this first!
-- ========================================
-- Make sure you have a backup before running:
-- supabase db dump -f backup_before_unified_auth.sql

-- ========================================
-- STEP 1: Add CLIENT role to user_roles
-- ========================================

-- First, check if user_roles has a check constraint on role
DO $$
DECLARE
    constraint_exists BOOLEAN;
BEGIN
    -- Check if there's a check constraint on the role column
    SELECT EXISTS (
        SELECT 1
        FROM information_schema.constraint_column_usage ccu
        JOIN information_schema.table_constraints tc
            ON ccu.constraint_name = tc.constraint_name
        WHERE tc.table_name = 'user_roles'
        AND tc.constraint_type = 'CHECK'
        AND ccu.column_name = 'role'
    ) INTO constraint_exists;

    IF constraint_exists THEN
        -- Drop existing constraint (we'll recreate it with CLIENT added)
        ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
        RAISE NOTICE 'Dropped existing role check constraint';
    END IF;
END $$;

-- Add new check constraint with CLIENT role included
ALTER TABLE public.user_roles
ADD CONSTRAINT user_roles_role_check
CHECK (role IN ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT'));

COMMENT ON CONSTRAINT user_roles_role_check ON public.user_roles IS
'Valid roles: ADMIN (full access), OFFICE (kantoor portal), FOREMAN (voorman portal), CLIENT (client portal)';

-- ========================================
-- STEP 2: Create user_client_access table
-- ========================================
-- This replaces client_access but links directly to auth users

CREATE TABLE IF NOT EXISTS public.user_client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,

    -- Permissions (same as before)
    can_approve BOOLEAN DEFAULT true,
    can_reject BOOLEAN DEFAULT true,
    can_view_history BOOLEAN DEFAULT true,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT unique_user_client_access UNIQUE (user_id, client_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_client_access_user ON public.user_client_access(user_id);
CREATE INDEX IF NOT EXISTS idx_user_client_access_client ON public.user_client_access(client_id);

-- Enable RLS
ALTER TABLE public.user_client_access ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own client access"
    ON public.user_client_access FOR SELECT
    USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all client access"
    ON public.user_client_access FOR ALL
    USING (public.has_role(auth.uid(), 'ADMIN'))
    WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

COMMENT ON TABLE public.user_client_access IS 'Maps users to clients they can access in the client portal';

-- ========================================
-- STEP 3: Add client-related fields to profiles
-- ========================================
-- Add fields that were in client_portal_users to profiles

DO $$
BEGIN
    -- Add job_title if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'job_title'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN job_title TEXT;
        RAISE NOTICE 'Added job_title column to profiles';
    END IF;

    -- Add last_login_at if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'last_login_at'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN last_login_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE 'Added last_login_at column to profiles';
    END IF;

    -- Add active flag if it doesn't exist (default true for existing users)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'active'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN active BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added active column to profiles';
    END IF;

    -- Add email_verified flag if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name = 'email_verified'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN email_verified BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added email_verified column to profiles';
    END IF;
END $$;

-- Create index on active users for performance
CREATE INDEX IF NOT EXISTS idx_profiles_active ON public.profiles(active) WHERE active = true;

-- ========================================
-- STEP 4: Migrate data from client_portal_users
-- ========================================

-- Migrate client portal users to the unified system
DO $$
DECLARE
    portal_user RECORD;
    migrated_count INTEGER := 0;
BEGIN
    -- Loop through all client portal users
    FOR portal_user IN
        SELECT * FROM public.client_portal_users
    LOOP
        -- Update or insert into profiles
        INSERT INTO public.profiles (
            id,
            email,
            full_name,
            phone,
            job_title,
            active,
            email_verified,
            last_login_at,
            updated_at
        )
        VALUES (
            portal_user.auth_user_id,
            portal_user.email,
            portal_user.full_name,
            portal_user.phone,
            portal_user.job_title,
            portal_user.active,
            portal_user.email_verified,
            portal_user.last_login_at,
            portal_user.updated_at
        )
        ON CONFLICT (id) DO UPDATE SET
            job_title = EXCLUDED.job_title,
            active = EXCLUDED.active,
            email_verified = EXCLUDED.email_verified,
            last_login_at = EXCLUDED.last_login_at,
            updated_at = NOW();

        -- Add CLIENT role if not exists
        INSERT INTO public.user_roles (user_id, role)
        VALUES (portal_user.auth_user_id, 'CLIENT')
        ON CONFLICT (user_id, role) DO NOTHING;

        -- Migrate client access
        INSERT INTO public.user_client_access (
            user_id,
            client_id,
            can_approve,
            can_reject,
            can_view_history,
            created_at
        )
        SELECT
            portal_user.auth_user_id,
            ca.client_id,
            ca.can_approve,
            ca.can_reject,
            ca.can_view_history,
            ca.created_at
        FROM public.client_access ca
        WHERE ca.client_portal_user_id = portal_user.id
        ON CONFLICT (user_id, client_id) DO UPDATE SET
            can_approve = EXCLUDED.can_approve,
            can_reject = EXCLUDED.can_reject,
            can_view_history = EXCLUDED.can_view_history;

        migrated_count := migrated_count + 1;
    END LOOP;

    RAISE NOTICE 'Migrated % client portal users to unified auth system', migrated_count;
END $$;

-- ========================================
-- STEP 5: Create helper functions
-- ========================================

-- Function to check if user has access to a specific client
CREATE OR REPLACE FUNCTION public.has_client_access(
    p_user_id UUID,
    p_client_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM public.user_client_access
        WHERE user_id = p_user_id
        AND client_id = p_client_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.has_client_access IS 'Check if user has access to a specific client';

-- Function to get user's available portals based on roles
CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE (
    portal TEXT,
    display_name TEXT,
    route TEXT,
    icon TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT
        CASE ur.role
            WHEN 'ADMIN' THEN 'admin'
            WHEN 'OFFICE' THEN 'office'
            WHEN 'FOREMAN' THEN 'foreman'
            WHEN 'CLIENT' THEN 'client'
        END as portal,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Admin Panel'
            WHEN 'OFFICE' THEN 'Kantoorportaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Klantportaal'
        END as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/portal'
        END as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Shield'
            WHEN 'OFFICE' THEN 'Building2'
            WHEN 'FOREMAN' THEN 'ClipboardList'
            WHEN 'CLIENT' THEN 'FileCheck'
        END as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY
        CASE ur.role
            WHEN 'ADMIN' THEN 1
            WHEN 'OFFICE' THEN 2
            WHEN 'FOREMAN' THEN 3
            WHEN 'CLIENT' THEN 4
        END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.get_user_portals IS 'Get list of portals available to user based on their roles';

-- ========================================
-- STEP 6: Update RLS policies for client portal views
-- ========================================

-- NOTE: work_orders is a VIEW, not a table. RLS policies cannot be applied to views.
-- The view itself handles access control through its WHERE clause.
-- See migration 20251018200001 for work_orders view update.

-- ========================================
-- STEP 7: Create backward compatibility view
-- ========================================
-- For any code still referencing client_portal_users

CREATE OR REPLACE VIEW public.client_portal_users_compat AS
SELECT
    p.id,
    p.id as auth_user_id,
    p.email,
    p.full_name,
    p.phone,
    p.job_title,
    p.active,
    p.email_verified,
    p.last_login_at,
    p.created_at,
    p.updated_at
FROM public.profiles p
WHERE EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = p.id AND ur.role = 'CLIENT'
);

COMMENT ON VIEW public.client_portal_users_compat IS 'Backward compatibility view for client_portal_users table';

-- ========================================
-- STEP 8: Verification
-- ========================================

DO $$
DECLARE
    client_users_count INTEGER;
    client_access_count INTEGER;
    migrated_roles_count INTEGER;
BEGIN
    -- Count client users in new system
    SELECT COUNT(*) INTO migrated_roles_count
    FROM public.user_roles
    WHERE role = 'CLIENT';

    -- Count client access records
    SELECT COUNT(*) INTO client_access_count
    FROM public.user_client_access;

    -- Count original client portal users
    SELECT COUNT(*) INTO client_users_count
    FROM public.client_portal_users;

    RAISE NOTICE '====================================';
    RAISE NOTICE 'Unified Auth Migration Complete!';
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Original client portal users: %', client_users_count;
    RAISE NOTICE 'Migrated CLIENT roles: %', migrated_roles_count;
    RAISE NOTICE 'Migrated client access records: %', client_access_count;
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Available roles: ADMIN, OFFICE, FOREMAN, CLIENT';
    RAISE NOTICE 'New table: user_client_access';
    RAISE NOTICE 'New functions: has_client_access(), get_user_portals()';
    RAISE NOTICE '====================================';

    IF migrated_roles_count < client_users_count THEN
        RAISE WARNING 'Some client users may not have been migrated. Check logs.';
    END IF;
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Update useAuth hook to support CLIENT role
-- 2. Create PortalSwitcher component
-- 3. Update portal pages to use unified auth
-- 4. Test thoroughly before dropping old tables
-- ========================================

-- NOTE: DO NOT drop client_portal_users and client_access tables yet!
-- Keep them for rollback capability until fully tested.
