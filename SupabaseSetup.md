# Supabase Database Setup - Foreman Application

Dit document beschrijft de volledige logische structuur van de Supabase database voor de Foreman Application.

## 🏗️ **SUPABASE DATABASE ARCHITECTUUR**

### **Schema Organisatie**

De applicatie gebruikt een **multi-tenant schema pattern** met 3 schemas:

```
┌─────────────────────────────────────────────────┐
│ PUBLIC SCHEMA (Gedeelde Resources)             │
│ - profiles, staff, clients, projects            │
│ - locations, functions, machines                │
└─────────────────────────────────────────────────┘
         ↓                           ↓
┌──────────────────────┐  ┌──────────────────────┐
│ VOORMAN SCHEMA       │  │ KANTOOR SCHEMA       │
│ - timesheets         │  │ - rate_cards         │
│ - timesheet_entries  │  │ - weekly_statements  │
│ - machine_usage      │  │ - weekly_statement_  │
│ - overtime_hours     │  │   lines              │
│ - foreman_locations  │  │ - zzp_invoices       │
│ - foreman_workers    │  │ - saved_emails       │
└──────────────────────┘  └──────────────────────┘
```

---

## 📊 **TABELLEN & FUNCTIONALITEITEN**

### **1. PUBLIC Schema - Basis Gegevens**

#### `profiles`
- **Doel**: Gebruikersprofielen gekoppeld aan auth.users
- **Velden**: id, user_id, email, full_name, role
- **RLS**: Gebruikers kunnen alleen eigen profiel zien

#### `staff`
- **Doel**: Personeel (voormannen, kantoormedewerkers, ZZP'ers)
- **Velden**: id, user_id, full_name, functie, zzp (boolean), contact_info
- **RLS**: OFFICE/ADMIN zien alles, FOREMAN alleen eigen record

#### `clients`
- **Doel**: Klantbedrijven
- **Velden**: id, name, company_name, kvk_number, btw_number, payment_terms, contact_info
- **RLS**: CLIENT ziet alleen eigen data, OFFICE/ADMIN zien alles

#### `projects`
- **Doel**: Projecten per klant
- **Velden**: id, client_id, name, description, start_date, end_date
- **Relatie**: `project → client` via client_id
- **RLS**: Toegang via client of staff rol

#### `locations`
- **Doel**: Werklocaties
- **Velden**: id, name, address, city, postal_code

#### `functions`
- **Doel**: Functieomschrijvingen (elektricien, loodgieter, etc.)
- **Velden**: id, name, description

#### `machines`
- **Doel**: Machines/apparatuur inventaris
- **Velden**: id, name, type, daily_rate, hourly_rate

---

### **2. VOORMAN Schema - Urenregistratie**

#### `timesheets`
- **Doel**: Dagelijkse urenstaten per voorman
- **Velden**:
  - `id`, `foreman_id`, `date`, `location_id`
  - `status` → DRAFT | SUBMITTED | LOCKED
  - `submitted_at`, `locked_at`, `locked_by`
- **Constraints**: UNIQUE(foreman_id, date, location_id)
- **Workflow**: DRAFT (bewerkbaar) → SUBMITTED (voorman klaar) → LOCKED (kantoor goedgekeurd)
- **RLS**: FOREMAN ziet alleen eigen urenstaten, OFFICE/ADMIN zien alles

#### `timesheet_entries`
- **Doel**: Individuele werknemersuren binnen een urenstaat
- **Velden**:
  - `timesheet_id`, `staff_id`, `function_id`
  - `hours_decimal`, `break_minutes`
  - `is_overtime`, `overtime_type`
- **Relatie**: `entry → timesheet`, `entry → staff`, `entry → function`

#### `machine_usage`
- **Doel**: Machine-gebruik per urenstaat
- **Velden**:
  - `timesheet_id`, `machine_id`
  - `qty_hours`, `qty_days`
  - `confirmed` (boolean)

#### `overtime_hours`
- **Doel**: Overwerk tracking met toeslag percentages
- **Velden**:
  - `timesheet_entry_id`, `overtime_type`, `hours`
  - `multiplier` → weekdag (1.25), zaterdag (1.50), zondag (2.00), feestdag (2.50)
- **Relatie**: Koppelt aan individuele timesheet_entries

#### `foreman_locations` & `foreman_workers`
- **Doel**: Voorman kan eigen locaties en werkers toevoegen
- **RLS**: Alleen eigen records beheren

---

### **3. KANTOOR Schema - Facturering & Admin**

#### `rate_cards`
- **Doel**: Uurtarieven met scope hiërarchie
- **Velden**:
  - `function_id`, `scope` → GLOBAL | CLIENT | PROJECT
  - `scope_id` (client_id of project_id)
  - `hourly_rate`, `daily_rate`
  - `valid_from`, `valid_until`
- **Hiërarchie**: PROJECT (hoogste prioriteit) → CLIENT → GLOBAL (fallback)
- **RLS**: Alleen OFFICE/ADMIN toegang

#### `weekly_statements`
- **Doel**: Wekelijkse overzichten naar klanten
- **Velden**:
  - `project_id`, `year`, `week_number` (UNIQUE samen)
  - `status` → DRAFT | APPROVED | SENT | PAID
  - `total_staff_costs`, `total_machine_costs`, `total_overtime_costs`
  - `total_costs`, `btw_amount` (21%), `total_including_btw`
  - `approved_at`, `approved_by`, `sent_at`, `paid_at`
- **Auto-berekening**: BTW wordt automatisch berekend via trigger
- **Workflow**:
  1. DRAFT → verzamelt locked timesheets
  2. APPROVED → genereert work orders voor klant
  3. SENT → verstuurd naar klant
  4. PAID → betaling ontvangen

#### `weekly_statement_lines`
- **Doel**: Detail regels per urenstaat in statement
- **Velden**:
  - `weekly_statement_id`, `timesheet_id`
  - `staff_name`, `function_name`, `hours`, `rate_used`
  - Snapshot data (behoudt originele gegevens)

#### `zzp_invoices`
- **Doel**: Facturen voor ZZP'ers
- **Velden**:
  - `invoice_number` → auto-generated (ZZP-2025-0001)
  - `staff_id` (moet zzp=true zijn)
  - `status` → DRAFT | SENT | APPROVED | PAID | CANCELLED | DISPUTED
  - `line_items` (JSON)
  - `subtotal`, `btw_amount`, `total_amount`
- **Auto-functies**: Invoice number generatie, BTW berekening

#### `saved_emails`
- **Doel**: Snelle email ontvangers voor kantoor
- **Velden**: id, email, name, category
- **Validatie**: Email format check

---

## 🔒 **RLS POLICIES (Row Level Security)**

### **Hulp Functies**
```sql
-- Haal huidige gebruiker's staff ID op
get_my_staff_id() → staff.id

-- Controleer gebruikersrol
has_role(user_id, role_name) → boolean
```

### **Policy Regels per Rol**

#### **FOREMAN Restricties**
```sql
-- Kan alleen eigen urenstaten zien
WHERE foreman_id = get_my_staff_id()

-- Kan alleen DRAFT urenstaten bewerken
WHERE status = 'DRAFT' AND foreman_id = get_my_staff_id()

-- GEEN toegang tot kantoor schema
DENY ALL on kantoor.*

-- Kan eigen locations en workers beheren
WHERE created_by = get_my_staff_id()
```

#### **OFFICE/ADMIN Rechten**
```sql
-- Volledige toegang voorman schema
ALLOW ALL on voorman.*

-- Volledige toegang kantoor schema
ALLOW ALL on kantoor.*

-- Kan urenstaten locken
UPDATE timesheets SET status = 'LOCKED' WHERE TRUE

-- Kan statements maken en goedkeuren
INSERT/UPDATE/DELETE on weekly_statements WHERE TRUE
```

#### **CLIENT Rechten**
```sql
-- Alleen eigen work orders zien via unified auth
WHERE client_id = get_my_client_id()

-- Kan work orders goedkeuren/afwijzen
UPDATE work_orders SET status WHERE client_id = get_my_client_id()
```

### **Policy Coverage**
- **20+ RLS policies** actief op alle tabellen
- Elke tabel heeft policies voor SELECT, INSERT, UPDATE, DELETE
- Policies gebruiken rol-gebaseerde logica

---

## ⚙️ **DATABASE FUNCTIES & TRIGGERS**

### **Auto-Berekening Triggers**

#### `calculate_statement_btw_trigger`
```sql
-- Automatisch BTW berekenen bij statement wijzigingen
BEFORE INSERT OR UPDATE ON weekly_statements
→ btw_amount = total_costs * 0.21
→ total_including_btw = total_costs + btw_amount
```

#### `calculate_invoice_btw_trigger`
```sql
-- Automatisch BTW berekenen voor ZZP facturen
BEFORE INSERT OR UPDATE ON zzp_invoices
→ btw_amount = subtotal * btw_percentage
→ total_amount = subtotal + btw_amount
```

#### `update_*_updated_at` triggers
- Alle tabellen hebben auto-update timestamp
- `updated_at` wordt automatisch gezet bij elke wijziging

### **Helper Functies**

#### `get_hourly_rate(function_id, scope, scope_id, date)`
```sql
-- Tariefopzoek met hiërarchie
1. Zoek PROJECT-specifiek tarief (hoogste prioriteit)
2. Anders CLIENT-specifiek tarief
3. Anders GLOBAL standaard tarief
4. Filter op valid_from <= date <= valid_until
```

#### `generate_invoice_number()`
```sql
-- Genereert volgende ZZP factuur nummer
Format: ZZP-YYYY-0001
Auto-increment per jaar
```

#### `update_updated_at_column()`
```sql
-- Gebruikt door alle update triggers
NEW.updated_at = NOW()
RETURN NEW
```

---

## 👁️ **VIEWS (API Access Layer)**

### **Waarom Views?**
PostgREST kan alleen public schema exposen. Views mappen voorman/kantoor tabellen naar public:

```sql
-- Frontend toegang via views
v_timesheets              → voorman.timesheets
v_timesheet_entries       → voorman.timesheet_entries
v_machine_usage           → voorman.machine_usage
v_overtime_hours          → voorman.overtime_hours
v_rate_cards              → kantoor.rate_cards
v_weekly_statements       → kantoor.weekly_statements
v_weekly_statement_lines  → kantoor.weekly_statement_lines
v_zzp_invoices            → kantoor.zzp_invoices
v_saved_emails            → kantoor.saved_emails
v_foreman_locations       → voorman.foreman_locations
v_foreman_workers         → voorman.foreman_workers
```

### **RLS op Views**
- Elke view heeft eigen RLS policies
- Policies filteren automatisch op gebruikersrol
- Frontend hoeft geen rol-logica te implementeren

**Voorbeeld Query:**
```typescript
// Frontend code
const { data } = await supabase
  .from('v_timesheets')
  .select('*')
  .eq('status', 'DRAFT');

// RLS filtert automatisch:
// - FOREMAN: alleen eigen timesheets
// - OFFICE/ADMIN: alle timesheets
```

---

## 🔄 **WORKFLOWS**

### **1. Urenstaat Workflow**

```
┌─────────────────────┐
│ FOREMAN             │
│ - Maakt urenstaat   │ Status: DRAFT
│ - Voegt uren toe    │ ↓
│ - Voegt machines    │ ↓
│ - Voegt overwerk    │ ↓
│ - Dient in          │ Status: SUBMITTED
└─────────────────────┘
         ↓
┌─────────────────────┐
│ OFFICE              │
│ - Controleert       │
│ - Keurt goed        │ Status: LOCKED
│ - Locked = finaal   │
└─────────────────────┘
```

**Business Rules:**
- 1 urenstaat per voorman + datum + locatie
- DRAFT = volledig bewerkbaar door voorman
- SUBMITTED = read-only voor voorman, office kan nog wijzigen
- LOCKED = niemand kan meer wijzigen

### **2. Weekly Statement Workflow**

```
┌────────────────────────────┐
│ OFFICE                     │
│ 1. Selecteert project +    │
│    week + jaar             │
│ 2. Verzamelt LOCKED        │
│    timesheets              │
│ 3. Systeem berekent:       │
│    - staff costs           │
│    - machine costs         │
│    - overtime costs        │
│    - BTW (21%)             │
│ 4. Maakt statement         │ Status: DRAFT
└────────────────────────────┘
         ↓
┌────────────────────────────┐
│ OFFICE                     │
│ - Controleert totalen      │
│ - Keurt goed               │ Status: APPROVED
│ - Genereert work orders    │
└────────────────────────────┘
         ↓
┌────────────────────────────┐
│ CLIENT                     │
│ - Ontvangt work order      │
│ - Keurt goed/af            │
└────────────────────────────┘
         ↓
┌────────────────────────────┐
│ OFFICE                     │
│ - Verstuurt factuur        │ Status: SENT
│ - Ontvangt betaling        │ Status: PAID
└────────────────────────────┘
```

### **3. Tarief Hiërarchie**

```
Wanneer tarief nodig voor berekening:

┌─────────────────────────────┐
│ 1. PROJECT-specifiek?       │ → JA → Gebruik dit tarief
│    (hoogste prioriteit)     │
└─────────────────────────────┘
         ↓ NEE
┌─────────────────────────────┐
│ 2. CLIENT-specifiek?        │ → JA → Gebruik dit tarief
└─────────────────────────────┘
         ↓ NEE
┌─────────────────────────────┐
│ 3. GLOBAL standaard         │ → Gebruik dit tarief
└─────────────────────────────┘

Filter altijd op:
valid_from <= datum <= valid_until
```

### **4. ZZP Factuur Workflow**

```
┌────────────────────────────┐
│ OFFICE                     │
│ - Selecteert ZZP werker    │ (staff.zzp = true)
│ - Voegt regels toe         │
│ - Systeem genereert        │
│   factuur nummer           │ ZZP-2025-0001
│ - Berekent BTW             │
└────────────────────────────┘ Status: DRAFT
         ↓
┌────────────────────────────┐
│ OFFICE                     │
│ - Verstuurt factuur        │ Status: SENT
└────────────────────────────┘
         ↓
┌────────────────────────────┐
│ ZZP WERKER                 │
│ - Controleert factuur      │
│ - Keurt goed               │ Status: APPROVED
└────────────────────────────┘
         ↓
┌────────────────────────────┐
│ OFFICE                     │
│ - Ontvangt betaling        │ Status: PAID
└────────────────────────────┘
```

---

## 🔐 **AUTHENTICATIE & AUTORISATIE**

### **Gebruikersrollen**

| Rol | Portal | Toegang | Rechten |
|-----|--------|---------|---------|
| **FOREMAN** | /foreman | voorman schema | Eigen urenstaten (DRAFT), eigen locations/workers |
| **OFFICE** | /office | voorman + kantoor | Alle urenstaten, statements, tarieven, facturen |
| **ADMIN** | /office | Alle schemas | Volledig systeem beheer, staff management |
| **CLIENT** | /portal | work_orders | Work orders goedkeuren/afwijzen |

### **Sessie Management**
- Session timeout: 30 minuten idle
- 5-minuten waarschuwing voor timeout
- Re-authenticatie vereist na timeout

---

## 📈 **PERFORMANCE OPTIMALISATIES**

### **Database Indexes**

Alle belangrijke kolommen geïndexeerd:
```sql
-- Foreign keys
CREATE INDEX idx_timesheets_foreman_id ON timesheets(foreman_id);
CREATE INDEX idx_timesheets_location_id ON timesheets(location_id);
CREATE INDEX idx_timesheet_entries_timesheet_id ON timesheet_entries(timesheet_id);

-- Status kolommen (veel gefilterd)
CREATE INDEX idx_timesheets_status ON timesheets(status);
CREATE INDEX idx_weekly_statements_status ON weekly_statements(status);

-- Datum kolommen
CREATE INDEX idx_timesheets_date ON timesheets(date);
CREATE INDEX idx_rate_cards_valid_dates ON rate_cards(valid_from, valid_until);

-- RLS optimalisatie
CREATE INDEX idx_timesheets_foreman_status ON timesheets(foreman_id, status);
```

### **Query Optimalisaties**
- Views cachen frequent gebruikte joins
- Batch operations ondersteund
- Materialized views voor rapportages (indien nodig)

---

## 📋 **COMPLETE ASSET LIJST**

**Database Assets:**
- ✅ 3 Schemas (public, voorman, kantoor)
- ✅ 25+ Tabellen
- ✅ 11+ Views (v_* voor PostgREST toegang)
- ✅ 20+ RLS Policies
- ✅ 8+ Database Functions
- ✅ 6+ Triggers (auto-calculate, auto-update)
- ✅ 40+ Indexes (performance)
- ✅ 173 Migration files (volledige history)

**Applicatie Features:**
- ✅ 4 Gebruikersrollen (FOREMAN, OFFICE, ADMIN, CLIENT)
- ✅ 12+ Frontend Pages/Routes
- ✅ 8+ Business Workflows
- ✅ Complete audit trail (created_by, updated_at, etc.)

---

## 🎯 **SAMENVATTING**

De Supabase database implementeert een **compleet workforce management en facturering systeem**:

1. **Voormannen** registreren dagelijks uren, machines en overwerk
2. **Kantoor** controleert, keurt goed en locked urenstaten
3. **Systeem genereert automatisch** wekelijkse overzichten met berekeningen
4. **Klanten keuren** werkzaamheden en kosten goed
5. **Kantoor maakt** facturen voor ZZP'ers
6. **Complete audit trail** met rol-gebaseerde toegang

**Schema Scheiding:**
- `voorman` = veldwerk en urenregistratie
- `kantoor` = facturering en administratie
- `public` = gedeelde resources (staff, clients, projects)

**Security:**
- RLS policies zorgen dat gebruikers alleen relevante data zien
- Rol-gebaseerde toegang op schema niveau
- Automatische data isolatie

---

## 📚 **REFERENTIES**

- **Migrations**: `supabase/migrations/` - Volledige database versiegeschiedenis
- **Frontend**: `src/pages/` & `src/components/` - UI implementatie
- **Auth Hook**: `src/hooks/useAuth.tsx` - Authenticatie & sessie management
- **Supabase Client**: `src/lib/supabase.ts` - Database connectie configuratie
