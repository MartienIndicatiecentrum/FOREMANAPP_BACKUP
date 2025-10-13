-- ========================================
-- MIGRATION: Move Kantoor Tables + Create Missing Tables
-- Created: 2025-10-13
-- Purpose: Move office tables and create weekly_statements, zzp_invoices
-- Status: STEP 3/7 - Kantoor Tables Migration
-- ========================================

-- ========================================
-- TABLES TO MOVE:
-- - rate_cards
-- - saved_emails
--
-- NEW TABLES TO CREATE:
-- - weekly_statements
-- - zzp_invoices
-- ========================================

-- ========================================
-- 1. CREATE RATE_CARDS TABLE IN KANTOOR SCHEMA
-- ========================================

-- Skip creation if table already exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards') THEN
        RAISE NOTICE 'Creating kantoor.rate_cards table...';
    ELSE
        RAISE NOTICE 'kantoor.rate_cards already exists, skipping creation';
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS kantoor.rate_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    scope TEXT CHECK (scope IN ('GLOBAL', 'CLIENT', 'PROJECT')) DEFAULT 'GLOBAL',
    scope_id UUID,
    function_id UUID REFERENCES public.functions(id) ON DELETE CASCADE,
    machine_id UUID REFERENCES public.machines(id) ON DELETE CASCADE,
    rate_hour NUMERIC(10, 2),
    rate_day NUMERIC(10, 2),
    currency TEXT DEFAULT 'EUR',
    valid_from DATE,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kantoor_rate_cards_scope ON kantoor.rate_cards(scope, scope_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_rate_cards_function ON kantoor.rate_cards(function_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_rate_cards_machine ON kantoor.rate_cards(machine_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_rate_cards_dates ON kantoor.rate_cards(valid_from, valid_until);

-- Comments
COMMENT ON TABLE kantoor.rate_cards IS 'Tariefkaarten - Hourly and daily rates for functions and machines';
COMMENT ON COLUMN kantoor.rate_cards.scope IS 'GLOBAL: applies to all, CLIENT: specific client, PROJECT: specific project';

-- ========================================
-- 2. CREATE SAVED_EMAILS TABLE IN KANTOOR SCHEMA
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.saved_emails (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    label TEXT,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    CONSTRAINT saved_emails_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kantoor_saved_emails_user ON kantoor.saved_emails(user_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_saved_emails_email ON kantoor.saved_emails(email);

-- Comments
COMMENT ON TABLE kantoor.saved_emails IS 'Saved email addresses for quick selection';

-- ========================================
-- 3. CREATE NEW TABLE: WEEKLY_STATEMENTS
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.weekly_statements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE RESTRICT,
    week_number INTEGER NOT NULL CHECK (week_number >= 1 AND week_number <= 53),
    year INTEGER NOT NULL CHECK (year >= 2000 AND year <= 2100),
    week_start DATE NOT NULL,
    week_end DATE NOT NULL,

    -- Status
    status TEXT CHECK (status IN ('DRAFT', 'APPROVED', 'SENT', 'PAID')) DEFAULT 'DRAFT',

    -- Totals (calculated from timesheets)
    total_hours NUMERIC(10, 2) DEFAULT 0,
    total_staff_costs NUMERIC(12, 2) DEFAULT 0,
    total_machine_costs NUMERIC(12, 2) DEFAULT 0,
    total_overtime_costs NUMERIC(12, 2) DEFAULT 0,
    total_costs NUMERIC(12, 2) DEFAULT 0,

    -- BTW
    btw_percentage NUMERIC(5, 2) DEFAULT 21.00,
    btw_amount NUMERIC(12, 2),
    total_including_btw NUMERIC(12, 2),

    -- Payment
    payment_date DATE,
    payment_reference TEXT,

    -- Metadata
    notes TEXT,
    internal_notes TEXT,
    attachments JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),
    approved_by UUID REFERENCES public.profiles(id),
    approved_at TIMESTAMP WITH TIME ZONE,

    CONSTRAINT unique_project_week UNIQUE (project_id, year, week_number),
    CONSTRAINT valid_week_dates CHECK (week_end > week_start)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kantoor_statements_project ON kantoor.weekly_statements(project_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_statements_week ON kantoor.weekly_statements(year, week_number);
CREATE INDEX IF NOT EXISTS idx_kantoor_statements_dates ON kantoor.weekly_statements(week_start, week_end);
CREATE INDEX IF NOT EXISTS idx_kantoor_statements_status ON kantoor.weekly_statements(status);

-- Comments
COMMENT ON TABLE kantoor.weekly_statements IS 'Wekelijkse afrekenstaten per project';
COMMENT ON COLUMN kantoor.weekly_statements.status IS 'DRAFT: being prepared, APPROVED: ready to send, SENT: sent to client, PAID: payment received';
COMMENT ON COLUMN kantoor.weekly_statements.total_costs IS 'Total excluding BTW';
COMMENT ON COLUMN kantoor.weekly_statements.total_including_btw IS 'Total including BTW';

-- ========================================
-- 4. CREATE NEW TABLE: ZZP_INVOICES
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.zzp_invoices (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE RESTRICT,

    -- Invoice details
    invoice_number TEXT UNIQUE NOT NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,

    -- Amounts
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    btw_percentage NUMERIC(5, 2) DEFAULT 21.00 CHECK (btw_percentage >= 0 AND btw_percentage <= 100),
    btw_amount NUMERIC(12, 2) CHECK (btw_amount >= 0),
    total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),

    -- Status
    status TEXT CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'PAID', 'CANCELLED', 'DISPUTED')) DEFAULT 'DRAFT',

    -- Payment details
    payment_date DATE,
    payment_method TEXT CHECK (payment_method IN ('BANK_TRANSFER', 'CASH', 'CHECK', 'OTHER')),
    payment_reference TEXT,

    -- Line items (stored as JSON for flexibility)
    line_items JSONB DEFAULT '[]'::jsonb,

    -- Metadata
    notes TEXT,
    internal_notes TEXT,
    attachments JSONB,  -- Store file URLs/paths

    -- Staff details snapshot (in case staff changes)
    staff_snapshot JSONB,  -- Store relevant staff data at time of invoice

    -- Audit trail
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),
    approved_by UUID REFERENCES public.profiles(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,

    CONSTRAINT valid_period CHECK (period_end >= period_start),
    CONSTRAINT valid_due_date CHECK (due_date IS NULL OR due_date >= invoice_date),
    CONSTRAINT valid_payment_date CHECK (payment_date IS NULL OR payment_date >= invoice_date)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_staff ON kantoor.zzp_invoices(staff_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_number ON kantoor.zzp_invoices(invoice_number);
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_date ON kantoor.zzp_invoices(invoice_date);
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_period ON kantoor.zzp_invoices(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_status ON kantoor.zzp_invoices(status);
CREATE INDEX IF NOT EXISTS idx_kantoor_zzp_invoices_payment_date ON kantoor.zzp_invoices(payment_date);

-- Comments
COMMENT ON TABLE kantoor.zzp_invoices IS 'ZZP facturen - Invoices for self-employed workers';
COMMENT ON COLUMN kantoor.zzp_invoices.status IS 'DRAFT: being prepared, SENT: sent to worker, APPROVED: approved for payment, PAID: payment completed, CANCELLED: cancelled, DISPUTED: under dispute';
COMMENT ON COLUMN kantoor.zzp_invoices.line_items IS 'Array of invoice line items with description, quantity, rate, amount';
COMMENT ON COLUMN kantoor.zzp_invoices.staff_snapshot IS 'Snapshot of staff data (name, company, KVK, BTW, IBAN) at time of invoice creation';

-- ========================================
-- 5. CREATE LINE ITEMS TABLE FOR WEEKLY STATEMENTS
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.weekly_statement_lines (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    statement_id UUID NOT NULL REFERENCES kantoor.weekly_statements(id) ON DELETE CASCADE,
    timesheet_id UUID NOT NULL REFERENCES voorman.timesheets(id) ON DELETE RESTRICT,

    -- Line details
    description TEXT NOT NULL,
    date DATE NOT NULL,
    staff_name TEXT,
    function_name TEXT,

    -- Hours
    hours NUMERIC(10, 2) DEFAULT 0,
    overtime_hours NUMERIC(10, 2) DEFAULT 0,

    -- Costs
    hourly_rate NUMERIC(10, 2),
    staff_cost NUMERIC(12, 2) DEFAULT 0,
    machine_cost NUMERIC(12, 2) DEFAULT 0,
    overtime_cost NUMERIC(12, 2) DEFAULT 0,
    line_total NUMERIC(12, 2) DEFAULT 0,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_kantoor_statement_lines_statement ON kantoor.weekly_statement_lines(statement_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_statement_lines_timesheet ON kantoor.weekly_statement_lines(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_kantoor_statement_lines_date ON kantoor.weekly_statement_lines(date);

-- Comments
COMMENT ON TABLE kantoor.weekly_statement_lines IS 'Detail lines for weekly statements (breakdown per timesheet)';

-- ========================================
-- 6. COPY DATA FROM PUBLIC TO KANTOOR SCHEMA
-- ========================================

-- Copy rate_cards (idempotent - skip if exists)
-- Explicit column mapping to handle schema differences
INSERT INTO kantoor.rate_cards (
    id, scope, scope_id, function_id, machine_id,
    rate_hour, rate_day, currency,
    valid_from, valid_until,
    created_at, updated_at
)
SELECT
    id, scope, scope_id, function_id, machine_id,
    rate_hour, rate_day, COALESCE(currency, 'EUR'),
    valid_from, valid_until,
    created_at, updated_at
FROM public.rate_cards
ON CONFLICT (id) DO NOTHING;

-- Copy saved_emails (idempotent)
-- Explicit column mapping to handle schema differences
INSERT INTO kantoor.saved_emails (
    id, user_id, email, label, usage_count,
    created_at, updated_at
)
SELECT
    id,
    CASE
        WHEN pg_typeof(user_id) = 'uuid'::regtype THEN user_id
        ELSE NULL
    END,
    email,
    label,
    COALESCE(usage_count, 0),
    created_at,
    updated_at
FROM public.saved_emails
ON CONFLICT (id) DO NOTHING;

-- Weekly_statements and zzp_invoices are new tables (no data to copy)

-- ========================================
-- 7. CREATE UPDATED_AT TRIGGERS
-- ========================================

-- Rate cards trigger
CREATE OR REPLACE TRIGGER update_kantoor_rate_cards_updated_at
    BEFORE UPDATE ON kantoor.rate_cards
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Saved emails trigger
CREATE OR REPLACE TRIGGER update_kantoor_saved_emails_updated_at
    BEFORE UPDATE ON kantoor.saved_emails
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Weekly statements trigger
CREATE OR REPLACE TRIGGER update_kantoor_statements_updated_at
    BEFORE UPDATE ON kantoor.weekly_statements
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ZZP invoices trigger
CREATE OR REPLACE TRIGGER update_kantoor_zzp_invoices_updated_at
    BEFORE UPDATE ON kantoor.zzp_invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ========================================
-- 8. CREATE HELPER FUNCTIONS FOR CALCULATIONS
-- ========================================

-- Function to calculate BTW amount
CREATE OR REPLACE FUNCTION kantoor.calculate_btw(subtotal NUMERIC, percentage NUMERIC)
RETURNS NUMERIC AS $$
BEGIN
    RETURN ROUND(subtotal * (percentage / 100), 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

COMMENT ON FUNCTION kantoor.calculate_btw IS 'Calculate BTW (VAT) amount from subtotal and percentage';

-- Function to generate invoice number
CREATE OR REPLACE FUNCTION kantoor.generate_invoice_number()
RETURNS TEXT AS $$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    invoice_num TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get next sequence number for this year
    SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM '\d+$') AS INTEGER)), 0) + 1
    INTO sequence_num
    FROM kantoor.zzp_invoices
    WHERE invoice_number LIKE 'ZZP-' || year_part || '-%';

    -- Format: ZZP-2025-0001
    invoice_num := 'ZZP-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');

    RETURN invoice_num;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION kantoor.generate_invoice_number IS 'Generate next invoice number in format ZZP-YYYY-0001';

-- ========================================
-- 9. CREATE TRIGGERS FOR AUTO-CALCULATIONS
-- ========================================

-- Trigger to auto-calculate BTW on weekly statements
CREATE OR REPLACE FUNCTION kantoor.calculate_statement_btw()
RETURNS TRIGGER AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.total_costs, NEW.btw_percentage);
    NEW.total_including_btw := NEW.total_costs + NEW.btw_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER calculate_statement_btw_trigger
    BEFORE INSERT OR UPDATE OF total_costs, btw_percentage ON kantoor.weekly_statements
    FOR EACH ROW
    EXECUTE FUNCTION kantoor.calculate_statement_btw();

-- Trigger to auto-calculate BTW on ZZP invoices
CREATE OR REPLACE FUNCTION kantoor.calculate_invoice_btw()
RETURNS TRIGGER AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.subtotal, NEW.btw_percentage);
    NEW.total := NEW.subtotal + NEW.btw_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER calculate_invoice_btw_trigger
    BEFORE INSERT OR UPDATE OF subtotal, btw_percentage ON kantoor.zzp_invoices
    FOR EACH ROW
    EXECUTE FUNCTION kantoor.calculate_invoice_btw();

-- ========================================
-- 10. VERIFICATION
-- ========================================

DO $$
DECLARE
    rate_cards_count_old INTEGER;
    rate_cards_count_new INTEGER;
    saved_emails_count_old INTEGER;
    saved_emails_count_new INTEGER;
BEGIN
    -- Count records
    SELECT COUNT(*) INTO rate_cards_count_old FROM public.rate_cards;
    SELECT COUNT(*) INTO rate_cards_count_new FROM kantoor.rate_cards;

    SELECT COUNT(*) INTO saved_emails_count_old FROM public.saved_emails;
    SELECT COUNT(*) INTO saved_emails_count_new FROM kantoor.saved_emails;

    -- Report migration results
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'KANTOOR TABLES MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'rate_cards: % → % records', rate_cards_count_old, rate_cards_count_new;
    RAISE NOTICE 'saved_emails: % → % records', saved_emails_count_old, saved_emails_count_new;
    RAISE NOTICE 'weekly_statements: new table created ✓';
    RAISE NOTICE 'zzp_invoices: new table created ✓';
    RAISE NOTICE 'weekly_statement_lines: new table created ✓';

    IF rate_cards_count_old != rate_cards_count_new THEN
        RAISE WARNING 'Rate cards: % orphaned records skipped', rate_cards_count_old - rate_cards_count_new;
    END IF;

    IF saved_emails_count_old != saved_emails_count_new THEN
        RAISE WARNING 'Saved emails: % orphaned records skipped', saved_emails_count_old - saved_emails_count_new;
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE: Step 3/7
-- ========================================
-- ⚠️ WARNING: Old public tables still exist!
-- They will be dropped in final cleanup step
-- Next step: 20251013000003_create_rls_policies.sql
-- ========================================
