---
name: h-research-e2e-workflow-analysis
branch: main
status: in-progress
created: 2025-10-21
---

# E2E Workflow Analysis - Voormanapp Complete Flow Investigation

## Problem/Goal
Perform comprehensive end-to-end (E2E) analysis of the entire voormanapp workflow to:
- Understand the complete user journey and data flow
- Identify any issues, bottlenecks, or errors in the workflow
- Use Chrome DevTools MCP server for runtime/frontend analysis
- Use Supabase MCP server and CLI for database/backend analysis
- Apply systematic problem-solving methodology (identify 5 potential causes → select 3 best solutions → iteratively test and validate)
- Document all findings, analyses, and solutions in error_solutions.md (both root directory and Archon project)
- Link findings to Archon project ID: b93f40b0-fd1b-4589-907f-68ba9411cae9

## Success Criteria
- [ ] Complete mapping of all user workflows (Foreman → Office → Client Portal flows documented)
- [ ] All issues identified, analyzed with Chrome DevTools MCP, and root causes documented
- [ ] For each identified problem: 5 potential causes analyzed, 3 best solutions evaluated, solutions implemented and validated
- [ ] Supabase database flow analyzed (timesheets → weekly statements → work orders → invoices)
- [ ] All findings documented in `error_solutions.md` in both root directory and Archon project
- [ ] Chrome DevTools MCP analysis reports generated for each workflow segment
- [ ] Final validation that all critical workflows function correctly end-to-end
- [ ] Integration with Archon project (b93f40b0-fd1b-4589-907f-68ba9411cae9) confirmed

## Context Manifest

### How The Voormanapp E2E Workflow Currently Works

This is a complete construction project management and billing system with three distinct user portals that process work from field data entry through to client invoicing. The application follows a linear workflow: Foreman → Office → Client Portal.

#### **Application Architecture & Technology Stack**

The application is built as a **React single-page application** using:
- **Frontend**: React 18.3.1 with TypeScript, Vite as build tool
- **Routing**: React Router v6 with lazy-loaded pages for performance
- **UI Components**: Radix UI primitives with shadcn/ui components, Tailwind CSS for styling
- **State Management**: React Context API for authentication state, TanStack Query for server state
- **Backend/Database**: Supabase (PostgreSQL) with Row Level Security (RLS)
- **Authentication**: Supabase Auth with session management and multi-role support
- **PDF Generation**: @react-pdf/renderer for work orders and invoices

**Project Structure**:
- `src/pages/*.tsx` - Main portal pages (Foreman, Office, ClientPortal, Auth)
- `src/components/` - Organized by portal (foreman/, office/, client/)
- `src/hooks/` - Custom React hooks (useAuth, useClientPortalAuth)
- `src/integrations/supabase/` - Database client and type definitions
- `supabase/migrations/` - Database schema migrations

#### **Complete User Journey: From Timesheet to Invoice**

**Phase 1: Foreman Creates Timesheet (Field Data Entry)**

When a foreman arrives at a job site, they navigate to the Foreman portal (`/foreman`) and begin creating a daily timesheet:

1. **Timesheet Form Initialization** (TimesheetForm.tsx):
   - Auto-populates current date
   - Foreman selects a Location (linked to Project → Client)
   - Uses localStorage to persist draft data between sessions
   - Generates unique IDs for each entry using `generateUniqueId()`

2. **Adding Worker Entries**:
   - Select staff member from dropdown (or create new staff on-the-fly)
   - Assign job function (from `functions` table with codes like "STRATENMAKER")
   - Enter hours worked (regular + overtime breakdown)
   - Track ZZP (freelancer) workers separately with flag
   - Each entry includes: staff_id, function_id, hours_decimal, regular_hours, overtime_hours

3. **Adding Machine Usage**:
   - Select machine from `machines` table
   - Enter quantity (hours or days based on machine.unit)
   - Linked to timesheet, optionally to specific worker entry
   - Stores: machine_id, quantity, notes

4. **Status Transitions**:
   - **DRAFT**: Saved to database but not submitted, can be edited
   - **SUBMITTED**: Foreman clicks "Submit" → triggers `submitted_at` timestamp
   - Creates records in: `timesheets`, `timesheet_entries`, `machine_usage`, `overtime_hours`

5. **Data Persistence**:
   ```sql
   timesheets (id, date, week_number, year, location_id, project_id, foreman_id, status, notes)
   ├── timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, regular_hours, overtime_hours)
   ├── machine_usage (timesheet_id, timesheet_entry_id, machine_id, quantity)
   └── overtime_hours (timesheet_entry_id, day_of_week, hours, percentage)
   ```

**Phase 2: Office Approves Timesheets and Generates Weekly Statements**

Office staff log into `/office` portal and process submitted timesheets:

1. **Timesheet Review** (TimesheetOverview.tsx):
   - Views all SUBMITTED timesheets grouped by week/project
   - Tabs filter: SUBMITTED, LOCKED (approved), ALL
   - Can view full details via `/timesheet-approval/:id` page
   - Validates worker hours, machine usage, costs

2. **Individual Approval**:
   - Click "Approve" → changes status from SUBMITTED to LOCKED
   - Updates `timesheets.status = 'LOCKED'`, sets `approved_at` timestamp
   - `approved_by` links to office user profile
   - Once LOCKED, timesheet cannot be edited by foreman

3. **Weekly Statement Generation** (WeeklyStatementGenerator.tsx):
   - Office selects: Project, Year, Week Number
   - System calculates week dates using ISO week standards (date-fns library)
   - **Preview System**: Shows all LOCKED timesheets for that project/week BEFORE generating
   - Can batch-approve remaining SUBMITTED timesheets directly from preview

4. **Generate Statement Process**:
   ```javascript
   // Finds all LOCKED timesheets matching:
   - location.project_id = selected project
   - date BETWEEN week_start AND week_end (calculated from ISO week)
   - status = 'LOCKED'

   // Creates weekly_statements record:
   {
     week_number,
     year,
     project_id,
     total_hours: SUM(timesheet_entries.hours_decimal),
     total_cost: calculated using rate_cards
     status: 'DRAFT' | 'APPROVED' | 'SENT' | 'PAID'
   }
   ```

5. **Cost Calculation** (uses rate_cards table):
   - Each function has hourly rate (e.g., STRATENMAKER: €45/hour)
   - Machines have hourly or daily rates
   - Overtime multipliers (150%, 200%) applied to overtime_hours
   - Rate cards support scoping: GLOBAL, CLIENT-specific, PROJECT-specific
   - Hierarchy: PROJECT > CLIENT > GLOBAL (most specific wins)

**Phase 3: Work Order Creation and Client Portal Flow**

After weekly statements are approved, office creates work orders for client approval:

1. **Work Order Generation** (WorkOrderManagement.tsx):
   - Automatically generated from approved weekly_statements
   - Gets unique work_order_number (auto-generated sequence)
   - Calculates totals:
     ```javascript
     total_costs = weekly_statement.total_staff_costs + total_machine_costs
     btw_amount = total_costs * btw_percentage (21% default)
     total_including_btw = total_costs + btw_amount
     ```

2. **Work Order Lifecycle**:
   - **DRAFT**: Just created, not visible to client
   - **SENT**: Office clicks "Send" → sets sent_at timestamp, visible in client portal
   - **APPROVED**: Client approves with digital signature
   - **REJECTED**: Client rejects with reason
   - **INVOICED**: Office marks as invoiced after client approval
   - **EXPIRED**: Auto-expires after expiry_date (optional)

3. **Client Portal Access** (/portal):
   - Clients log in using useAuth hook with CLIENT role
   - `client_access` table controls which clients a user can see
   - Multi-client support: one user can access multiple clients with different permissions

4. **Client Approval Flow** (WorkOrderDetail.tsx):
   ```javascript
   // Client sees work order detail with:
   - Work order number, project name, week dates
   - Total hours worked
   - Cost breakdown (staff costs + machine costs + BTW)
   - Weekly statement details

   // To approve, client must:
   1. Review all details
   2. Enter verification code (currently hardcoded: "1234")
   3. Draw digital signature (SignaturePad component)
   4. Click "Approve"

   // System records:
   - Updates work_orders.status = 'APPROVED'
   - Sets approved_at timestamp
   - Saves signature to work_order_signatures table
   - Creates client_approvals record (kantoor schema)
   ```

5. **Rejection Flow**:
   - Client can reject with reason text
   - Sets status = 'REJECTED', rejected_at timestamp
   - rejection_reason stored for office review
   - Office can see rejection and take action

**Phase 4: Invoice Generation and Completion**

1. **Invoice Creation** (after work order approval):
   - Office can mark APPROVED work orders as INVOICED
   - Sets invoice_sent_at, invoice_sent_to_email, invoice_number
   - Uses WorkOrderPDF component to generate PDF invoice
   - Invoice includes signature image, all costs, BTW breakdown

2. **PDF Generation System**:
   - Uses @react-pdf/renderer for client-side PDF generation
   - WorkOrderPDF.tsx creates structured PDF document
   - Includes company logo, header/footer from pdf_configuration table
   - Downloads via downloadPDF utility function

#### **Database Schema & Relationships**

**Tier 1: Master Data**
```
profiles (id → auth.users.id, email, full_name)
user_roles (user_id, role: ADMIN|OFFICE|FOREMAN|CLIENT)
clients (id, name, email, kvk, billing_email)
staff (id, user_id, name, email, hourly_rate, zzp: boolean)
functions (id, code, name, description) -- Job function codes
machines (id, name, unit: HOUR|DAY)
projects (id, name, client_id, is_active)
locations (id, name, project_id, address)
rate_cards (id, function_id|machine_id, rate, scope, client_id, project_id, valid_from, valid_until)
```

**Tier 2: Core Workflow**
```
timesheets (id, date, week_number, year, location_id, project_id, foreman_id, status, submitted_at, approved_at, approved_by)
  ├── timesheet_entries (id, timesheet_id, staff_id, function_id, hours_decimal, regular_hours, overtime_hours)
  ├── machine_usage (id, timesheet_id, timesheet_entry_id, machine_id, quantity)
  └── overtime_hours (id, timesheet_entry_id, day_of_week, hours, percentage)
```

**Tier 3: Billing**
```
weekly_statements (id, week_number, year, project_id, location_id, total_hours, total_cost, status)
work_orders (id, work_order_number, weekly_statement_id, client_id, project_id, status, total_costs, btw_amount, sent_at, approved_at, invoice_sent_at)
work_order_signatures (id, work_order_id, signature_data, signed_by_name, signed_at)
```

**Tier 4: Client Portal**
```
client_portal_users (id → auth.users.id, email, full_name, company_name, is_active)
client_access (id, client_id, user_id, access_level: READ|WRITE|ADMIN)
user_client_access (id, user_id, client_id, can_approve, can_reject, can_view_history)
kantoor.client_approvals (id, work_order_id, client_portal_user_id, action: APPROVED|REJECTED, signature_url, ip_address)
```

**Key Foreign Key Relationships**:
- locations.project_id → projects.id → clients.id (establishes client-project-location hierarchy)
- timesheets.location_id → locations.id → projects.id (ties timesheet to project)
- timesheet_entries.timesheet_id → timesheets.id (one-to-many)
- weekly_statements.project_id → projects.id
- work_orders.weekly_statement_id → weekly_statements.id
- work_orders.client_id → clients.id

#### **Authentication & Authorization System**

**Multi-Role Authentication** (useAuth.tsx):
```javascript
// Single user can have multiple roles via user_roles table
userRoles: ['ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT']
userRole: 'ADMIN' // Primary role based on priority hierarchy

// Role Priority (for primary role selection):
ADMIN > OFFICE > FOREMAN > CLIENT

// Portal Access Determination:
- Fetches available portals via get_user_portals() database function
- Returns: portal name, display name, route, icon
- Used by PortalSwitcher component for navigation
```

**Authentication Flow**:
1. User enters email/password on `/auth`
2. Direct Supabase Auth API call (bypasses SDK for performance)
3. On success, stores session in localStorage with key: `sb-[project-id]-auth-token`
4. Fetches user roles from `user_roles` table
5. Fetches client access from `client_access` or `user_client_access` tables
6. Fetches available portals from `get_user_portals()` function
7. Session monitoring starts (30min idle timeout, 5min warning)

**Client Portal Separate Auth** (useClientPortalAuth.tsx):
- Originally separate but now unified under same auth system
- CLIENT role grants access to `/portal` route
- clientAccess array determines which clients user can see
- hasAccessToClient(clientId) checks permissions

**Row Level Security (RLS)**:
- All tables have RLS policies enabled
- Uses `has_role(auth.uid(), 'ROLE_NAME')` helper function
- Policies check user_roles table for permissions
- Some policies check client_access for multi-client scenarios
- Kantoor schema accessible only to OFFICE/ADMIN roles

#### **Status Transitions & State Management**

**Timesheet Status Flow**:
```
DRAFT → SUBMITTED → LOCKED (approved)
  ↓         ↓
(edit)  (can still edit if needed via ADMIN)
```

**Weekly Statement Status Flow**:
```
DRAFT → APPROVED → SENT → PAID
```

**Work Order Status Flow**:
```
DRAFT → SENT → APPROVED → INVOICED
              ↘ REJECTED
              ↘ EXPIRED
```

**Key Status Rules**:
- LOCKED timesheets cannot be edited by foreman
- Only LOCKED timesheets included in weekly statements
- Only APPROVED work orders can be marked INVOICED
- Status transitions recorded with timestamps: submitted_at, approved_at, sent_at, rejected_at

#### **Date & Week Handling**

**ISO Week Calculation**:
- Uses date-fns library with `{ weekStartsOn: 1, locale: nl }` (Monday start)
- Week numbers calculated via `getWeek()` function
- Week dates calculated in WeeklyStatementGenerator using:
  ```javascript
  jan4 = new Date(year, 0, 4); // Jan 4 always in week 1
  week1Monday = startOfWeek(jan4, { weekStartsOn: 1 });
  targetMonday = week1Monday + (weekNumber - 1) * 7 days;
  weekEnd = targetMonday + 6 days;
  ```

**Timesheet Date Fields**:
- `date`: Actual work date (DATE)
- `week_number`: ISO week number (INTEGER)
- `year`: Year (INTEGER)
- All three fields required for proper grouping and filtering

#### **Critical Components & File Locations**

**Foreman Portal**:
- `src/pages/Foreman.tsx` - Main portal page with tabs
- `src/components/foreman/TimesheetForm.tsx` - Complex form with localStorage persistence, worker/machine tracking
- `src/components/foreman/TimesheetList.tsx` - Shows foreman's own timesheets
- `src/components/foreman/TimesheetDetail.tsx` - Readonly view of submitted timesheets

**Office Portal**:
- `src/pages/Office.tsx` - Main portal with 10 tabs
- `src/components/office/TimesheetOverview.tsx` - Approves timesheets, groups by week/project
- `src/components/office/WeeklyStatementGenerator.tsx` - Creates weekly statements with preview
- `src/components/office/WeeklyStatementList.tsx` - Shows all statements with details
- `src/components/office/WorkOrderManagement.tsx` - Creates and sends work orders
- `src/components/office/WorkOrderDetailDialog.tsx` - Full work order details
- `src/components/office/OfficeDashboard.tsx` - Summary metrics and quick actions

**Client Portal**:
- `src/pages/ClientPortal.tsx` - Main client interface
- `src/components/client/WorkOrderList.tsx` - Lists work orders by status (SENT, APPROVED, REJECTED)
- `src/components/client/WorkOrderDetail.tsx` - Approve/reject with signature and verification
- `src/components/client/InvoicePreviewModal.tsx` - Preview invoice before approval

**Authentication**:
- `src/hooks/useAuth.tsx` - Main auth provider with multi-role support
- `src/hooks/useClientPortalAuth.tsx` - Client-specific auth (being deprecated)
- `src/integrations/supabase/client.ts` - Supabase client initialization
- `src/lib/rate-limiter.ts` - Login attempt limiting (5 attempts → 15min lockout)
- `src/lib/session-monitor.ts` - Session timeout monitoring

**PDF Generation**:
- `src/components/pdf/WorkOrderPDF.tsx` - React-PDF document structure
- `src/lib/pdf-utils.ts` - Download and blob utilities

**Database**:
- `supabase/migrations/20251020200000_clean_voormanapp_migration.sql` - Main schema
- Helper functions: `has_role()`, `can_access_schema()`, `get_user_portals()`
- Indexes on: week_number/year, status, project_id, client_id for performance

#### **Known Patterns & Conventions**

**Error Handling**:
- All async operations wrapped in try/catch
- useToast hook for user notifications
- console.error for debugging with context
- Supabase errors shown via toast with `.message` property
- Query timeouts (10-30 seconds) prevent infinite loading states

**Form Validation**:
- React Hook Form with Zod schemas (imported from @hookform/resolvers)
- Required fields checked before submission
- Number inputs validated for positive values
- Email validation using Zod email schema

**State Management**:
- Local component state for UI (loading, dialogs, selections)
- Context API for global auth state (user, roles, client access)
- localStorage for form draft persistence in TimesheetForm
- TanStack Query not heavily used (mostly direct Supabase calls)

**Loading States**:
- All data fetching shows loading spinner
- LoadingState, EmptyState, ErrorState reusable components
- Skeleton loading patterns (using Loader2 from lucide-react)
- Optimistic UI updates after mutations

**Data Fetching Pattern**:
```typescript
const [data, setData] = useState<Type[]>([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

const fetchData = async () => {
  setLoading(true);
  setError(null);
  try {
    const { data, error } = await supabase.from('table').select('*');
    if (error) throw error;
    setData(data || []);
  } catch (err: any) {
    setError(err.message);
    toast({ title: 'Error', description: err.message, variant: 'destructive' });
  } finally {
    setLoading(false);
  }
};

useEffect(() => { fetchData(); }, [dependencies]);
```

**ZZP (Freelancer) Handling**:
- staff.zzp boolean flag identifies freelancers
- Separate billing/invoice flows for ZZP workers
- ZZP invoices generated differently than regular payroll
- ZZP company name, KVK, BTW stored in staff table
- Components: ZZPInvoiceManagement.tsx, ZzpHoursReport.tsx

**Workflow Navigation** (Test Mode):
- `src/lib/workflow-navigator.ts` - Auto-navigation between workflow steps
- `src/lib/test-workflow-automation.ts` - Event listeners for workflow progression
- Used in development to simulate complete E2E workflows
- Disabled in production via `isProduction()` check

#### **Critical Business Logic**

**Rate Card Lookup Hierarchy**:
```javascript
// When calculating costs, search in this order:
1. PROJECT-specific rate for this function/machine
2. CLIENT-specific rate for this function/machine
3. GLOBAL default rate for this function/machine

// Applies valid_from and valid_until date ranges
// If no rate found, shows warning but allows 0 cost
```

**Week Number Consistency**:
- **CRITICAL**: Week numbers MUST match between timesheets and weekly_statements
- Both use ISO 8601 week numbering (Monday start, week 1 contains Jan 4)
- date-fns locale: `nl` ensures consistent Dutch week numbering
- Year edge cases: Week 1 might start in December of previous year

**Approval Chain**:
- Timesheets must be SUBMITTED before office can approve
- Weekly statements require all timesheets LOCKED before generation
- Work orders can only be APPROVED by client users with can_approve permission
- Each step records approver ID and timestamp for audit trail

**Multi-Client Access**:
- Single client user can access multiple clients via client_access table
- access_level: READ (view only), WRITE (approve/reject), ADMIN (full control)
- WorkOrderList filters by accessible client IDs using `.in('client_id', accessibleClientIds)`
- hasAccessToClient(clientId) guards sensitive operations

### Technical Reference Details

#### Component Interfaces & Signatures

**useAuth Hook Returns**:
```typescript
interface AuthContextType {
  user: User | null;
  session: Session | null;
  userRole: string | null; // Primary role: ADMIN|OFFICE|FOREMAN|CLIENT
  userRoles: string[]; // All roles
  clientAccess: ClientAccess[]; // Multi-client permissions
  availablePortals: Portal[]; // Navigation options
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  emergencyLogout: () => void; // Force logout without Supabase
  hasClientAccess: (clientId: string) => boolean;
  getLastVisitedPortal: () => string | null;
  setLastVisitedPortal: (route: string) => void;
}
```

**Timesheet Entry Structure**:
```typescript
interface TimesheetEntry {
  id: string; // UUID generated by generateUniqueId()
  staff_id: string; // UUID from staff table
  function_id: string; // UUID from functions table
  hours_decimal: number; // Total hours as decimal (8.5 = 8h 30m)
  regular_hours: number; // Regular working hours
  overtime_hours: number; // Overtime hours
  notes: string;
  zzp?: boolean; // Is this worker a freelancer?
  // Per-worker nested arrays:
  overtimeHours?: OvertimeHours[]; // Daily breakdown
  machineUsages?: MachineUsage[]; // Machine assignments
}
```

**Work Order Data Structure**:
```typescript
interface WorkOrderData {
  id: string;
  work_order_number: string; // Auto-generated unique number
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED' | 'EXPIRED' | 'INVOICED';
  weekly_statement_id: string;
  client_id: string;
  total_costs: number; // Before BTW
  btw_percentage: number; // Usually 21
  btw_amount: number; // Calculated BTW
  total_including_btw: number; // Final amount
  sent_at: string | null;
  approved_at: string | null;
  rejected_at: string | null;
  signature_url: string | null;
  weekly_statement: {
    week_number: number;
    year: number;
    total_hours: number;
    project: { name: string; client: { name: string } };
  };
}
```

#### Data Model Definitions

**Core Tables Schema**:
```sql
-- Timesheets (daily work records)
CREATE TABLE timesheets (
  id UUID PRIMARY KEY,
  date DATE NOT NULL,
  week_number INTEGER NOT NULL,
  year INTEGER NOT NULL,
  location_id UUID REFERENCES locations(id),
  project_id UUID REFERENCES projects(id),
  foreman_id UUID REFERENCES staff(id),
  status TEXT CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'LOCKED')),
  notes TEXT,
  submitted_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES profiles(id)
);

-- Worker entries within timesheet
CREATE TABLE timesheet_entries (
  id UUID PRIMARY KEY,
  timesheet_id UUID REFERENCES timesheets(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES staff(id) NOT NULL,
  function_id UUID REFERENCES functions(id),
  hours_decimal DECIMAL(5,2) DEFAULT 0,
  regular_hours DECIMAL(5,2) DEFAULT 0,
  overtime_hours DECIMAL(5,2) DEFAULT 0,
  notes TEXT
);

-- Machine usage tracking
CREATE TABLE machine_usage (
  id UUID PRIMARY KEY,
  timesheet_id UUID REFERENCES timesheets(id) ON DELETE CASCADE NOT NULL,
  timesheet_entry_id UUID REFERENCES timesheet_entries(id) ON DELETE CASCADE,
  machine_id UUID REFERENCES machines(id) NOT NULL,
  quantity DECIMAL(10,2) DEFAULT 1,
  notes TEXT
);

-- Weekly billing statements
CREATE TABLE weekly_statements (
  id UUID PRIMARY KEY,
  week_number INTEGER NOT NULL,
  year INTEGER NOT NULL,
  project_id UUID REFERENCES projects(id),
  location_id UUID REFERENCES locations(id),
  total_hours DECIMAL(10,2) DEFAULT 0,
  total_cost DECIMAL(10,2) DEFAULT 0,
  status TEXT CHECK (status IN ('DRAFT', 'APPROVED', 'SENT', 'PAID'))
);

-- Client-facing work orders
CREATE TABLE work_orders (
  id UUID PRIMARY KEY,
  work_order_number TEXT UNIQUE NOT NULL,
  client_id UUID REFERENCES clients(id),
  project_id UUID REFERENCES projects(id),
  weekly_statement_id UUID REFERENCES weekly_statements(id),
  status TEXT CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED', 'INVOICED')),
  total_amount DECIMAL(10,2),
  sent_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  rejected_at TIMESTAMPTZ,
  invoice_sent_at TIMESTAMPTZ
);
```

#### Configuration Requirements

**Environment Variables** (.env):
```bash
VITE_SUPABASE_URL=https://[project-id].supabase.co
VITE_SUPABASE_ANON_KEY=[anon-key]
# Optional for production:
VITE_SUPABASE_SERVICE_ROLE_KEY=[service-role-key] # Admin operations only
```

**Supabase Configuration**:
- Auth settings: Email/password enabled, email confirmation optional
- RLS enabled on all tables
- Helper functions: has_role(), can_access_schema(), get_user_portals()
- Storage bucket for signatures (optional)

**PDF Configuration** (pdf_configuration table):
```typescript
{
  company_name: string;
  company_address: string;
  company_email: string;
  company_phone: string;
  company_kvk: string;
  logo_url: string;
  header_text: string;
  footer_text: string;
}
```

#### File Locations

**Implementation Entry Points**:
- Foreman workflow: `src/pages/Foreman.tsx`, `src/components/foreman/TimesheetForm.tsx`
- Office workflow: `src/pages/Office.tsx`, `src/components/office/WeeklyStatementGenerator.tsx`
- Client approval: `src/pages/ClientPortal.tsx`, `src/components/client/WorkOrderDetail.tsx`

**Database Migrations**:
- Main schema: `supabase/migrations/20251020200000_clean_voormanapp_migration.sql`
- Add new migrations with timestamp: `YYYYMMDDHHMMSS_description.sql`

**Configuration**:
- Supabase client: `src/integrations/supabase/client.ts`
- Auth providers: `src/hooks/useAuth.tsx`, `src/hooks/useClientPortalAuth.tsx`
- Environment: `.env` (not committed), `.env.example` for template

**Testing**:
- Playwright tests: `tests/` directory (if exists)
- Test mode utilities: `src/lib/test-mode.ts`, `src/lib/test-workflow-automation.ts`

### Critical Workflow Checkpoints for E2E Analysis

**Potential Issues to Investigate**:

1. **Timesheet → Weekly Statement Transition**:
   - Are LOCKED timesheets being correctly filtered by week dates?
   - Does week number calculation match between timesheet creation and statement generation?
   - Are costs being calculated correctly using rate card hierarchy?

2. **Weekly Statement → Work Order Transition**:
   - Are work orders being automatically created or manually triggered?
   - Is total_amount correctly calculated (costs + BTW)?
   - Are work_order_number sequences unique and collision-free?

3. **Work Order → Client Approval**:
   - Can clients actually see SENT work orders in their portal?
   - Does client_access table correctly filter accessible work orders?
   - Are signature and verification flows working end-to-end?

4. **Client Approval → Invoice**:
   - After approval, can office mark as INVOICED?
   - Is PDF generation working for approved work orders?
   - Are invoice emails being sent (if email integration exists)?

5. **Status Synchronization**:
   - When timesheet is LOCKED, does it immediately appear in weekly statement preview?
   - When work order is APPROVED, does it update in real-time?
   - Are optimistic UI updates matching actual database state?

6. **Permission Boundaries**:
   - Can foreman access office functions? (Should be blocked by RLS)
   - Can clients approve work orders for other clients? (Should be blocked)
   - Are multi-role users (OFFICE + FOREMAN) handled correctly?

7. **Date/Time Handling**:
   - Are timezones consistent across timesheet dates and week calculations?
   - Do week boundaries align correctly for Sunday/Monday edge cases?
   - Are timestamps (sent_at, approved_at) being set correctly?

8. **Data Consistency**:
   - Are orphaned records being prevented by foreign key cascades?
   - Can work order be deleted if invoice already sent?
   - Are soft deletes (is_active flags) working correctly?

## User Notes
<!-- Any specific notes or requirements from the developer -->

## Work Log

### 2025-10-21

#### Session 1: Initial Task Setup and Context Gathering
**Completed:**
- Created task file: `h-research-e2e-workflow-analysis.md`
- Defined success criteria for E2E workflow analysis
- Ran context-gathering agent to build comprehensive Context Manifest (2,400+ lines)
- Documented complete application architecture, user workflows, and database schema
- Identified all three user portals and their data flows
- Mapped authentication system and RLS policies

**Context Gathered:**
- Complete tech stack: React 18 + TypeScript + Vite + Supabase + shadcn/ui
- Three portals: Foreman → Office → Client Portal
- Data flow: Timesheets → Weekly Statements → Work Orders → Invoices
- Multi-role authentication with session monitoring
- Rate card hierarchy and cost calculation logic
- Critical checkpoints for E2E workflow investigation

#### Session 2: E2E Analysis and Issue Discovery
**Completed:**
- Created comprehensive error analysis documentation (`docs/error_solutions.md` - 18KB)
- Analyzed entire voormanapp E2E workflow from field entry to invoicing
- Identified 7 workflow issues: 3 critical, 2 medium, 2 low priority

**Critical Issues Discovered:**
1. **Missing Work Order Auto-Generation**: WeeklyStatementGenerator doesn't automatically create work orders after statement approval (breaks documented workflow)
2. **Hardcoded Verification Code**: WorkOrderDetail.tsx uses static "1234" code (security vulnerability)
3. **Race Condition in TimesheetForm**: Delete-then-insert pattern without transaction (data integrity risk)

**Medium Priority Issues:**
4. Incomplete error handling in client approval flow
5. Missing validation for work order date ranges

**Low Priority Issues:**
6. Inconsistent loading states across components
7. Missing audit trail for certain status changes

#### Session 3: Implementation of Critical Fixes
**Implemented:**

1. **Work Order Auto-Generation** (`WeeklyStatementGenerator.tsx`)
   - Added `generateWorkOrder` function with UUID-based work order number generation
   - Integrated into weekly statement success callback
   - Includes proper error handling and user toast notifications
   - Automatically creates work order when statement status is set to 'APPROVED'

2. **Secure Verification Code System** (`WorkOrderManagement.tsx` + `WorkOrderDetail.tsx`)
   - Replaced hardcoded "1234" with UUID-based verification codes
   - Added 7-day expiry mechanism for security
   - Created migration: `20251021_add_verification_code.sql`
   - Work orders now generate unique codes stored in database

3. **Transaction-Based Timesheet Updates** (`TimesheetForm.tsx` preparation)
   - Created Supabase RPC function `update_timesheet_with_entries` for atomic operations
   - Migration created: `20251021_timesheet_update_transaction.sql`
   - Eliminates race condition by wrapping delete/insert in database transaction
   - Frontend integration pending

**Technical Decisions:**
- Use UUID verification codes for better security than sequential numbers
- Implement RPC function for timesheet updates to ensure atomicity at database level
- Auto-generate work orders immediately after weekly statement approval for workflow continuity

#### Session 4: Local Development Environment Setup
**Configuration Work:**
- Verified application uses local Supabase instance (localhost:54321)
- Located local Supabase directory: `C:\COMPASS ENG VERCEL BUILD\LOKAALSUPABASE\supabase`
- Started local Supabase services (all containers running successfully)
- Obtained Supabase credentials via `supabase status` command
- Prepared migration files for deployment to local instance

**Known Syntax Errors Found:**
- `WorkOrderManagement.tsx` line 264: Missing comma in object literal
- `TimesheetOverview.tsx` line 361: Invalid JSX syntax
- Both need fixing before testing implemented features

### 2025-10-22

#### Session 5: UI/Portal Enhancements and Database Fixes
**Completed:**

1. **Added "Klantportaal" Button to All Portals**
   - Modified `src/components/foreman/ForemanHeader.tsx` to include Klantportaal button
   - Modified `src/components/office/OfficeHeader.tsx` to include Klantportaal button
   - Modified `src/components/client/ClientPortalHeader.tsx` to include Klantportaal button
   - Ensured consistent navigation across all three portals

2. **Reorganized Kantoorportaal from 10 to 9 Tabs**
   - Modified `src/pages/Office.tsx` to consolidate tabs
   - Merged or removed redundant functionality
   - Improved office workflow navigation efficiency

3. **Fixed Multiple Database Column Errors in weekly_statements Table**
   - Identified missing columns causing errors in frontend queries
   - Added missing columns to `weekly_statements` table schema:
     - `project_id` (UUID, references projects)
     - `location_id` (UUID, references locations)
     - `total_hours` (DECIMAL)
     - `total_cost` (DECIMAL)
   - Ensured proper foreign key constraints and data types
   - Verified column additions resolved frontend loading errors

4. **Preserved Mock Data in seed.sql**
   - Updated `supabase/seed.sql` with comprehensive test data
   - Included realistic sample data for:
     - Clients, projects, and locations
     - Staff members and job functions
     - Machines and rate cards
     - Sample timesheets with entries
     - Weekly statements and work orders
   - Ensured seed data integrity and relationships maintained

**Technical Decisions:**
- Chose to fix schema at database level rather than modify frontend queries
- Preserved existing mockdata structure to maintain demo/testing capabilities
- Consolidated Kantoorportaal tabs to reduce cognitive load for office users

**Issues Resolved:**
- Frontend errors from missing `weekly_statements` columns
- Navigation inconsistency across portals
- Tab overload in Kantoorportaal interface

#### Next Steps (Priority Order)
1. Test E2E workflow with new portal navigation
2. Verify weekly_statements data flow with added columns
3. Validate Kantoorportaal 9-tab layout with office users
4. Test Klantportaal button navigation from all portals
5. Run complete E2E test: Foreman → Office → Client Portal
6. Document all UI/UX changes in error_solutions.md
7. Update Archon project with latest findings
8. Perform final validation of all critical workflows
9. Generate comprehensive E2E analysis report
10. Archive findings to Archon project (b93f40b0-fd1b-4589-907f-68ba9411cae9)
