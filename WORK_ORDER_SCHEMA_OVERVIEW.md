# Work Order & Client Approval System - Database Schema

## Overview

This document describes the database schema for the client approval workflow feature, which adds an intermediate approval step between weekly statements (afrekenstaten) and final invoices (facturen).

## New Workflow

```
Dagstaat (DRAFT → SUBMITTED → LOCKED)
    ↓
Afrekenstaat (DRAFT → APPROVED)
    ↓
Opdrachtbon/Work Order (DRAFT → SENT)
    ↓
Client Portal Approval → Opdrachtbon (APPROVED/REJECTED)
    ↓
Factuur (only after APPROVED)
```

## Database Tables

### 1. `public.clients`

Client/company management table.

**Purpose**: Store client company information for work order routing and invoicing.

**Key Fields**:
- `id` (UUID): Primary key
- `name` (TEXT): Client name
- `company_name` (TEXT): Official company name
- `kvk_number` (TEXT): Dutch Chamber of Commerce registration
- `btw_number` (TEXT): VAT number for invoicing
- Contact info: email, phone, website
- Address: street, house_number, postal_code, city, country
- `payment_terms_days` (INT): Default 30 days
- `active` (BOOLEAN): Active status

**RLS**: Office and Admin only (clients should NOT be accessible by client portal users directly)

---

### 2. `kantoor.work_orders`

Work orders (opdrachtbonnen) sent to clients for approval.

**Purpose**: Bridge between approved weekly statements and final invoices. Clients approve these before invoices are generated.

**Key Fields**:
- `id` (UUID): Primary key
- `weekly_statement_id` (UUID): Links to approved afrekenstaat
- `work_order_number` (TEXT UNIQUE): Auto-generated (WO-2025-0001)
- `project_id` (UUID): Associated project
- `client_id` (UUID): Client that needs to approve
- `status` (TEXT):
  - `DRAFT` - Being prepared by office
  - `SENT` - Sent to client, awaiting approval
  - `APPROVED` - Client approved
  - `REJECTED` - Client rejected
  - `EXPIRED` - Approval deadline passed
- Cost fields (copied from weekly statement):
  - `total_hours`, `total_staff_costs`, `total_machine_costs`
  - `total_overtime_costs`, `total_costs`
  - `btw_percentage`, `btw_amount`, `total_including_btw`
- Date fields:
  - `work_order_date`: Creation date
  - `sent_at`: When sent to client
  - `approved_at`: When client approved
  - `rejected_at`: When client rejected
  - `expiry_date`: Deadline for approval (default 14 days from sent_at)
- Approval details:
  - `approved_by_client_user_id`: Which client user approved/rejected
  - `rejection_reason`, `rejection_notes`: If rejected
  - `signature_url`: Link to digital signature image
  - `signature_metadata` (JSONB): IP, user agent, timestamp

**Constraints**:
- One work order per weekly statement (UNIQUE)
- Cannot create invoice without APPROVED work order

**RLS**:
- Office/Admin: Full access
- Client portal users: Can view work orders for their clients only
- Client portal users: Can update status SENT → APPROVED/REJECTED only

---

### 3. `kantoor.client_portal_users`

Client portal user accounts for work order approval.

**Purpose**: Separate authentication system for clients (isolated from internal staff).

**Key Fields**:
- `id` (UUID): Primary key
- `auth_user_id` (UUID): Links to Supabase `auth.users`
- `email` (TEXT UNIQUE): Login email
- `full_name`, `phone`, `job_title`: User details
- `active` (BOOLEAN): Account status
- `email_verified` (BOOLEAN): Email verification status
- `last_login_at` (TIMESTAMP): Last login tracking
- Password reset fields:
  - `password_reset_token`
  - `password_reset_expires_at`

**RLS**:
- Office/Admin: Full access
- Client portal users: Can view/update own profile only

---

### 4. `kantoor.client_access`

Junction table linking client portal users to clients.

**Purpose**: Multi-client access - one user can approve work orders for multiple clients.

**Key Fields**:
- `id` (UUID): Primary key
- `client_portal_user_id` (UUID): Client portal user
- `client_id` (UUID): Client they can access
- Permission flags:
  - `can_approve` (BOOLEAN): Can approve work orders
  - `can_reject` (BOOLEAN): Can reject work orders
  - `can_view_history` (BOOLEAN): Can view historical work orders
- `granted_at`, `granted_by`: Audit trail

**Constraints**: UNIQUE (client_portal_user_id, client_id)

**RLS**:
- Office/Admin: Full access
- Client portal users: Can view own access grants

---

### 5. `kantoor.client_approvals`

Immutable audit trail of all client approval actions.

**Purpose**: Complete audit log for compliance and dispute resolution.

**Key Fields**:
- `id` (UUID): Primary key
- `work_order_id` (UUID): Work order being acted upon
- `client_portal_user_id` (UUID): User who performed action
- `action` (TEXT):
  - `APPROVED` - Client approved work order
  - `REJECTED` - Client rejected work order
  - `VIEWED` - Client viewed work order
  - `DOWNLOADED` - Client downloaded PDF
- `notes` (TEXT): Optional notes from client
- `signature_url` (TEXT): Link to signature image
- Audit fields:
  - `ip_address` (INET): Client IP address
  - `user_agent` (TEXT): Browser info
  - `browser_info` (JSONB): Parsed browser data
  - `device_info` (JSONB): Device details
- `created_at` (TIMESTAMP): When action occurred

**RLS**:
- Office/Admin: Can view all
- Client portal users: Can view own actions only
- **NO UPDATE/DELETE POLICIES** - Audit log is immutable

---

## Helper Functions

### `kantoor.generate_work_order_number()`

Generates sequential work order numbers.

**Format**: `WO-YYYY-0001`, `WO-YYYY-0002`, etc.

**Usage**: Called automatically when creating work orders (or can be called manually).

---

### `kantoor.client_user_has_access(p_client_portal_user_id UUID, p_client_id UUID)`

Checks if a client portal user has access to a specific client.

**Returns**: BOOLEAN

**Usage**: Used in application logic and RLS policies.

---

### `kantoor.get_client_portal_user_id()`

Gets client portal user ID from currently authenticated user.

**Returns**: UUID (client_portal_user_id) or NULL

**Usage**: Called in RLS policies and application queries.

---

## Triggers

### Auto-BTW Calculation

**Trigger**: `calculate_work_order_btw_trigger`
**Function**: `kantoor.calculate_work_order_btw()`

Automatically calculates `btw_amount` and `total_including_btw` when `total_costs` or `btw_percentage` changes.

---

### Auto-Date Management

**Trigger**: `set_work_order_dates_trigger`
**Function**: `kantoor.set_work_order_expiry()`

- When status → `SENT`: Set `sent_at` and `expiry_date` (14 days)
- When status → `APPROVED`: Set `approved_at`
- When status → `REJECTED`: Set `rejected_at`

---

### Updated_at Triggers

All tables have `updated_at` triggers that automatically update the timestamp on row modifications.

---

## Security & RLS Policies

### Access Control Summary

| Table | Office/Admin | Client Portal Users | Foremen |
|-------|--------------|---------------------|---------|
| `public.clients` | Full access | ❌ No access | ❌ No access |
| `kantoor.work_orders` | Full access | View/Update own only | ❌ No access |
| `kantoor.client_portal_users` | Full access | View/Update own profile | ❌ No access |
| `kantoor.client_access` | Full access | View own only | ❌ No access |
| `kantoor.client_approvals` | View all | View own actions | ❌ No access |

### Client Portal User Restrictions

Client portal users:
- ✅ Can view work orders for clients they have access to
- ✅ Can approve/reject work orders with `SENT` status only
- ✅ Can add audit log entries for their actions
- ❌ Cannot view internal staff data
- ❌ Cannot view rate cards
- ❌ Cannot view other clients' work orders
- ❌ Cannot modify approved/rejected work orders
- ❌ Cannot delete audit trail entries

### Audit Trail Immutability

The `kantoor.client_approvals` table has:
- ✅ SELECT policies (view access)
- ✅ INSERT policies (log actions)
- ❌ NO UPDATE policies (cannot modify history)
- ❌ NO DELETE policies (cannot erase audit trail)

This ensures compliance with audit and legal requirements.

---

## Data Flow

### Creating a Work Order

1. Office staff generates weekly statement from locked timesheets
2. Office staff approves weekly statement (status → `APPROVED`)
3. Office staff creates work order:
   ```sql
   INSERT INTO kantoor.work_orders (
       weekly_statement_id,
       work_order_number, -- Auto-generated by trigger
       project_id,
       client_id,
       total_costs, -- Copied from weekly_statement
       btw_percentage,
       status
   ) VALUES (
       '...',
       kantoor.generate_work_order_number(),
       '...', '...', 1500.00, 21.00, 'DRAFT'
   );
   ```
4. Office previews and sends to client (status → `SENT`)
   - `sent_at` auto-set
   - `expiry_date` auto-set (14 days)
5. Email notification sent to client with portal link

---

### Client Approval Process

1. Client receives email with link to portal
2. Client logs in with `kantoor.client_portal_users` credentials
3. Client views work order (audit log entry created: `VIEWED`)
4. Client downloads PDF (audit log entry created: `DOWNLOADED`)
5. Client signs digitally using canvas signature
6. Client clicks "Goedkeuren" (Approve):
   ```sql
   -- Update work order status
   UPDATE kantoor.work_orders
   SET status = 'APPROVED',
       approved_by_client_user_id = '...',
       signature_url = '...',
       signature_metadata = '{"ip": "...", "user_agent": "..."}'
   WHERE id = '...' AND status = 'SENT';

   -- Create audit log entry
   INSERT INTO kantoor.client_approvals (
       work_order_id, client_portal_user_id, action,
       signature_url, ip_address, user_agent
   ) VALUES ('...', '...', 'APPROVED', '...', '...', '...');
   ```
7. Email notification sent to office staff
8. Office can now generate invoice

---

### Rejection Flow

If client rejects:
```sql
UPDATE kantoor.work_orders
SET status = 'REJECTED',
    rejected_at = NOW(),
    rejection_reason = 'Incorrect hours',
    rejection_notes = 'Saturday overtime not approved'
WHERE id = '...' AND status = 'SENT';

INSERT INTO kantoor.client_approvals (
    work_order_id, client_portal_user_id, action, notes
) VALUES ('...', '...', 'REJECTED', 'Incorrect hours...');
```

Office staff is notified and can:
- Review rejection reason
- Correct weekly statement
- Create new work order
- Contact client for clarification

---

## Migration File

**File**: `supabase/migrations/20251016150000_create_work_order_system.sql`

**To Apply**:
```bash
supabase db push
```

Or via Supabase CLI:
```bash
supabase migration up
```

**Verification**:
After running migration, check output for:
- ✅ Tables created (5 tables)
- ✅ Functions created (3 functions)
- ✅ RLS policies enabled
- ✅ Triggers configured

---

## Next Steps

1. **Task 2**: Implement client portal authentication system
2. **Task 3**: Build client portal UI components
3. **Task 4**: Add work order generation from approved weekly statements
4. **Task 5**: Implement email notification system
5. **Task 6**: Add PDF generation for work orders
6. **Task 7**: Update invoice generation to require approved work order
7. **Task 8**: Create client management interface for office staff
8. **Task 9**: Implement digital signature capture
9. **Task 10**: Update workflow documentation

---

## Testing Checklist

- [ ] Apply migration successfully
- [ ] Verify all tables created
- [ ] Test RLS policies (office vs client portal user access)
- [ ] Test work order number generation
- [ ] Test auto-BTW calculation
- [ ] Test expiry date auto-setting
- [ ] Test client access permissions
- [ ] Test audit log immutability
- [ ] Create sample client and client portal user
- [ ] Test work order approval flow end-to-end
