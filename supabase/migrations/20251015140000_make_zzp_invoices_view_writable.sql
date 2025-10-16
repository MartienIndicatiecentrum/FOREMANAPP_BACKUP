-- ========================================
-- MIGRATION: Make v_zzp_invoices view writable
-- Created: 2025-10-15
-- Purpose: Add INSTEAD OF triggers to allow INSERT/UPDATE/DELETE through the view
-- ========================================

-- Create function to handle INSERT on v_zzp_invoices view
CREATE OR REPLACE FUNCTION public.v_zzp_invoices_insert()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO kantoor.zzp_invoices (
        staff_id,
        invoice_number,
        invoice_date,
        due_date,
        period_start,
        period_end,
        subtotal,
        btw_percentage,
        btw_amount,
        total,
        status,
        payment_date,
        payment_method,
        payment_reference,
        line_items,
        notes,
        internal_notes,
        attachments,
        staff_snapshot,
        created_by,
        approved_by,
        approved_at,
        sent_at
    ) VALUES (
        NEW.staff_id,
        NEW.invoice_number,
        NEW.invoice_date,
        NEW.due_date,
        NEW.period_start,
        NEW.period_end,
        NEW.subtotal,
        NEW.btw_percentage,
        NEW.btw_amount,
        NEW.total,
        NEW.status,
        NEW.payment_date,
        NEW.payment_method,
        NEW.payment_reference,
        NEW.line_items,
        NEW.notes,
        NEW.internal_notes,
        NEW.attachments,
        NEW.staff_snapshot,
        NEW.created_by,
        NEW.approved_by,
        NEW.approved_at,
        NEW.sent_at
    )
    RETURNING * INTO NEW;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to handle UPDATE on v_zzp_invoices view
CREATE OR REPLACE FUNCTION public.v_zzp_invoices_update()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE kantoor.zzp_invoices
    SET
        staff_id = NEW.staff_id,
        invoice_number = NEW.invoice_number,
        invoice_date = NEW.invoice_date,
        due_date = NEW.due_date,
        period_start = NEW.period_start,
        period_end = NEW.period_end,
        subtotal = NEW.subtotal,
        btw_percentage = NEW.btw_percentage,
        btw_amount = NEW.btw_amount,
        total = NEW.total,
        status = NEW.status,
        payment_date = NEW.payment_date,
        payment_method = NEW.payment_method,
        payment_reference = NEW.payment_reference,
        line_items = NEW.line_items,
        notes = NEW.notes,
        internal_notes = NEW.internal_notes,
        attachments = NEW.attachments,
        staff_snapshot = NEW.staff_snapshot,
        approved_by = NEW.approved_by,
        approved_at = NEW.approved_at,
        sent_at = NEW.sent_at,
        updated_at = NOW()
    WHERE id = OLD.id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to handle DELETE on v_zzp_invoices view
CREATE OR REPLACE FUNCTION public.v_zzp_invoices_delete()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM kantoor.zzp_invoices
    WHERE id = OLD.id;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS v_zzp_invoices_insert_trigger ON public.v_zzp_invoices;
DROP TRIGGER IF EXISTS v_zzp_invoices_update_trigger ON public.v_zzp_invoices;
DROP TRIGGER IF EXISTS v_zzp_invoices_delete_trigger ON public.v_zzp_invoices;

-- Create INSTEAD OF triggers
CREATE TRIGGER v_zzp_invoices_insert_trigger
    INSTEAD OF INSERT ON public.v_zzp_invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.v_zzp_invoices_insert();

CREATE TRIGGER v_zzp_invoices_update_trigger
    INSTEAD OF UPDATE ON public.v_zzp_invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.v_zzp_invoices_update();

CREATE TRIGGER v_zzp_invoices_delete_trigger
    INSTEAD OF DELETE ON public.v_zzp_invoices
    FOR EACH ROW
    EXECUTE FUNCTION public.v_zzp_invoices_delete();

-- Grant necessary permissions
GRANT INSERT, UPDATE, DELETE ON public.v_zzp_invoices TO authenticated;

-- Add comment
COMMENT ON TRIGGER v_zzp_invoices_insert_trigger ON public.v_zzp_invoices IS 'Allows INSERT through view by redirecting to kantoor.zzp_invoices table';
COMMENT ON TRIGGER v_zzp_invoices_update_trigger ON public.v_zzp_invoices IS 'Allows UPDATE through view by redirecting to kantoor.zzp_invoices table';
COMMENT ON TRIGGER v_zzp_invoices_delete_trigger ON public.v_zzp_invoices IS 'Allows DELETE through view by redirecting to kantoor.zzp_invoices table';

-- Verification
DO $$
BEGIN
    RAISE NOTICE 'v_zzp_invoices view is now writable through INSTEAD OF triggers';
    RAISE NOTICE 'INSERT, UPDATE, and DELETE operations will work through the view';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
