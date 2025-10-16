-- ========================================
-- MIGRATION: Create Work Order and Client Approval System
-- Created: 2025-10-16
-- Purpose: Add client approval workflow between weekly statements and invoices
-- Status: Client Approval Workflow - Phase 1
-- ========================================

-- ========================================
-- NEW WORKFLOW:
-- Afrekenstaat (APPROVED) → Opdrachtbon (SENT) → Client Approval → Opdrachtbon (APPROVED) → Factuur
-- ========================================

-- ========================================
-- 1. CREATE CLIENTS TABLE IN PUBLIC SCHEMA (IF NOT EXISTS)
-- ========================================

-- Clients table for company/organization management
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    company_name TEXT,
    kvk_number TEXT,  -- Dutch Chamber of Commerce number
    btw_number TEXT,  -- VAT number

    -- Contact information
    email TEXT,
    phone TEXT,
    website TEXT,

    -- Address
    street TEXT,
    house_number TEXT,
    postal_code TEXT,
    city TEXT,
    country TEXT DEFAULT 'Nederland',

    -- Financial
    payment_terms_days INTEGER DEFAULT 30,
    default_btw_percentage NUMERIC(5, 2) DEFAULT 21.00,

    -- Status
    active BOOLEAN DEFAULT true,

    -- Metadata
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id)
);

-- Add missing columns to existing clients table
DO $$
BEGIN
    -- Add company_name if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'company_name'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN company_name TEXT;
    END IF;

    -- Add kvk_number if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'kvk_number'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN kvk_number TEXT;
    END IF;

    -- Add btw_number if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'btw_number'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN btw_number TEXT;
    END IF;

    -- Add website if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'website'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN website TEXT;
    END IF;

    -- Add street if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'street'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN street TEXT;
    END IF;

    -- Add house_number if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'house_number'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN house_number TEXT;
    END IF;

    -- Add postal_code if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'postal_code'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN postal_code TEXT;
    END IF;

    -- Add city if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'city'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN city TEXT;
    END IF;

    -- Add country if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'country'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN country TEXT DEFAULT 'Nederland';
    END IF;

    -- Add payment_terms_days if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'payment_terms_days'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN payment_terms_days INTEGER DEFAULT 30;
    END IF;

    -- Add default_btw_percentage if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'default_btw_percentage'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN default_btw_percentage NUMERIC(5, 2) DEFAULT 21.00;
    END IF;

    -- Add notes if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'notes'
    ) THEN
        ALTER TABLE public.clients ADD COLUMN notes TEXT;
    END IF;

    -- Add contact_person if it doesn't exist (old name was contact_name)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'contact_person'
    ) THEN
        -- Check if we need to rename contact_name to contact_person
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'contact_name'
        ) THEN
            ALTER TABLE public.clients RENAME COLUMN contact_name TO contact_person;
        ELSE
            ALTER TABLE public.clients ADD COLUMN contact_person TEXT;
        END IF;
    END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_clients_name ON public.clients(name);
CREATE INDEX IF NOT EXISTS idx_clients_company_name ON public.clients(company_name);
CREATE INDEX IF NOT EXISTS idx_clients_kvk ON public.clients(kvk_number);
CREATE INDEX IF NOT EXISTS idx_clients_active ON public.clients(active);

-- Comments
COMMENT ON TABLE public.clients IS 'Klanten - Client companies and organizations';
COMMENT ON COLUMN public.clients.kvk_number IS 'KVK (Chamber of Commerce) registration number';
COMMENT ON COLUMN public.clients.btw_number IS 'BTW (VAT) number for invoicing';

-- ========================================
-- 2. ADD CLIENT_ID TO PROJECTS TABLE (IF NOT EXISTS)
-- ========================================

-- Add client_id column to projects if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'projects'
        AND column_name = 'client_id'
    ) THEN
        ALTER TABLE public.projects ADD COLUMN client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT;
        CREATE INDEX IF NOT EXISTS idx_projects_client ON public.projects(client_id);
        COMMENT ON COLUMN public.projects.client_id IS 'Client that owns this project';
        RAISE NOTICE 'Added client_id column to projects table';
    ELSE
        RAISE NOTICE 'client_id column already exists in projects table';
    END IF;
END $$;

-- ========================================
-- 3. CREATE WORK_ORDERS TABLE IN KANTOOR SCHEMA
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.work_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    -- Reference to weekly statement
    weekly_statement_id UUID NOT NULL REFERENCES kantoor.weekly_statements(id) ON DELETE RESTRICT,

    -- Work order details
    work_order_number TEXT UNIQUE NOT NULL,
    work_order_date DATE NOT NULL DEFAULT CURRENT_DATE,

    -- Client information (from project → client)
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    client_id UUID REFERENCES public.clients(id) ON DELETE RESTRICT,

    -- Status workflow: DRAFT → SENT → APPROVED/REJECTED/EXPIRED
    status TEXT CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED')) DEFAULT 'DRAFT',

    -- Amounts (copied from weekly statement)
    total_hours NUMERIC(10, 2) DEFAULT 0,
    total_staff_costs NUMERIC(12, 2) DEFAULT 0,
    total_machine_costs NUMERIC(12, 2) DEFAULT 0,
    total_overtime_costs NUMERIC(12, 2) DEFAULT 0,
    total_costs NUMERIC(12, 2) DEFAULT 0,
    btw_percentage NUMERIC(5, 2) DEFAULT 21.00,
    btw_amount NUMERIC(12, 2),
    total_including_btw NUMERIC(12, 2),

    -- Dates
    sent_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejected_at TIMESTAMP WITH TIME ZONE,
    expiry_date DATE,  -- Default 14 days from sent_at

    -- Approval/Rejection
    approved_by_client_user_id UUID,  -- References kantoor.client_portal_users
    rejection_reason TEXT,
    rejection_notes TEXT,

    -- Digital signature
    signature_url TEXT,  -- Supabase Storage URL
    signature_metadata JSONB,  -- IP, user agent, timestamp

    -- Metadata
    notes TEXT,
    internal_notes TEXT,
    attachments JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),

    -- Constraints
    CONSTRAINT unique_work_order_per_statement UNIQUE (weekly_statement_id),
    CONSTRAINT valid_expiry_date CHECK (expiry_date IS NULL OR expiry_date > work_order_date)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_work_orders_statement ON kantoor.work_orders(weekly_statement_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_project ON kantoor.work_orders(project_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_client ON kantoor.work_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON kantoor.work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_number ON kantoor.work_orders(work_order_number);
CREATE INDEX IF NOT EXISTS idx_work_orders_sent_at ON kantoor.work_orders(sent_at);
CREATE INDEX IF NOT EXISTS idx_work_orders_expiry ON kantoor.work_orders(expiry_date);

-- Comments
COMMENT ON TABLE kantoor.work_orders IS 'Opdrachtbonnen - Work orders sent to clients for approval before invoicing';
COMMENT ON COLUMN kantoor.work_orders.status IS 'DRAFT: being prepared, SENT: sent to client awaiting approval, APPROVED: client approved, REJECTED: client rejected, EXPIRED: approval deadline passed';
COMMENT ON COLUMN kantoor.work_orders.expiry_date IS 'Deadline for client approval (typically 14 days from sent_at)';

-- ========================================
-- 4. CREATE CLIENT_PORTAL_USERS TABLE IN KANTOOR SCHEMA
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.client_portal_users (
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

    -- Password reset
    password_reset_token TEXT,
    password_reset_expires_at TIMESTAMP WITH TIME ZONE,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),

    CONSTRAINT client_portal_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_client_portal_users_email ON kantoor.client_portal_users(email);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_auth_user ON kantoor.client_portal_users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_active ON kantoor.client_portal_users(active);

-- Comments
COMMENT ON TABLE kantoor.client_portal_users IS 'Client portal users for work order approval';
COMMENT ON COLUMN kantoor.client_portal_users.auth_user_id IS 'Links to Supabase auth.users table';

-- ========================================
-- 5. CREATE CLIENT_ACCESS TABLE (JUNCTION TABLE)
-- ========================================

-- Many-to-many relationship: client portal users can access multiple clients
CREATE TABLE IF NOT EXISTS kantoor.client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_portal_user_id UUID NOT NULL REFERENCES kantoor.client_portal_users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,

    -- Permissions (future enhancement)
    can_approve BOOLEAN DEFAULT true,
    can_reject BOOLEAN DEFAULT true,
    can_view_history BOOLEAN DEFAULT true,

    -- Metadata
    granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    granted_by UUID REFERENCES public.profiles(id),

    CONSTRAINT unique_user_client UNIQUE (client_portal_user_id, client_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_client_access_user ON kantoor.client_access(client_portal_user_id);
CREATE INDEX IF NOT EXISTS idx_client_access_client ON kantoor.client_access(client_id);

-- Comments
COMMENT ON TABLE kantoor.client_access IS 'Links client portal users to the clients they can access';

-- ========================================
-- 6. CREATE CLIENT_APPROVALS TABLE (AUDIT TRAIL)
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.client_approvals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    -- References
    work_order_id UUID NOT NULL REFERENCES kantoor.work_orders(id) ON DELETE CASCADE,
    client_portal_user_id UUID NOT NULL REFERENCES kantoor.client_portal_users(id) ON DELETE RESTRICT,

    -- Action
    action TEXT CHECK (action IN ('APPROVED', 'REJECTED', 'VIEWED', 'DOWNLOADED')) NOT NULL,

    -- Approval/Rejection details
    notes TEXT,
    signature_url TEXT,  -- Link to signature image in Supabase Storage

    -- Audit information
    ip_address INET,
    user_agent TEXT,
    browser_info JSONB,
    device_info JSONB,

    -- Timestamp
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_client_approvals_work_order ON kantoor.client_approvals(work_order_id);
CREATE INDEX IF NOT EXISTS idx_client_approvals_user ON kantoor.client_approvals(client_portal_user_id);
CREATE INDEX IF NOT EXISTS idx_client_approvals_action ON kantoor.client_approvals(action);
CREATE INDEX IF NOT EXISTS idx_client_approvals_created_at ON kantoor.client_approvals(created_at);

-- Comments
COMMENT ON TABLE kantoor.client_approvals IS 'Audit trail of all client approval actions';
COMMENT ON COLUMN kantoor.client_approvals.action IS 'APPROVED: client approved work order, REJECTED: client rejected, VIEWED: client viewed work order, DOWNLOADED: client downloaded PDF';

-- ========================================
-- 7. CREATE HELPER FUNCTIONS
-- ========================================

-- Function to generate work order number
CREATE OR REPLACE FUNCTION kantoor.generate_work_order_number()
RETURNS TEXT AS $$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    wo_num TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get next sequence number for this year
    SELECT COALESCE(MAX(CAST(SUBSTRING(work_order_number FROM '\d+$') AS INTEGER)), 0) + 1
    INTO sequence_num
    FROM kantoor.work_orders
    WHERE work_order_number LIKE 'WO-' || year_part || '-%';

    -- Format: WO-2025-0001
    wo_num := 'WO-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');

    RETURN wo_num;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION kantoor.generate_work_order_number IS 'Generate next work order number in format WO-YYYY-0001';

-- Function to check if client portal user has access to a client
CREATE OR REPLACE FUNCTION kantoor.client_user_has_access(
    p_client_portal_user_id UUID,
    p_client_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM kantoor.client_access
        WHERE client_portal_user_id = p_client_portal_user_id
        AND client_id = p_client_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION kantoor.client_user_has_access IS 'Check if client portal user has access to a specific client';

-- Function to get client portal user ID from auth user ID
CREATE OR REPLACE FUNCTION kantoor.get_client_portal_user_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id
        FROM kantoor.client_portal_users
        WHERE auth_user_id = auth.uid()
        LIMIT 1
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION kantoor.get_client_portal_user_id IS 'Get client portal user ID from authenticated user';

-- ========================================
-- 8. CREATE TRIGGERS
-- ========================================

-- Updated_at triggers
CREATE OR REPLACE TRIGGER update_work_orders_updated_at
    BEFORE UPDATE ON kantoor.work_orders
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE TRIGGER update_client_portal_users_updated_at
    BEFORE UPDATE ON kantoor.client_portal_users
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE TRIGGER update_clients_updated_at
    BEFORE UPDATE ON public.clients
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger to auto-calculate BTW on work orders
CREATE OR REPLACE FUNCTION kantoor.calculate_work_order_btw()
RETURNS TRIGGER AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.total_costs, NEW.btw_percentage);
    NEW.total_including_btw := NEW.total_costs + NEW.btw_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER calculate_work_order_btw_trigger
    BEFORE INSERT OR UPDATE OF total_costs, btw_percentage ON kantoor.work_orders
    FOR EACH ROW
    EXECUTE FUNCTION kantoor.calculate_work_order_btw();

-- Trigger to set expiry date when work order is sent
CREATE OR REPLACE FUNCTION kantoor.set_work_order_expiry()
RETURNS TRIGGER AS $$
BEGIN
    -- When status changes to SENT, set expiry_date to 14 days from sent_at
    IF NEW.status = 'SENT' AND (OLD.status IS NULL OR OLD.status != 'SENT') THEN
        NEW.sent_at := NOW();
        IF NEW.expiry_date IS NULL THEN
            NEW.expiry_date := (NOW() + INTERVAL '14 days')::DATE;
        END IF;
    END IF;

    -- When approved, set approved_at
    IF NEW.status = 'APPROVED' AND (OLD.status IS NULL OR OLD.status != 'APPROVED') THEN
        NEW.approved_at := NOW();
    END IF;

    -- When rejected, set rejected_at
    IF NEW.status = 'REJECTED' AND (OLD.status IS NULL OR OLD.status != 'REJECTED') THEN
        NEW.rejected_at := NOW();
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_work_order_dates_trigger
    BEFORE INSERT OR UPDATE OF status ON kantoor.work_orders
    FOR EACH ROW
    EXECUTE FUNCTION kantoor.set_work_order_expiry();

-- ========================================
-- 9. ENABLE RLS ON NEW TABLES
-- ========================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_approvals ENABLE ROW LEVEL SECURITY;

-- ========================================
-- 10. CREATE RLS POLICIES
-- ========================================

-- ========================================
-- CLIENTS TABLE POLICIES (public schema)
-- ========================================

-- Office and Admin can view all clients
CREATE POLICY "Office and admin can view all clients"
    ON public.clients FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Office and Admin can insert clients
CREATE POLICY "Office and admin can insert clients"
    ON public.clients FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Office and Admin can update clients
CREATE POLICY "Office and admin can update clients"
    ON public.clients FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Only Admin can delete clients
CREATE POLICY "Only admin can delete clients"
    ON public.clients FOR DELETE
    USING (public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- WORK_ORDERS TABLE POLICIES
-- ========================================

-- Office and Admin can view all work orders
CREATE POLICY "Office and admin can view all work orders"
    ON kantoor.work_orders FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can view work orders for their clients
CREATE POLICY "Client users can view their work orders"
    ON kantoor.work_orders FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
            WHERE cpu.auth_user_id = auth.uid()
            AND ca.client_id = work_orders.client_id
        )
    );

-- Office and Admin can insert work orders
CREATE POLICY "Office and admin can insert work orders"
    ON kantoor.work_orders FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Office and Admin can update work orders
CREATE POLICY "Office and admin can update work orders"
    ON kantoor.work_orders FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can update work order status (approve/reject only)
CREATE POLICY "Client users can approve or reject work orders"
    ON kantoor.work_orders FOR UPDATE
    USING (
        status = 'SENT'  -- Can only update if status is SENT
        AND EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
            WHERE cpu.auth_user_id = auth.uid()
            AND ca.client_id = work_orders.client_id
            AND ca.can_approve = true
        )
    )
    WITH CHECK (
        status IN ('APPROVED', 'REJECTED')  -- Can only set to APPROVED or REJECTED
    );

-- Only Admin can delete work orders
CREATE POLICY "Only admin can delete work orders"
    ON kantoor.work_orders FOR DELETE
    USING (public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- CLIENT_PORTAL_USERS TABLE POLICIES
-- ========================================

-- Office and Admin can view all client portal users
CREATE POLICY "Office and admin can view client portal users"
    ON kantoor.client_portal_users FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can view their own profile
CREATE POLICY "Client users can view own profile"
    ON kantoor.client_portal_users FOR SELECT
    USING (auth_user_id = auth.uid());

-- Office and Admin can insert client portal users
CREATE POLICY "Office and admin can insert client portal users"
    ON kantoor.client_portal_users FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Office and Admin can update client portal users
CREATE POLICY "Office and admin can update client portal users"
    ON kantoor.client_portal_users FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can update their own profile (limited fields)
CREATE POLICY "Client users can update own profile"
    ON kantoor.client_portal_users FOR UPDATE
    USING (auth_user_id = auth.uid())
    WITH CHECK (auth_user_id = auth.uid());

-- Only Admin can delete client portal users
CREATE POLICY "Only admin can delete client portal users"
    ON kantoor.client_portal_users FOR DELETE
    USING (public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- CLIENT_ACCESS TABLE POLICIES
-- ========================================

-- Office and Admin can view all client access grants
CREATE POLICY "Office and admin can view client access"
    ON kantoor.client_access FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can view their own access grants
CREATE POLICY "Client users can view own access"
    ON kantoor.client_access FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            WHERE cpu.id = client_access.client_portal_user_id
            AND cpu.auth_user_id = auth.uid()
        )
    );

-- Office and Admin can manage client access
CREATE POLICY "Office and admin can insert client access"
    ON kantoor.client_access FOR INSERT
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Office and admin can update client access"
    ON kantoor.client_access FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

CREATE POLICY "Office and admin can delete client access"
    ON kantoor.client_access FOR DELETE
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- ========================================
-- CLIENT_APPROVALS TABLE POLICIES (AUDIT LOG)
-- ========================================

-- Office and Admin can view all approval actions
CREATE POLICY "Office and admin can view approval audit log"
    ON kantoor.client_approvals FOR SELECT
    USING (
        public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN')
    );

-- Client portal users can view their own actions
CREATE POLICY "Client users can view own approval actions"
    ON kantoor.client_approvals FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            WHERE cpu.id = client_approvals.client_portal_user_id
            AND cpu.auth_user_id = auth.uid()
        )
    );

-- Client portal users can insert their own approval actions
CREATE POLICY "Client users can insert own approval actions"
    ON kantoor.client_approvals FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM kantoor.client_portal_users cpu
            WHERE cpu.id = client_approvals.client_portal_user_id
            AND cpu.auth_user_id = auth.uid()
        )
    );

-- No one can update or delete approval audit log (immutable)
-- (No UPDATE or DELETE policies = no one can modify audit trail)

-- ========================================
-- 11. VERIFICATION
-- ========================================

DO $$
DECLARE
    clients_count INTEGER;
    work_orders_count INTEGER;
    client_users_count INTEGER;
    client_access_count INTEGER;
    approvals_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO clients_count FROM public.clients;
    SELECT COUNT(*) INTO work_orders_count FROM kantoor.work_orders;
    SELECT COUNT(*) INTO client_users_count FROM kantoor.client_portal_users;
    SELECT COUNT(*) INTO client_access_count FROM kantoor.client_access;
    SELECT COUNT(*) INTO approvals_count FROM kantoor.client_approvals;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDER SYSTEM MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Tables created:';
    RAISE NOTICE '  - public.clients (% records)', clients_count;
    RAISE NOTICE '  - kantoor.work_orders (% records)', work_orders_count;
    RAISE NOTICE '  - kantoor.client_portal_users (% records)', client_users_count;
    RAISE NOTICE '  - kantoor.client_access (% records)', client_access_count;
    RAISE NOTICE '  - kantoor.client_approvals (% records)', approvals_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Functions created:';
    RAISE NOTICE '  - generate_work_order_number()';
    RAISE NOTICE '  - client_user_has_access()';
    RAISE NOTICE '  - get_client_portal_user_id()';
    RAISE NOTICE '';
    RAISE NOTICE 'RLS Policies: ✓ Enabled and configured';
    RAISE NOTICE 'Triggers: ✓ Auto-calculation and status management';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Implement client portal authentication
-- 2. Build client portal UI
-- 3. Add work order generation from weekly statements
-- 4. Implement email notifications
-- 5. Add PDF generation for work orders
-- ========================================
