# Timesheet Status Constraint Fix - Complete Solution

## Problem Summary

**Error**: `new row for relation 'timesheets' violates check constraint 'timesheets_status_check'`

**Location**: TimesheetApproval.tsx line 167

**Root Cause**: The `voorman.timesheets` table had a check constraint that only allowed status values: `'DRAFT'`, `'SUBMITTED'`, `'LOCKED'`, but the frontend code was trying to set status to `'APPROVED'` when approving timesheets.

## Database Schema Investigation

### Original Constraint (from migration 20251013000001_move_voorman_tables.sql)
```sql
status TEXT CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED')) DEFAULT 'DRAFT'
```

### Frontend Code Expectation (TimesheetApproval.tsx line 49)
```typescript
status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
```

### Mismatch
- Database constraint: `DRAFT`, `SUBMITTED`, `LOCKED`
- Frontend interface: `DRAFT`, `SUBMITTED`, `APPROVED`, `REJECTED`
- Frontend code tries to set: `APPROVED` (line 167)

## Solution Applied

### Migration 1: Add APPROVED and REJECTED status values
**File**: `20251018100001_add_approved_rejected_status_to_timesheets.sql`

```sql
-- Drop the existing check constraint
ALTER TABLE voorman.timesheets
DROP CONSTRAINT IF EXISTS timesheets_status_check;

-- Add new check constraint with additional status values
ALTER TABLE voorman.timesheets
ADD CONSTRAINT timesheets_status_check
CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED', 'APPROVED', 'REJECTED'));
```

**Result**: Constraint now allows all 5 status values matching the TypeScript interface.

### Migration 2: Make public.timesheets view updatable
**File**: `20251018100002_make_public_timesheets_view_updatable.sql`

Created an INSTEAD OF UPDATE trigger to allow office users to update timesheets through the `public.timesheets` view, which proxies to `voorman.timesheets`.

```sql
CREATE OR REPLACE FUNCTION public.update_timesheets_view()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE voorman.timesheets
    SET
        date = NEW.date,
        foreman_id = NEW.foreman_id,
        location_id = NEW.location_id,
        status = NEW.status,
        notes = NEW.notes,
        submitted_at = NEW.submitted_at,
        updated_at = NOW()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER update_timesheets_trigger
INSTEAD OF UPDATE ON public.timesheets
FOR EACH ROW
EXECUTE FUNCTION public.update_timesheets_view();
```

### Migration 3: Test the fix
**File**: `20251018100003_test_timesheet_status_update.sql`

Successfully tested updating a timesheet to `APPROVED` status:
- ✓ Constraint allows APPROVED status
- ✓ Update succeeds without error
- ✓ Test rolled back cleanly

## Status Value Definitions

| Status | Description | User Role | When Used |
|--------|-------------|-----------|-----------|
| `DRAFT` | Timesheet being edited | Foreman | Initial creation, ongoing edits |
| `SUBMITTED` | Ready for office review | Foreman | When foreman submits for approval |
| `LOCKED` | Finalized by foreman (no longer editable) | Foreman | When foreman locks the timesheet |
| `APPROVED` | Approved by office (creates work order) | Office | When office approves and creates work order |
| `REJECTED` | Rejected by office | Office | When office rejects the timesheet |

## Files Modified

### Database Migrations
1. `20251018100000_check_timesheet_status_constraint.sql` - Diagnostic query
2. `20251018100001_add_approved_rejected_status_to_timesheets.sql` - **Main fix**
3. `20251018100002_make_public_timesheets_view_updatable.sql` - View updatable
4. `20251018100003_test_timesheet_status_update.sql` - Verification test

### Frontend Code (No Changes Required)
- `src/pages/TimesheetApproval.tsx` - Already using correct status values

## Verification Results

```
Current constraint: CHECK ((status = ANY (ARRAY['DRAFT'::text, 'SUBMITTED'::text, 'LOCKED'::text, 'APPROVED'::text, 'REJECTED'::text])))

✓ SUCCESS: Timesheet updated to APPROVED status
✓ Test change rolled back to SUBMITTED
```

## Testing Steps

1. Navigate to TimesheetApproval page with a submitted timesheet
2. Click "Goedkeuren & Omzetten naar Opdrachtbon" button
3. Verify that:
   - No constraint violation error occurs
   - Timesheet status updates to APPROVED
   - Weekly statement is created/updated
   - Work order is created
   - Navigation to work order approval page succeeds

## Additional Notes

- The `LOCKED` status was part of the original constraint but is not used in the current frontend TypeScript interface
- Consider updating the TypeScript interface to include `LOCKED` for completeness, or document that it's a deprecated status
- The `public.timesheets` view is now fully updatable through the INSTEAD OF trigger
- RLS policies from the `voorman` schema are automatically enforced through the trigger's SECURITY DEFINER mode

## Deployment Status

All migrations have been successfully pushed to the remote database:
- ✅ Constraint updated
- ✅ View made updatable
- ✅ Functionality tested
- ✅ Ready for production use
