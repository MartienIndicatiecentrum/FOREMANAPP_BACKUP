# 🎨 Frontend Migration Guide: Schema Updates

**Datum:** 2025-10-13
**Migratie:** Schema-based separation
**Status:** Ready for implementation

---

## 📋 Overzicht

Na de database migratie moeten **alle** Supabase queries worden bijgewerkt om de nieuwe schema prefixes te gebruiken:
- `voorman.` prefix voor foreman tabellen
- `kantoor.` prefix voor office tabellen
- `public.` blijft voor master data (optioneel, maar aanbevolen voor duidelijkheid)

---

## 🔧 Stap 1: Types Regenereren

### Genereer nieuwe types voor alle schemas

```bash
# Voorman schema types
npx supabase gen types typescript --schema voorman > src/integrations/supabase/types/voorman.ts

# Kantoor schema types
npx supabase gen types typescript --schema kantoor > src/integrations/supabase/types/kantoor.ts

# Public schema types (master data)
npx supabase gen types typescript --schema public > src/integrations/supabase/types/public.ts

# OF: Combined types file (aanbevolen)
npx supabase gen types typescript > src/integrations/supabase/types.ts
```

---

## 🎯 Stap 2: Supabase Client Aanpassingen

### Option A: Schema Prefixes in Queries (Aanbevolen)

Voeg schema prefix toe aan elke query:

```typescript
// VOOR (oude manier)
const { data } = await supabase.from('timesheets').select('*');
const { data } = await supabase.from('rate_cards').select('*');

// NA (nieuwe manier met schema prefix)
const { data } = await supabase.from('voorman.timesheets').select('*');
const { data } = await supabase.from('kantoor.rate_cards').select('*');
```

### Option B: Custom Client per Schema (Alternatief)

Create specialized clients:

```typescript
// src/integrations/supabase/clients.ts
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Default client (all schemas)
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Voorman-specific client (optional)
export const voormanClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  db: { schema: 'voorman' }
});

// Kantoor-specific client (optional)
export const kantoorClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  db: { schema: 'kantoor' }
});

// Usage:
// const { data } = await voormanClient.from('timesheets').select('*');
// const { data } = await kantoorClient.from('rate_cards').select('*');
```

**Aanbeveling:** Gebruik Option A (schema prefixes) voor meer controle en duidelijkheid.

---

## 📝 Stap 3: Component Updates

### Voorman Components

Update alle queries in voorman components:

#### `src/components/foreman/TimesheetForm.tsx`

```typescript
// VOOR:
const { data: timesheets } = await supabase
  .from('timesheets')
  .select('*')
  .eq('foreman_id', user.id);

// NA:
const { data: timesheets } = await supabase
  .from('voorman.timesheets')
  .select(`
    *,
    location:public.locations(name, project:public.projects(name))
  `)
  .eq('foreman_id', user.id);

// Insert timesheet
const { data: newTimesheet } = await supabase
  .from('voorman.timesheets')  // Schema prefix!
  .insert({
    date,
    foreman_id,
    location_id,
    status: 'DRAFT'
  })
  .select()
  .single();

// Insert timesheet entries
const { error: entriesError } = await supabase
  .from('voorman.timesheet_entries')  // Schema prefix!
  .insert(entries);

// Insert machine usage
const { error: machineError } = await supabase
  .from('voorman.machine_usage')  // Schema prefix!
  .insert(machineUsage);

// Insert overtime
const { error: overtimeError } = await supabase
  .from('voorman.overtime_hours')  // Schema prefix!
  .insert(overtimeHours);
```

#### `src/components/foreman/TimesheetList.tsx`

```typescript
// VOOR:
const { data } = await supabase
  .from('timesheets')
  .select('*, location:locations(name)')
  .eq('foreman_id', userId)
  .order('date', { ascending: false });

// NA:
const { data } = await supabase
  .from('voorman.timesheets')
  .select(`
    *,
    location:public.locations(
      name,
      project:public.projects(
        name,
        client:public.clients(name)
      )
    )
  `)
  .eq('foreman_id', userId)
  .order('date', { ascending: false });
```

#### `src/components/foreman/TimesheetDetail.tsx`

```typescript
// VOOR:
const { data } = await supabase
  .from('timesheets')
  .select(`
    *,
    entries:timesheet_entries(
      *,
      staff:staff(full_name),
      function:functions(label)
    ),
    machines:machine_usage(*),
    overtime:overtime_hours(*)
  `)
  .eq('id', timesheetId)
  .single();

// NA:
const { data } = await supabase
  .from('voorman.timesheets')
  .select(`
    *,
    location:public.locations(
      name,
      address,
      project:public.projects(
        name,
        code,
        client:public.clients(name)
      )
    ),
    entries:voorman.timesheet_entries(
      *,
      staff:public.staff(full_name, phone),
      function:public.functions(label, code)
    ),
    machines:voorman.machine_usage(
      *,
      machine:public.machines(name, unit)
    ),
    overtime:voorman.overtime_hours(*)
  `)
  .eq('id', timesheetId)
  .single();
```

### Kantoor Components

#### `src/components/office/TimesheetOverview.tsx`

```typescript
// VOOR:
const { data } = await supabase
  .from('timesheets')
  .select('*')
  .eq('status', 'SUBMITTED');

// NA:
const { data } = await supabase
  .from('voorman.timesheets')  // Kantoor kan voorman data lezen!
  .select(`
    *,
    location:public.locations(
      name,
      project:public.projects(
        name,
        code,
        client:public.clients(name)
      )
    ),
    foreman:public.staff!foreman_id(full_name, phone)
  `)
  .in('status', ['SUBMITTED', 'LOCKED']);
```

#### `src/components/office/RateCardManager.tsx`

```typescript
// VOOR:
const { data } = await supabase
  .from('rate_cards')
  .select('*, function:functions(label), machine:machines(name)');

// NA:
const { data } = await supabase
  .from('kantoor.rate_cards')  // Schema prefix!
  .select(`
    *,
    function:public.functions(label, code),
    machine:public.machines(name, unit)
  `)
  .order('created_at', { ascending: false });

// Insert rate card
const { error } = await supabase
  .from('kantoor.rate_cards')  // Schema prefix!
  .insert({
    scope: 'GLOBAL',
    function_id: functionId,
    rate_hour: 45.00,
    currency: 'EUR'
  });
```

#### `src/components/office/OfficeDashboard.tsx`

```typescript
// VOOR:
const { count: submittedCount } = await supabase
  .from('timesheets')
  .select('*', { count: 'exact', head: true })
  .eq('status', 'SUBMITTED');

const { count: statementsCount } = await supabase
  .from('weekly_statements')  // Deze bestaat nu!
  .select('*', { count: 'exact', head: true })
  .eq('status', 'DRAFT');

// NA:
const { count: submittedCount } = await supabase
  .from('voorman.timesheets')
  .select('*', { count: 'exact', head: true })
  .eq('status', 'SUBMITTED');

const { count: statementsCount } = await supabase
  .from('kantoor.weekly_statements')  // Schema prefix!
  .select('*', { count: 'exact', head: true })
  .eq('status', 'DRAFT');

const { count: staffCount } = await supabase
  .from('public.staff')  // Optioneel maar duidelijk
  .select('*', { count: 'exact', head: true })
  .eq('active', true);
```

#### `src/components/office/WeeklyStatementGenerator.tsx` (NIEUW)

```typescript
// Nieuwe tabel beschikbaar!
const { data: statement, error } = await supabase
  .from('kantoor.weekly_statements')
  .insert({
    project_id: selectedProjectId,
    week_number: weekNumber,
    year: year,
    week_start: startDate,
    week_end: endDate,
    status: 'DRAFT',
    total_hours: calculatedHours,
    total_costs: calculatedCosts,
    total_including_btw: totalWithBTW,
    created_by: user.id
  })
  .select()
  .single();

// Add statement lines
const { error: linesError } = await supabase
  .from('kantoor.weekly_statement_lines')
  .insert(statementLines);
```

#### `src/components/office/ZZPInvoiceManagement.tsx` (NIEUW)

```typescript
// Nieuwe tabel beschikbaar!
const { data: invoice, error } = await supabase
  .from('kantoor.zzp_invoices')
  .insert({
    staff_id: zzpStaffId,
    invoice_number: await generateInvoiceNumber(),
    invoice_date: new Date().toISOString().split('T')[0],
    period_start: periodStart,
    period_end: periodEnd,
    subtotal: calculatedSubtotal,
    btw_percentage: 21.00,  // Auto-calculated by trigger
    status: 'DRAFT',
    line_items: invoiceLines,
    staff_snapshot: staffData,
    created_by: user.id
  })
  .select()
  .single();
```

---

## 🔗 Stap 4: Cross-Schema Joins

Schema's kunnen cross-reference, maar houd de structuur duidelijk:

```typescript
// Voorman timesheet met master data
const { data } = await supabase
  .from('voorman.timesheets')
  .select(`
    *,
    location:public.locations!location_id(
      name,
      address,
      project:public.projects!project_id(
        name,
        code,
        client:public.clients!client_id(name)
      )
    ),
    foreman:public.staff!foreman_id(full_name, phone, email)
  `)
  .eq('id', timesheetId);

// Weekly statement met timesheets
const { data } = await supabase
  .from('kantoor.weekly_statements')
  .select(`
    *,
    project:public.projects!project_id(
      name,
      code,
      client:public.clients!client_id(name)
    ),
    lines:kantoor.weekly_statement_lines(
      *,
      timesheet:voorman.timesheets!timesheet_id(
        date,
        status,
        foreman:public.staff!foreman_id(full_name)
      )
    )
  `)
  .eq('id', statementId);
```

---

## 🧪 Stap 5: Testing Updates

Update alle test queries:

```typescript
// tests/voorman.spec.ts
test('Foreman can create timesheet', async ({ page }) => {
  // Mock Supabase response
  await page.route('**/rest/v1/voorman.timesheets*', async (route) => {
    await route.fulfill({
      status: 201,
      body: JSON.stringify({ id: 'test-id', date: '2025-10-13' })
    });
  });

  // Test code...
});

// tests/kantoor.spec.ts
test('Office can view rate cards', async ({ page }) => {
  await page.route('**/rest/v1/kantoor.rate_cards*', async (route) => {
    await route.fulfill({
      status: 200,
      body: JSON.stringify([
        { id: '1', function_id: 'func-1', rate_hour: 45.00 }
      ])
    });
  });

  // Test code...
});
```

---

## 🔍 Stap 6: Find & Replace Checklist

Gebruik deze zoekpatronen om alle queries te vinden:

### Zoekpatronen

```bash
# Find all .from() calls
\.from\(['"`](?!voorman\.|kantoor\.|public\.)

# Find specific tables
\.from\(['"`]timesheets['"`]\)
\.from\(['"`]timesheet_entries['"`]\)
\.from\(['"`]machine_usage['"`]\)
\.from\(['"`]overtime_hours['"`]\)
\.from\(['"`]rate_cards['"`]\)
\.from\(['"`]saved_emails['"`]\)
\.from\(['"`]foreman_locations['"`]\)
\.from\(['"`]foreman_workers['"`]\)
```

### Replace Patterns

| Oude Query | Nieuwe Query | Schema |
|-----------|-------------|---------|
| `.from('timesheets')` | `.from('voorman.timesheets')` | voorman |
| `.from('timesheet_entries')` | `.from('voorman.timesheet_entries')` | voorman |
| `.from('machine_usage')` | `.from('voorman.machine_usage')` | voorman |
| `.from('overtime_hours')` | `.from('voorman.overtime_hours')` | voorman |
| `.from('foreman_locations')` | `.from('voorman.foreman_locations')` | voorman |
| `.from('foreman_workers')` | `.from('voorman.foreman_workers')` | voorman |
| `.from('rate_cards')` | `.from('kantoor.rate_cards')` | kantoor |
| `.from('saved_emails')` | `.from('kantoor.saved_emails')` | kantoor |
| `.from('staff')` | `.from('public.staff')` | public |
| `.from('clients')` | `.from('public.clients')` | public |
| `.from('projects')` | `.from('public.projects')` | public |
| `.from('locations')` | `.from('public.locations')` | public |
| `.from('functions')` | `.from('public.functions')` | public |
| `.from('machines')` | `.from('public.machines')` | public |

---

## 📂 Stap 7: Affected Files List

### Voorman Components
- ✅ `src/components/foreman/TimesheetForm.tsx` - **Hoge prioriteit**
- ✅ `src/components/foreman/TimesheetList.tsx`
- ✅ `src/components/foreman/TimesheetDetail.tsx`
- ✅ `src/components/foreman/ForemanLocationManager.tsx`
- ✅ `src/components/foreman/WorkerSelection.tsx`

### Kantoor Components
- ✅ `src/components/office/TimesheetOverview.tsx` - **Hoge prioriteit**
- ✅ `src/components/office/RateCardManager.tsx` - **Hoge prioriteit**
- ✅ `src/components/office/OfficeDashboard.tsx`
- ⚠️ `src/components/office/WeeklyStatementGenerator.tsx` - **Nieuw, gebruik kantoor.weekly_statements**
- ⚠️ `src/components/office/WeeklyStatementList.tsx` - **Update voor nieuwe schema**
- ⚠️ `src/components/office/ZZPInvoiceManagement.tsx` - **Nieuw, gebruik kantoor.zzp_invoices**

### Pages
- ✅ `src/pages/Foreman.tsx`
- ✅ `src/pages/Office.tsx`

### Hooks (if any)
- Check alle custom hooks die Supabase queries gebruiken

---

## ⚡ Stap 8: Nieuwe Functionaliteiten

### Weekly Statements (Nu beschikbaar!)

```typescript
// Generate weekly statement
async function generateWeeklyStatement(projectId: string, weekStart: Date, weekEnd: Date) {
  // 1. Get all SUBMITTED/LOCKED timesheets for week
  const { data: timesheets } = await supabase
    .from('voorman.timesheets')
    .select(`
      *,
      entries:voorman.timesheet_entries(
        *,
        staff:public.staff(full_name),
        function:public.functions(label)
      ),
      machines:voorman.machine_usage(
        *,
        machine:public.machines(name, unit)
      ),
      overtime:voorman.overtime_hours(*),
      location:public.locations!location_id(
        project:public.projects!project_id(id)
      )
    `)
    .gte('date', weekStart.toISOString().split('T')[0])
    .lte('date', weekEnd.toISOString().split('T')[0])
    .eq('location.project.id', projectId)
    .in('status', ['SUBMITTED', 'LOCKED']);

  // 2. Calculate totals (use rate cards from kantoor.rate_cards)
  const { data: rates } = await supabase
    .from('kantoor.rate_cards')
    .select('*')
    .or(`scope.eq.GLOBAL,and(scope.eq.PROJECT,scope_id.eq.${projectId})`);

  // 3. Create statement
  const { data: statement } = await supabase
    .from('kantoor.weekly_statements')
    .insert({
      project_id: projectId,
      week_start: weekStart.toISOString().split('T')[0],
      week_end: weekEnd.toISOString().split('T')[0],
      week_number: getWeekNumber(weekStart),
      year: weekStart.getFullYear(),
      total_hours: calculatedHours,
      total_costs: calculatedCosts,
      status: 'DRAFT'
    })
    .select()
    .single();

  // 4. Create statement lines
  const lines = timesheets.flatMap(timesheet =>
    createStatementLines(timesheet, rates)
  );

  await supabase
    .from('kantoor.weekly_statement_lines')
    .insert(lines);

  return statement;
}
```

### ZZP Invoices (Nu beschikbaar!)

```typescript
// Generate ZZP invoice
async function generateZZPInvoice(staffId: string, periodStart: Date, periodEnd: Date) {
  // 1. Get ZZP staff data
  const { data: staff } = await supabase
    .from('public.staff')
    .select('*')
    .eq('id', staffId)
    .eq('zzp', true)
    .single();

  // 2. Get worked hours from timesheets
  const { data: entries } = await supabase
    .from('voorman.timesheet_entries')
    .select(`
      *,
      timesheet:voorman.timesheets!timesheet_id(date),
      function:public.functions!function_id(label)
    `)
    .eq('staff_id', staffId)
    .gte('timesheet.date', periodStart.toISOString().split('T')[0])
    .lte('timesheet.date', periodEnd.toISOString().split('T')[0]);

  // 3. Calculate line items with rates
  const lineItems = calculateLineItems(entries, staff);
  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);

  // 4. Generate invoice
  const { data: invoice } = await supabase
    .from('kantoor.zzp_invoices')
    .insert({
      staff_id: staffId,
      invoice_number: await kantoorClient.rpc('generate_invoice_number'),  // Uses function!
      invoice_date: new Date().toISOString().split('T')[0],
      period_start: periodStart.toISOString().split('T')[0],
      period_end: periodEnd.toISOString().split('T')[0],
      subtotal: subtotal,
      btw_percentage: 21.00,  // BTW auto-calculated by trigger
      line_items: lineItems,
      staff_snapshot: {
        full_name: staff.full_name,
        zzp_company_name: staff.zzp_company_name,
        zzp_kvk: staff.zzp_kvk,
        zzp_btw: staff.zzp_btw
      },
      status: 'DRAFT'
    })
    .select()
    .single();

  return invoice;
}
```

---

## ✅ Verification Checklist

Na updates:

- [ ] Alle Supabase queries gebruiken schema prefixes
- [ ] Types zijn geregenereerd
- [ ] Voorman app kan inloggen en timesheets maken
- [ ] Voorman app kan GEEN rate_cards zien
- [ ] Kantoor app kan alle timesheets zien
- [ ] Kantoor app kan rate_cards beheren
- [ ] Kantoor app kan weekly_statements maken
- [ ] Kantoor app kan zzp_invoices maken
- [ ] Cross-schema joins werken correct
- [ ] RLS policies werken (test met verschillende rollen)
- [ ] Geen console errors
- [ ] Alle tests passen

---

## 🚨 Common Issues & Fixes

### Issue 1: "relation does not exist"

**Error:** `relation "timesheets" does not exist`

**Fix:** Add schema prefix:
```typescript
// WRONG
.from('timesheets')

// RIGHT
.from('voorman.timesheets')
```

### Issue 2: Foreign key errors in joins

**Error:** `foreign key constraint failed`

**Fix:** Use explicit foreign key names:
```typescript
// WRONG
location:locations(name)

// RIGHT
location:public.locations!location_id(name)
```

### Issue 3: RLS policy blocks access

**Error:** `new row violates row-level security policy`

**Fix:** Check user role and table schema:
```typescript
// FOREMAN cannot access kantoor schema
.from('kantoor.rate_cards')  // ❌ Will fail for FOREMAN

// OFFICE/ADMIN can access both
.from('kantoor.rate_cards')  // ✅ Works for OFFICE/ADMIN
.from('voorman.timesheets')  // ✅ Works for OFFICE/ADMIN
```

### Issue 4: Type errors after regeneration

**Error:** `Type 'X' is not assignable to type 'Y'`

**Fix:** Update type imports:
```typescript
// WRONG
import type { Tables } from './types';

// RIGHT
import type { Database } from './types';
type VoormanTimesheets = Database['voorman']['Tables']['timesheets']['Row'];
type KantoorRateCards = Database['kantoor']['Tables']['rate_cards']['Row'];
```

---

## 📊 Migration Progress Tracker

Use this checklist to track progress:

### Backend
- [x] Schemas created
- [x] Tables migrated
- [x] RLS policies created
- [ ] Old tables dropped (after frontend update!)
- [ ] Types regenerated

### Frontend - Voorman
- [ ] TimesheetForm.tsx
- [ ] TimesheetList.tsx
- [ ] TimesheetDetail.tsx
- [ ] ForemanLocationManager.tsx
- [ ] WorkerSelection.tsx

### Frontend - Kantoor
- [ ] TimesheetOverview.tsx
- [ ] RateCardManager.tsx
- [ ] OfficeDashboard.tsx
- [ ] WeeklyStatementGenerator.tsx
- [ ] WeeklyStatementList.tsx
- [ ] ZZPInvoiceManagement.tsx

### Testing
- [ ] Unit tests updated
- [ ] Integration tests passing
- [ ] E2E tests passing
- [ ] Manual testing complete

---

**Status:** Ready for implementation
**Estimated time:** 2-3 days
**Risk level:** Medium (thorough testing required)
