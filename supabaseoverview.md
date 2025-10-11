# 📚 VOLLEDIGE SUPABASE DATABASE DOCUMENTATIE - VoormanApp

**Laatste update:** 2025-10-10
**Versie:** 2.0.0
**Status:** ✅ Production Ready

---

## 📑 INHOUDSOPGAVE

1. [Overzicht](#-overzicht)
2. [Database Componenten](#-database-componenten)
   - [ENUM Types](#1-enum-types-6-stuks)
   - [Tabellen](#2-tabellen-12-stuks)
   - [Database Functies](#3-database-functies-3-stuks)
   - [Triggers](#4-triggers-12-stuks)
   - [Row Level Security Policies](#5-row-level-security-rls-policies-24-stuks)
3. [Database Relaties](#-database-relaties--dependencies)
4. [Rebuild Workflows](#-database-opnieuw-opbouwen---workflows)
5. [Supabase Features & Configuratie](#-benodigde-supabase-features--configuratie)
6. [Kritieke Aandachtspunten](#-kritieke-aandachtspunten)
7. [Validatie & Testing](#-validatie-na-rebuild)
8. [Troubleshooting](#-troubleshooting)
9. [Best Practices](#-best-practices-voor-onderhoud)

---

## 🎯 OVERZICHT

De VoormanApp database is een complete oplossing voor het beheren van dagstaten, medewerkers, projecten, locaties en machinegebruik in de bouwsector. De database ondersteunt:

- ✅ ZZP-medewerkers met aparte administratie
- ✅ Overuren met verschillende percentages per dag
- ✅ Uitgebreide security via Row Level Security (RLS)
- ✅ Role-based access control (ADMIN, OFFICE, FOREMAN, CLIENT)
- ✅ Meerdere dagstaten per dag/locatie (GEEN unique constraint)
- ✅ Tariefkaarten op verschillende scope niveaus
- ✅ Automatische timestamp updates
- ✅ Auto-profile creation bij registratie

**Database Statistieken:**
- **12 tabellen**
- **6 ENUM types**
- **13 foreign key constraints**
- **3 security functies** (waarvan 1 RPC)
- **12 triggers** (waarvan 11 voor updated_at)
- **24 RLS policies**
- **5 check constraints**
- **4 unique constraints**
- **Geschatte opbouw tijd:** ~30 seconden

---

## 📊 DATABASE COMPONENTEN

### 1. ENUM TYPES (6 stuks)

#### **app_role**
```sql
CREATE TYPE public.app_role AS ENUM ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT');
```
**Doel:** Gebruikersrollen voor autorisatie en toegangscontrole

| Waarde | Beschrijving |
|--------|--------------|
| ADMIN | Volledige systeemtoegang, beheert gebruikers en rollen |
| OFFICE | Kantoormedewerker, ziet alle data maar kan geen gebruikers beheren |
| FOREMAN | Voorman, beheert eigen dagstaten |
| CLIENT | Opdrachtgever (toekomstig gebruik) |

---

#### **function_code**
```sql
CREATE TYPE public.function_code AS ENUM ('VOORMAN', 'MACHINIST', 'GRONDWERKER', 'STRATENMAKER');
```
**Doel:** Functiecodes voor personeel op projecten

| Waarde | Label | Beschrijving |
|--------|-------|--------------|
| VOORMAN | Voorman | Leiding geven op locatie |
| MACHINIST | Machinist | Bedienen van machines |
| GRONDWERKER | Grondwerker | Grondwerk en graafwerkzaamheden |
| STRATENMAKER | Stratenmaker | Bestrating en wegenwerk |

---

#### **machine_unit**
```sql
CREATE TYPE public.machine_unit AS ENUM ('HOUR', 'DAY');
```
**Doel:** Eenheid voor machine afrekening

| Waarde | Beschrijving |
|--------|--------------|
| HOUR | Afrekenen per uur |
| DAY | Afrekenen per dag |

---

#### **rate_scope**
```sql
CREATE TYPE public.rate_scope AS ENUM ('GLOBAL', 'CLIENT', 'PROJECT');
```
**Doel:** Scope niveau van tariefkaarten

| Waarde | Beschrijving | scope_id |
|--------|--------------|----------|
| GLOBAL | Algemeen tarief voor alle projecten | NULL |
| CLIENT | Client-specifiek tarief | client.id |
| PROJECT | Project-specifiek tarief | project.id |

---

#### **timesheet_status**
```sql
CREATE TYPE public.timesheet_status AS ENUM ('DRAFT', 'SUBMITTED', 'LOCKED');
```
**Doel:** Status van dagstaten in de workflow

| Waarde | Beschrijving | Bewerkbaar |
|--------|--------------|------------|
| DRAFT | Concept, nog niet ingediend | ✅ JA |
| SUBMITTED | Ingediend voor verwerking | ✅ JA (voorman kan wijzigen) |
| LOCKED | Vergrendeld door kantoor | ❌ NEE |

---

#### **day_of_week**
```sql
CREATE TYPE public.day_of_week AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');
```
**Doel:** Dagen van de week voor overuren berekening

| Dag | Overuren Percentage |
|-----|---------------------|
| MONDAY - FRIDAY | +25% |
| SATURDAY | +50% |
| SUNDAY | +100% |

---

### 2. TABELLEN (12 stuks)

#### **A. MASTER DATA TABELLEN**

---

##### **clients** (Opdrachtgevers)

**Doel:** Beheer van opdrachtgevers/klanten

```sql
CREATE TABLE public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  kvk TEXT,
  billing_email TEXT,
  contact_phone TEXT,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| name | TEXT | NOT NULL | Naam van de opdrachtgever |
| kvk | TEXT | | KVK nummer |
| billing_email | TEXT | | E-mail voor facturering |
| contact_phone | TEXT | | Telefoonnummer |
| address | TEXT | | Adres |
| active | BOOLEAN | DEFAULT true | Of de client actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:** Geen
**Indexes:** PRIMARY KEY (id)
**Unique Constraints:** Geen
**Triggers:** update_clients_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- 👁️ FOREMAN: Alleen lezen (SELECT)

**Relaties:**
- 1:N → projects

---

##### **projects** (Projecten)

**Doel:** Beheer van projecten gekoppeld aan opdrachtgevers

```sql
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| client_id | UUID | FK → clients(id) CASCADE | Verwijzing naar opdrachtgever |
| name | TEXT | NOT NULL | Naam van het project |
| code | TEXT | UNIQUE NOT NULL | Projectcode (uniek) |
| description | TEXT | | Omschrijving |
| active | BOOLEAN | DEFAULT true | Of het project actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- client_id → clients(id) ON DELETE CASCADE

**Delete Behavior:** Als client verwijderd → project ook verwijderd
**Indexes:** PRIMARY KEY (id), UNIQUE (code)
**Triggers:** update_projects_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- 👁️ FOREMAN: Alleen lezen (SELECT)

**Relaties:**
- N:1 → clients
- 1:N → locations

---

##### **locations** (Locaties/Bouwplaatsen)

**Doel:** Beheer van locaties/bouwplaatsen per project

```sql
CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| project_id | UUID | FK → projects(id) CASCADE | Verwijzing naar project |
| name | TEXT | NOT NULL | Naam van de locatie |
| address | TEXT | | Adres |
| active | BOOLEAN | DEFAULT true | Of de locatie actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- project_id → projects(id) ON DELETE CASCADE

**Delete Behavior:** Als project verwijderd → locaties ook verwijderd
**Indexes:** PRIMARY KEY (id)
**Triggers:** update_locations_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- 👁️ FOREMAN: Alleen lezen (SELECT)

**Relaties:**
- N:1 → projects
- 1:N → timesheets

---

#### **B. GEBRUIKER GERELATEERDE TABELLEN**

---

##### **user_roles** (Gebruikersrollen)

**Doel:** Koppeling tussen Supabase Auth gebruikers en applicatie rollen

```sql
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| user_id | UUID | FK → auth.users(id) CASCADE | Verwijzing naar Supabase Auth gebruiker |
| role | app_role | NOT NULL | De rol van de gebruiker |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |

**Foreign Keys:**
- user_id → auth.users(id) ON DELETE CASCADE

**Unique Constraints:** (user_id, role) - Elke gebruiker kan elke rol maar 1x hebben
**Delete Behavior:** Als auth user verwijderd → rollen ook verwijderd
**Indexes:** PRIMARY KEY (id), UNIQUE (user_id, role)

**RLS Policies:**
- 👁️ Gebruikers: Eigen rollen bekijken (WHERE user_id = auth.uid())
- ✅ ADMIN: Volledige controle over alle rollen

**Gebruikt door:** has_role(), get_user_roles() functies

---

##### **profiles** (Gebruikersprofielen)

**Doel:** Publieke profiel informatie voor gebruikers

```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY, FK → auth.users(id) CASCADE | Gelijk aan auth user ID |
| full_name | TEXT | NOT NULL | Volledige naam |
| email | TEXT | NOT NULL | E-mailadres |
| phone | TEXT | | Telefoonnummer |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- id → auth.users(id) ON DELETE CASCADE

**Delete Behavior:** Als auth user verwijderd → profiel ook verwijderd
**Indexes:** PRIMARY KEY (id)
**Triggers:**
- update_profiles_updated_at
- on_auth_user_created (AUTO-CREATE bij nieuwe user)

**RLS Policies:**
- 👁️ Iedereen (authenticated): Alle profielen bekijken
- ✏️ Gebruikers: Eigen profiel wijzigen (WHERE id = auth.uid())
- ➕ Gebruikers: Eigen profiel aanmaken (WITH CHECK id = auth.uid())

**Auto-created:** Bij nieuwe gebruiker via `handle_new_user()` trigger

---

#### **C. PERSONEEL EN MIDDELEN**

---

##### **staff** (Medewerkers inclusief ZZP)

**Doel:** Beheer van medewerkers en ZZP'ers

```sql
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  external BOOLEAN DEFAULT false,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  employee_number TEXT UNIQUE,
  active BOOLEAN DEFAULT true,

  -- ZZP specifieke velden
  zzp TEXT,  -- 'true' of 'false' als text
  zzp_company_name TEXT,
  zzp_kvk TEXT,
  zzp_btw TEXT,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| user_id | UUID | FK → auth.users(id) SET NULL | Optionele link naar auth user |
| external | BOOLEAN | DEFAULT false | Is externe medewerker |
| full_name | TEXT | NOT NULL | Volledige naam |
| email | TEXT | | E-mailadres |
| phone | TEXT | | Telefoonnummer |
| employee_number | TEXT | UNIQUE | Personeelsnummer |
| active | BOOLEAN | DEFAULT true | Of de medewerker actief is |
| **zzp** | **TEXT** | | **'true' of 'false' als text (LET OP: NIET BOOLEAN!)** |
| zzp_company_name | TEXT | | Bedrijfsnaam (ZZP) |
| zzp_kvk | TEXT | | KVK nummer (ZZP) |
| zzp_btw | TEXT | | BTW nummer (ZZP) |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- user_id → auth.users(id) ON DELETE SET NULL (optioneel)

**Delete Behavior:** Als auth user verwijderd → user_id wordt NULL, staff blijft bestaan
**Indexes:** PRIMARY KEY (id), UNIQUE (employee_number)
**Triggers:** update_staff_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- 👁️ FOREMAN: Alleen lezen (SELECT)
- ➕ FOREMAN: Kan nieuwe medewerkers toevoegen (INSERT)

**RPC Functie:** `get_all_active_staff()` - Voor frontend gebruik

**⚠️ BELANGRIJK:**
- `zzp` veld is TEXT ('true'/'false'), NIET BOOLEAN
- Reden: Compatibility met bestaande data

---

##### **functions** (Functierollen)

**Doel:** Definitie van werkfuncties/rollen voor personeel

```sql
CREATE TABLE public.functions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.function_code UNIQUE NOT NULL,
  label TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| code | function_code | UNIQUE NOT NULL | Functiecode (ENUM) |
| label | TEXT | NOT NULL | Naam van de functie |
| description | TEXT | | Omschrijving |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |

**Indexes:** PRIMARY KEY (id), UNIQUE (code)

**Default Data:**
```sql
INSERT INTO public.functions (code, label, description) VALUES
('VOORMAN', 'Voorman', 'Leiding geven op locatie'),
('MACHINIST', 'Machinist', 'Bedienen van machines'),
('GRONDWERKER', 'Grondwerker', 'Grondwerk en graafwerkzaamheden'),
('STRATENMAKER', 'Stratenmaker', 'Bestrating en wegenwerk')
ON CONFLICT (code) DO NOTHING;
```

**RLS Policies:**
- 👁️ Iedereen (authenticated): Bekijken (SELECT)
- ✅ ADMIN: Volledige controle (ALL)

**Relaties:**
- 1:N → rate_cards
- 1:N → timesheet_entries

---

##### **machines** (Machines/Materieel)

**Doel:** Beheer van machines en materieel

```sql
CREATE TABLE public.machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  unit public.machine_unit NOT NULL DEFAULT 'HOUR',
  license_plate TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| name | TEXT | NOT NULL | Naam van de machine |
| description | TEXT | | Omschrijving |
| unit | machine_unit | NOT NULL DEFAULT 'HOUR' | Eenheid (HOUR of DAY) |
| license_plate | TEXT | | Kenteken |
| active | BOOLEAN | DEFAULT true | Of de machine actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Indexes:** PRIMARY KEY (id)
**Triggers:** update_machines_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- 👁️ FOREMAN: Alleen lezen (SELECT)

**Relaties:**
- 1:N → rate_cards
- 1:N → machine_usage

---

#### **D. TARIEVEN**

---

##### **rate_cards** (Tariefkaarten)

**Doel:** Beheer van tarieven voor functies en machines op verschillende niveaus

```sql
CREATE TABLE public.rate_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope public.rate_scope NOT NULL DEFAULT 'GLOBAL',
  scope_id UUID,
  function_id UUID,
  machine_id UUID,
  rate_hour DECIMAL(10,2),
  rate_day DECIMAL(10,2),
  currency TEXT DEFAULT 'EUR',
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),

  CONSTRAINT rate_cards_scope_check CHECK (
    (scope = 'GLOBAL' AND scope_id IS NULL) OR
    (scope IN ('CLIENT', 'PROJECT') AND scope_id IS NOT NULL)
  ),
  CONSTRAINT rate_cards_resource_check CHECK (
    (function_id IS NOT NULL AND machine_id IS NULL) OR
    (function_id IS NULL AND machine_id IS NOT NULL)
  )
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| scope | rate_scope | NOT NULL DEFAULT 'GLOBAL' | Scope (GLOBAL/CLIENT/PROJECT) |
| scope_id | UUID | | ID van client of project (indien scope != GLOBAL) |
| function_id | UUID | FK → functions(id) CASCADE | Verwijzing naar functie |
| machine_id | UUID | FK → machines(id) CASCADE | Verwijzing naar machine |
| rate_hour | DECIMAL(10,2) | | Uurtarief |
| rate_day | DECIMAL(10,2) | | Dagtarief |
| currency | TEXT | DEFAULT 'EUR' | Valuta |
| valid_from | DATE | DEFAULT CURRENT_DATE | Geldig vanaf |
| valid_until | DATE | | Geldig tot |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- function_id → functions(id) ON DELETE CASCADE
- machine_id → machines(id) ON DELETE CASCADE

**Check Constraints:**

1. **Scope check:**
   - GLOBAL → scope_id IS NULL
   - CLIENT/PROJECT → scope_id IS NOT NULL

2. **Resource check:**
   - OF function_id gevuld OF machine_id gevuld (niet beide)

**Indexes:** PRIMARY KEY (id)
**Triggers:** update_rate_cards_updated_at

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle (ALL)
- ❌ **FOREMAN: GEEN toegang** (tarieven zijn vertrouwelijk)

**Tariefhiërarchie:**
```
PROJECT tarief > CLIENT tarief > GLOBAL tarief
```

---

#### **E. DAGSTATEN (KRITIEK)**

---

##### **timesheets** (Dagstaten)

**Doel:** Hoofdtabel voor dagstaten per locatie en datum

```sql
CREATE TABLE public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  location_id UUID NOT NULL,
  foreman_id UUID NOT NULL,
  status public.timesheet_status DEFAULT 'DRAFT',
  notes TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
  -- NOTE: Geen UNIQUE(date, location_id) constraint!
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| date | DATE | NOT NULL | Datum van de dagstaat |
| location_id | UUID | FK → locations(id) CASCADE | Verwijzing naar locatie |
| foreman_id | UUID | FK → auth.users(id) SET NULL | Verwijzing naar voorman |
| status | timesheet_status | DEFAULT 'DRAFT' | Status (DRAFT/SUBMITTED/LOCKED) |
| notes | TEXT | | Opmerkingen |
| submitted_at | TIMESTAMPTZ | | Datum/tijd van indienen |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- location_id → locations(id) ON DELETE CASCADE
- foreman_id → auth.users(id) ON DELETE SET NULL

**Delete Behavior:**
- Als locatie verwijderd → dagstaten ook verwijderd
- Als voorman (auth user) verwijderd → foreman_id wordt NULL, dagstaat blijft bestaan

**Indexes:** PRIMARY KEY (id)
**Triggers:** update_timesheets_updated_at

**⚠️ KRITIEK: GEEN UNIQUE constraint op (date, location_id)!**
- Meerdere dagstaten per dag/locatie zijn TOEGESTAAN
- Dit is een bewuste keuze voor de functionaliteit
- SUBMITTED dagstaten kunnen bewerkt worden

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over eigen dagstaten (WHERE foreman_id = auth.uid())
- 👁️ ADMIN & OFFICE: Alle dagstaten bekijken (SELECT)
- ✏️ ADMIN & OFFICE: Status van dagstaten wijzigen (UPDATE)

**Relaties:**
- N:1 → locations
- N:1 → auth.users (foreman)
- 1:N → timesheet_entries
- 1:N → machine_usage

---

##### **timesheet_entries** (Dagstaat regels - Uren)

**Doel:** Detail regels voor gewerkte uren per medewerker in een dagstaat

```sql
CREATE TABLE public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  staff_id UUID NOT NULL,
  function_id UUID NOT NULL,
  hours_decimal DECIMAL(5,2) NOT NULL CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
  break_minutes INTEGER DEFAULT 0,
  notes TEXT,

  -- Overtime support
  overtime_enabled BOOLEAN DEFAULT false,
  overtime_day public.day_of_week,
  overtime_hours DECIMAL(5,2) CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24)),

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| timesheet_id | UUID | FK → timesheets(id) CASCADE | Verwijzing naar dagstaat |
| staff_id | UUID | FK → staff(id) CASCADE | Verwijzing naar medewerker |
| function_id | UUID | FK → functions(id) SET NULL | Verwijzing naar functie |
| hours_decimal | DECIMAL(5,2) | NOT NULL CHECK (0-24) | Aantal uren gewerkt |
| break_minutes | INTEGER | DEFAULT 0 | Pauze in minuten |
| notes | TEXT | | Opmerkingen |
| **overtime_enabled** | **BOOLEAN** | **DEFAULT false** | **Of er overuren zijn** |
| **overtime_day** | **day_of_week** | | **Dag van de overuren** |
| **overtime_hours** | **DECIMAL(5,2)** | **CHECK (0-24 or NULL)** | **Aantal overuren** |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- timesheet_id → timesheets(id) ON DELETE CASCADE
- staff_id → staff(id) ON DELETE CASCADE
- function_id → functions(id) ON DELETE SET NULL

**Delete Behavior:**
- Als dagstaat verwijderd → entries ook verwijderd
- Als medewerker verwijderd → entries ook verwijderd
- Als functie verwijderd → function_id wordt NULL, entry blijft bestaan

**Check Constraints:**
- hours_decimal: 0-24 uur
- overtime_hours: 0-24 uur of NULL

**Indexes:** PRIMARY KEY (id)
**Triggers:** update_timesheet_entries_updated_at

**Overuren Percentages:**
| Dag | Percentage |
|-----|------------|
| Ma-Vr (MONDAY-FRIDAY) | +25% |
| Zaterdag (SATURDAY) | +50% |
| Zondag (SUNDAY) | +100% |

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over entries van eigen dagstaten (via EXISTS check)
- 👁️ ADMIN & OFFICE: Alle entries bekijken (SELECT)

**Database Comments:**
```sql
COMMENT ON COLUMN public.timesheet_entries.overtime_day IS
  'Day of week for overtime calculation: Monday-Friday = +25%, Saturday = +50%, Sunday = +100%';
```

---

##### **machine_usage** (Machinegebruik)

**Doel:** Registratie van machine gebruik per dagstaat

```sql
CREATE TABLE public.machine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  machine_id UUID NOT NULL,
  qty_hours DECIMAL(5,2),
  qty_days DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Kolommen:**

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| timesheet_id | UUID | FK → timesheets(id) CASCADE | Verwijzing naar dagstaat |
| machine_id | UUID | FK → machines(id) CASCADE | Verwijzing naar machine |
| qty_hours | DECIMAL(5,2) | | Aantal uren |
| qty_days | DECIMAL(5,2) | | Aantal dagen |
| notes | TEXT | | Opmerkingen |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Foreign Keys:**
- timesheet_id → timesheets(id) ON DELETE CASCADE
- machine_id → machines(id) ON DELETE CASCADE

**Delete Behavior:**
- Als dagstaat verwijderd → machine usage ook verwijderd
- Als machine verwijderd → machine usage ook verwijderd

**Indexes:** PRIMARY KEY (id)
**Triggers:** update_machine_usage_updated_at

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over machine usage van eigen dagstaten (via EXISTS check)
- 👁️ ADMIN & OFFICE: Alle machine usage bekijken (SELECT)

**Gebruik:**
- Afrekening op qty_hours OF qty_days (afhankelijk van machine.unit)
- Beide velden kunnen gevuld zijn voor rapportage

---

### 3. DATABASE FUNCTIES (3 stuks)

#### **has_role(_user_id UUID, _role app_role) → BOOLEAN**

**Doel:** Controleert of een gebruiker een specifieke rol heeft

```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
```

**Type:** SQL Function
**Stability:** STABLE (geen database wijzigingen)
**Security:** DEFINER (draait met verhoogde rechten)
**Search Path:** public (voor veiligheid)

**Parameters:**
- `_user_id` (UUID): ID van de gebruiker
- `_role` (app_role): Rol om te controleren

**Returns:** BOOLEAN (true als gebruiker rol heeft)

**Gebruik in SQL:**
```sql
SELECT public.has_role(auth.uid(), 'ADMIN');
```

**Gebruik in RLS Policies:**
```sql
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
```

**Gebruikt in:** 24 RLS policies

---

#### **get_user_roles(_user_id UUID) → SETOF app_role**

**Doel:** Haalt alle rollen van een gebruiker op

```sql
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id UUID)
RETURNS SETOF public.app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id
$$;
```

**Type:** SQL Function
**Stability:** STABLE
**Security:** DEFINER
**Returns:** Set van app_role waarden

**Parameters:**
- `_user_id` (UUID): ID van de gebruiker

**Gebruik:**
```sql
SELECT * FROM public.get_user_roles(auth.uid());
```

**Voorbeeld output:**
```
 get_user_roles
----------------
 FOREMAN
 ADMIN
```

---

#### **get_all_active_staff() → TABLE**

**Doel:** RPC functie voor frontend om alle actieve medewerkers op te halen

```sql
CREATE OR REPLACE FUNCTION public.get_all_active_staff()
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  active BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, full_name, email, phone, active
  FROM public.staff
  WHERE active = true
  ORDER BY full_name;
$$;
```

**Type:** SQL Function (RPC)
**Stability:** STABLE
**Security:** DEFINER
**Returns:** TABLE met staff velden

**Gebruik (JavaScript):**
```javascript
const { data, error } = await supabase.rpc('get_all_active_staff');

// data is array van:
// [
//   { id: '...', full_name: 'Jan de Vries', email: '...', phone: '...', active: true },
//   { id: '...', full_name: 'Piet Jansen', email: '...', phone: '...', active: true },
//   ...
// ]
```

**Security:**
- Accessible voor alle authenticated users
- RLS policies worden NIET toegepast (SECURITY DEFINER)
- Haalt alleen actieve medewerkers op

---

### 4. TRIGGERS (12 stuks)

#### **A. Updated_at Triggers (10 stuks)**

**Doel:** Automatisch `updated_at` veld updaten bij elke wijziging

**Trigger Functie:**
```sql
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
```

**Timing:** BEFORE UPDATE
**Type:** FOR EACH ROW
**Effect:** Zet updated_at naar huidige timestamp

**Triggers:**

1. **update_clients_updated_at**
   - Tabel: clients
   - Event: BEFORE UPDATE

2. **update_projects_updated_at**
   - Tabel: projects
   - Event: BEFORE UPDATE

3. **update_locations_updated_at**
   - Tabel: locations
   - Event: BEFORE UPDATE

4. **update_profiles_updated_at**
   - Tabel: profiles
   - Event: BEFORE UPDATE

5. **update_staff_updated_at**
   - Tabel: staff
   - Event: BEFORE UPDATE

6. **update_machines_updated_at**
   - Tabel: machines
   - Event: BEFORE UPDATE

7. **update_rate_cards_updated_at**
   - Tabel: rate_cards
   - Event: BEFORE UPDATE

8. **update_timesheets_updated_at**
   - Tabel: timesheets
   - Event: BEFORE UPDATE

9. **update_timesheet_entries_updated_at**
   - Tabel: timesheet_entries
   - Event: BEFORE UPDATE

10. **update_machine_usage_updated_at**
    - Tabel: machine_usage
    - Event: BEFORE UPDATE

**Gebruik:**
```sql
UPDATE clients SET name = 'Nieuwe Naam' WHERE id = '...';
-- updated_at wordt automatisch gezet naar now()
```

---

#### **B. Auth Trigger**

**Trigger:** `on_auth_user_created`

**Doel:** Automatisch profiel aanmaken bij nieuwe gebruiker registratie

**Trigger Functie:**
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NEW.email
  );
  RETURN NEW;
END;
$$;
```

**Trigger Definition:**
```sql
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**Timing:** AFTER INSERT ON auth.users
**Type:** FOR EACH ROW
**Security:** DEFINER (kan in public.profiles schrijven ondanks RLS)

**Effect:**
1. Nieuwe user registreert via Supabase Auth
2. Trigger fired AFTER INSERT in auth.users
3. Automatisch INSERT in public.profiles met:
   - id = NEW.id (zelfde als auth.users.id)
   - full_name = metadata.full_name of 'User'
   - email = NEW.email

**Registratie Flow:**
```
User Signs Up
  ↓
auth.users INSERT
  ↓
Trigger: on_auth_user_created
  ↓
profiles INSERT (auto-created)
  ↓
User can login
```

**Gebruik in signup:**
```javascript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
  options: {
    data: {
      full_name: 'Jan de Vries'  // Gebruikt in trigger
    }
  }
});
```

---

### 5. ROW LEVEL SECURITY (RLS) POLICIES (24 stuks)

#### **RLS Overzicht per Tabel**

| Tabel | Policies | ADMIN | OFFICE | FOREMAN | CLIENT |
|-------|----------|-------|--------|---------|--------|
| clients | 2 | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| projects | 2 | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| locations | 2 | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| user_roles | 2 | ✅ ALL | - | 👁️ Own | - |
| profiles | 3 | 👁️ ALL, ✏️ Own | 👁️ ALL, ✏️ Own | 👁️ ALL, ✏️ Own | - |
| staff | 3 | ✅ ALL | ✅ ALL | 👁️ SELECT, ➕ INSERT | - |
| functions | 2 | ✅ ALL | 👁️ SELECT | 👁️ SELECT | - |
| machines | 2 | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| rate_cards | 1 | ✅ ALL | ✅ ALL | ❌ NONE | - |
| timesheets | 3 | 👁️ SELECT, ✏️ UPDATE | 👁️ SELECT, ✏️ UPDATE | ✅ Own | - |
| timesheet_entries | 2 | 👁️ SELECT | 👁️ SELECT | ✅ Own entries | - |
| machine_usage | 2 | 👁️ SELECT | 👁️ SELECT | ✅ Own usage | - |

**Legenda:**
- ✅ ALL = Volledige controle (SELECT, INSERT, UPDATE, DELETE)
- 👁️ SELECT = Alleen lezen
- ✏️ UPDATE = Alleen wijzigen
- ➕ INSERT = Alleen toevoegen
- ❌ NONE = Geen toegang
- Own = Alleen eigen data

---

#### **A. Clients Policies**

##### 1. "Admin and Office can manage clients"
```sql
CREATE POLICY "Admin and Office can manage clients"
ON public.clients FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```
- **Command:** ALL (SELECT, INSERT, UPDATE, DELETE)
- **Roles:** ADMIN, OFFICE
- **Effect:** Volledige controle over clients

##### 2. "Foreman can view clients"
```sql
CREATE POLICY "Foreman can view clients"
ON public.clients FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```
- **Command:** SELECT
- **Roles:** FOREMAN
- **Effect:** Alleen lezen van clients

---

#### **B. Projects Policies**

##### 3. "Admin and Office can manage projects"
```sql
CREATE POLICY "Admin and Office can manage projects"
ON public.projects FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```
- **Command:** ALL
- **Roles:** ADMIN, OFFICE

##### 4. "Foreman can view projects"
```sql
CREATE POLICY "Foreman can view projects"
ON public.projects FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```
- **Command:** SELECT
- **Roles:** FOREMAN

---

#### **C. Locations Policies**

##### 5. "Admin and Office can manage locations"
```sql
CREATE POLICY "Admin and Office can manage locations"
ON public.locations FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

##### 6. "Foreman can view locations"
```sql
CREATE POLICY "Foreman can view locations"
ON public.locations FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```

---

#### **D. User_roles Policies**

##### 7. "Users can view their own roles"
```sql
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());
```
- **Command:** SELECT
- **Roles:** Alle authenticated users
- **Effect:** Alleen eigen rollen zien

##### 8. "Admin can manage all roles"
```sql
CREATE POLICY "Admin can manage all roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));
```
- **Command:** ALL
- **Roles:** ADMIN
- **Effect:** Volledige controle over alle user rollen

---

#### **E. Profiles Policies**

##### 9. "Users can view all profiles"
```sql
CREATE POLICY "Users can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);
```
- **Command:** SELECT
- **Roles:** Alle authenticated users
- **Effect:** Iedereen kan alle profielen zien

##### 10. "Users can update their own profile"
```sql
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());
```
- **Command:** UPDATE
- **Effect:** Alleen eigen profiel wijzigen

##### 11. "Users can insert their own profile"
```sql
CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());
```
- **Command:** INSERT
- **Effect:** Alleen eigen profiel aanmaken (meestal via trigger)

---

#### **F. Staff Policies**

##### 12. "Admin and Office can manage staff"
```sql
CREATE POLICY "Admin and Office can manage staff"
ON public.staff FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

##### 13. "Foreman can view staff"
```sql
CREATE POLICY "Foreman can view staff"
ON public.staff FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```

##### 14. "Foreman can insert staff"
```sql
CREATE POLICY "Foreman can insert staff"
ON public.staff FOR INSERT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'))
WITH CHECK (public.has_role(auth.uid(), 'FOREMAN'));
```
- **Command:** INSERT
- **Roles:** FOREMAN
- **Effect:** Voorman kan nieuwe medewerkers toevoegen

---

#### **G. Functions Policies**

##### 15. "Everyone can view functions"
```sql
CREATE POLICY "Everyone can view functions"
ON public.functions FOR SELECT
TO authenticated
USING (true);
```
- **Roles:** Alle authenticated users

##### 16. "Admin can manage functions"
```sql
CREATE POLICY "Admin can manage functions"
ON public.functions FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));
```
- **Roles:** ADMIN

---

#### **H. Machines Policies**

##### 17. "Admin and Office can manage machines"
```sql
CREATE POLICY "Admin and Office can manage machines"
ON public.machines FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

##### 18. "Foreman can view machines"
```sql
CREATE POLICY "Foreman can view machines"
ON public.machines FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```

---

#### **I. Rate_cards Policies**

##### 19. "Admin and Office can manage rate cards"
```sql
CREATE POLICY "Admin and Office can manage rate cards"
ON public.rate_cards FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```
- **Roles:** ADMIN, OFFICE
- **⚠️ BELANGRIJK:** FOREMAN heeft GEEN toegang tot tarieven (vertrouwelijk)

---

#### **J. Timesheets Policies**

##### 20. "Foreman can manage their own timesheets"
```sql
CREATE POLICY "Foreman can manage their own timesheets"
ON public.timesheets FOR ALL
TO authenticated
USING (foreman_id = auth.uid())
WITH CHECK (foreman_id = auth.uid());
```
- **Command:** ALL
- **Roles:** FOREMAN
- **Effect:** Volledige controle over eigen dagstaten

##### 21. "Admin and Office can view all timesheets"
```sql
CREATE POLICY "Admin and Office can view all timesheets"
ON public.timesheets FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```
- **Command:** SELECT
- **Effect:** Alle dagstaten bekijken

##### 22. "Admin and Office can update timesheet status"
```sql
CREATE POLICY "Admin and Office can update timesheet status"
ON public.timesheets FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```
- **Command:** UPDATE
- **Effect:** Status wijzigen (LOCKED maken)

---

#### **K. Timesheet_entries Policies**

##### 23. "Foreman can manage entries for their timesheets"
```sql
CREATE POLICY "Foreman can manage entries for their timesheets"
ON public.timesheet_entries FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);
```
- **Command:** ALL
- **Effect:** Volledige controle over entries van eigen dagstaten
- **Via:** EXISTS check op timesheets.foreman_id

##### 24. "Admin and Office can view all entries"
```sql
CREATE POLICY "Admin and Office can view all entries"
ON public.timesheet_entries FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

---

#### **L. Machine_usage Policies**

##### 25. "Foreman can manage machine usage for their timesheets"
```sql
CREATE POLICY "Foreman can manage machine usage for their timesheets"
ON public.machine_usage FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);
```

##### 26. "Admin and Office can view all machine usage"
```sql
CREATE POLICY "Admin and Office can view all machine usage"
ON public.machine_usage FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

---

## 🔗 DATABASE RELATIES & DEPENDENCIES

### Dependency Hiërarchie

```
Level 1: auth.users (Supabase Auth)
         ├─> profiles (1:1, CASCADE)
         ├─> user_roles (1:N, CASCADE)
         ├─> timesheets.foreman_id (1:N, SET NULL)
         └─> staff.user_id (1:N, SET NULL)

Level 2: clients
         └─> projects (1:N, CASCADE)

Level 3: projects
         └─> locations (1:N, CASCADE)

Level 4: locations
         └─> timesheets (1:N, CASCADE)

Level 5: timesheets
         ├─> timesheet_entries (1:N, CASCADE)
         └─> machine_usage (1:N, CASCADE)

Parallel: functions
          ├─> rate_cards.function_id (1:N, CASCADE)
          └─> timesheet_entries.function_id (1:N, SET NULL)

Parallel: machines
          ├─> rate_cards.machine_id (1:N, CASCADE)
          └─> machine_usage.machine_id (1:N, CASCADE)

Parallel: staff
          └─> timesheet_entries.staff_id (1:N, CASCADE)
```

### DELETE Behavior Samenvatting

#### **ON DELETE CASCADE** (10 foreign keys)
Betekenis: Als parent verwijderd → child ook verwijderd

1. **projects.client_id** → clients(id)
   - Client verwijderd → Projecten ook verwijderd

2. **locations.project_id** → projects(id)
   - Project verwijderd → Locaties ook verwijderd

3. **user_roles.user_id** → auth.users(id)
   - User verwijderd → Rollen ook verwijderd

4. **profiles.id** → auth.users(id)
   - User verwijderd → Profiel ook verwijderd

5. **rate_cards.function_id** → functions(id)
   - Functie verwijderd → Tariefkaarten ook verwijderd

6. **rate_cards.machine_id** → machines(id)
   - Machine verwijderd → Tariefkaarten ook verwijderd

7. **timesheets.location_id** → locations(id)
   - Locatie verwijderd → Dagstaten ook verwijderd

8. **timesheet_entries.timesheet_id** → timesheets(id)
   - Dagstaat verwijderd → Entries ook verwijderd

9. **timesheet_entries.staff_id** → staff(id)
   - Medewerker verwijderd → Entries ook verwijderd

10. **machine_usage.timesheet_id** → timesheets(id)
    - Dagstaat verwijderd → Machine usage ook verwijderd

11. **machine_usage.machine_id** → machines(id)
    - Machine verwijderd → Machine usage ook verwijderd

#### **ON DELETE SET NULL** (3 foreign keys)
Betekenis: Als parent verwijderd → foreign key wordt NULL, row blijft bestaan

1. **staff.user_id** → auth.users(id)
   - User verwijderd → user_id = NULL, staff blijft bestaan
   - Externe medewerkers zonder user account

2. **timesheets.foreman_id** → auth.users(id)
   - Voorman (user) verwijderd → foreman_id = NULL, dagstaat blijft bestaan
   - Historische data behouden

3. **timesheet_entries.function_id** → functions(id)
   - Functie verwijderd → function_id = NULL, entry blijft bestaan
   - Historische data behouden

### Relatie Diagram

```
┌─────────────┐
│   clients   │
└──────┬──────┘
       │ 1:N
       ▼
┌─────────────┐
│  projects   │
└──────┬──────┘
       │ 1:N
       ▼
┌─────────────┐      ┌──────────────┐
│  locations  │◄─────┤  timesheets  │◄───┐
└─────────────┘  N:1 └──────┬───────┘    │
                            │ 1:N        │ N:1
                 ┌──────────┴──────────┐ │
                 │                     │ │
                 ▼                     ▼ │
        ┌──────────────────┐  ┌───────────────┐
        │ timesheet_entries│  │ machine_usage │
        └─────────┬────────┘  └───────┬───────┘
                  │ N:1           N:1 │
                  ▼                   ▼
            ┌──────────┐        ┌──────────┐
            │  staff   │        │ machines │
            └──────┬───┘        └────┬─────┘
                   │ N:1             │
                   ▼                 │ 1:N
            ┌────────────┐           │
            │ functions  │◄──────────┘
            └────────────┘

┌──────────────┐
│  auth.users  │◄──── Supabase Auth
└──────┬───────┘
       │ 1:1, 1:N
       ├─────────────────┐
       ▼                 ▼
┌──────────────┐   ┌──────────────┐
│   profiles   │   │  user_roles  │
└──────────────┘   └──────────────┘
```

---

## 🚀 DATABASE OPNIEUW OPBOUWEN - WORKFLOWS

### **OPTIE 1: Volledige Rebuild via SQL Editor** ⭐ AANBEVOLEN

**Bestand:** `DATABASE-COMPLETE-REBUILD.sql` (589 regels)

**Geschikt voor:**
- ✅ Nieuwe/lege database
- ✅ Complete rebuild gewenst
- ✅ Alle data mag weg

**Stappen:**

```
1. Open Supabase Dashboard
   → https://supabase.com/dashboard

2. Login en selecteer project

3. Ga naar SQL Editor
   → Links in menu: "SQL Editor"

4. Open lokaal bestand:
   → DATABASE-COMPLETE-REBUILD.sql

5. Kopieer VOLLEDIGE inhoud
   → Ctrl+A, Ctrl+C

6. Plak in SQL Editor
   → Ctrl+V

7. Klik RUN
   → Groene knop rechtsonder

8. Wacht op voltooiing
   → ~30 seconden

9. Controleer output
   → Moet "Database setup complete!" tonen
   → Check aantal tabellen

10. ✅ KLAAR!
```

**Wat gebeurt er:**

```sql
Stap 1: ENUM types (6)
        - app_role
        - function_code
        - machine_unit
        - rate_scope
        - timesheet_status
        - day_of_week

Stap 2: Tabellen (12)
        - clients
        - projects
        - locations
        - user_roles
        - profiles
        - staff
        - functions
        - machines
        - rate_cards
        - timesheets
        - timesheet_entries
        - machine_usage

Stap 3: Foreign Keys (13)

Stap 4: Comments (4)
        - Overtime documentatie

Stap 5: RLS Enable (12 tabellen)

Stap 6: Security Functies (3)
        - has_role()
        - get_user_roles()
        - get_all_active_staff()

Stap 7: RLS Policies (24)

Stap 8: Triggers (12)
        - 10x updated_at triggers
        - 1x on_auth_user_created
        - 1x update_updated_at_column function

Stap 9: Default Data
        - 4 functions (VOORMAN, MACHINIST, etc.)
```

**Tijdsduur:** ~30 seconden
**Data verlies:** ✅ JA - ALLES wordt verwijderd!
**Veiligheid:** Hoog (voor lege database)

---

### **OPTIE 2: Veilige Rebuild (Behoudt Master Data)**

**Bestand:** Zie `DATABASE-REBUILD-INSTRUCTIONS.md` → "VEILIG ALTERNATIEF"

**Geschikt voor:**
- ✅ Database met bestaande master data
- ✅ Alleen timesheets problematisch
- ✅ Clients, projects, staff behouden

**Wat behouden blijft:**
- ✅ clients
- ✅ projects
- ✅ locations
- ✅ staff
- ✅ machines
- ✅ functions
- ✅ rate_cards
- ✅ user_roles
- ✅ profiles

**Wat verloren gaat:**
- ❌ timesheets
- ❌ timesheet_entries
- ❌ machine_usage

**Script (in SQL Editor):**

```sql
-- STAP 1: Verwijder problematische tabellen
DROP TABLE IF EXISTS public.machine_usage CASCADE;
DROP TABLE IF EXISTS public.timesheet_entries CASCADE;
DROP TABLE IF EXISTS public.timesheets CASCADE;

-- STAP 2: Hermaak timesheets (ZONDER unique constraint)
CREATE TABLE public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  location_id UUID NOT NULL,
  foreman_id UUID NOT NULL,
  status public.timesheet_status DEFAULT 'DRAFT',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ
  -- NOTE: Geen UNIQUE(date, location_id) constraint!
);

-- STAP 3: Hermaak timesheet_entries (met overtime)
CREATE TABLE public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  staff_id UUID NOT NULL,
  function_id UUID NOT NULL,
  hours_decimal DECIMAL(5,2) NOT NULL CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
  break_minutes INTEGER DEFAULT 0,
  notes TEXT,
  overtime_enabled BOOLEAN DEFAULT false,
  overtime_day public.day_of_week,
  overtime_hours DECIMAL(5,2) CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24)),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- STAP 4: Hermaak machine_usage
CREATE TABLE public.machine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  machine_id UUID NOT NULL,
  qty_hours DECIMAL(5,2),
  qty_days DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- STAP 5: Foreign keys
ALTER TABLE public.timesheets
  ADD CONSTRAINT timesheets_location_id_fkey
  FOREIGN KEY (location_id) REFERENCES public.locations(id) ON DELETE CASCADE;

ALTER TABLE public.timesheets
  ADD CONSTRAINT timesheets_foreman_id_fkey
  FOREIGN KEY (foreman_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_timesheet_id_fkey
  FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id) ON DELETE CASCADE;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_function_id_fkey
  FOREIGN KEY (function_id) REFERENCES public.functions(id) ON DELETE SET NULL;

ALTER TABLE public.machine_usage
  ADD CONSTRAINT machine_usage_timesheet_id_fkey
  FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id) ON DELETE CASCADE;

ALTER TABLE public.machine_usage
  ADD CONSTRAINT machine_usage_machine_id_fkey
  FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE CASCADE;

-- STAP 6: RLS policies
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Foreman can manage their own timesheets"
ON public.timesheets FOR ALL TO authenticated
USING (foreman_id = auth.uid())
WITH CHECK (foreman_id = auth.uid());

CREATE POLICY "Admin and Office can view all timesheets"
ON public.timesheets FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Admin and Office can update timesheet status"
ON public.timesheets FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can manage entries for their timesheets"
ON public.timesheet_entries FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all entries"
ON public.timesheet_entries FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can manage machine usage for their timesheets"
ON public.machine_usage FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all machine usage"
ON public.machine_usage FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- STAP 7: Triggers
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON public.timesheet_entries
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_machine_usage_updated_at BEFORE UPDATE ON public.machine_usage
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ✅ KLAAR!
```

**Tijdsduur:** ~10 seconden
**Data verlies:** Gedeeltelijk (alleen timesheets)
**Veiligheid:** Hoog (master data blijft behouden)

---

### **OPTIE 3: Via Supabase CLI** ⚠️ GEVAARLIJK

**⚠️ PROJECT ID MISMATCH GEDETECTEERD:**
- `.env`: pwdoejfodjommxskqvsn
- `config.toml`: jhplvrweyvwymaygtpgd
- **Deze komen NIET overeen!**

**Fix eerst:**

```bash
# 1. Navigeer naar project directory
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp"

# 2. Check beschikbare projects
supabase projects list

# 3. Link naar correct project
supabase link --project-ref pwdoejfodjommxskqvsn

# 4. Verify link
supabase status

# 5. Reset database (VERWIJDERT ALLE DATA!)
supabase db reset --linked

# 6. Push migrations
supabase db push
```

**Voordelen:**
- ⚡ Sneller dan handmatig
- 🔄 Automatische migratie management
- 📦 Inclusief seeds (indien aanwezig)

**Nadelen:**
- ⚠️ GEVAARLIJK als project ID verkeerd is
- 🗑️ Verwijdert ALLE data zonder bevestiging
- ❌ Moeilijk te stoppen als iets misgaat
- 💻 Vereist Supabase CLI geïnstalleerd

**Gebruik alleen als:**
- Je weet ZEKER dat project ID correct is
- Je een backup hebt
- Je bekend bent met Supabase CLI

---

### **OPTIE 4: Safe Setup Script** (Voor updates)

**Bestand:** `safe-database-setup.sql`

**Geschikt voor:**
- ✅ Updates zonder data verlies
- ✅ Toevoegen van nieuwe objecten
- ✅ Idempotent (kan veilig opnieuw draaien)

**Kenmerken:**
```sql
-- Gebruikt DO blocks met exception handling
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT');
EXCEPTION
    WHEN duplicate_object THEN null;  -- Skip if exists
END $$;

-- Gebruikt CREATE IF NOT EXISTS
CREATE TABLE IF NOT EXISTS public.clients (...);

-- Gebruikt ON CONFLICT voor data
INSERT INTO public.functions (code, label, description)
VALUES ('VOORMAN', 'Voorman', 'Leiding geven')
ON CONFLICT (code) DO NOTHING;
```

**Voordeel:** Kan veilig opnieuw draaien zonder errors

---

## 📋 BENODIGDE SUPABASE FEATURES & CONFIGURATIE

### **1. Supabase Project Setup**

```yaml
Project Type: Postgres Database
Region: eu-west-1 (of dichtstbijzijnde voor latency)
Plan: Free tier (voldoende voor MVP)

Database:
  Postgres versie: 15+
  Extensions:
    - uuid-ossp (auto-enabled)
    - pgcrypto (optioneel voor encryption)
```

**Project aanmaken:**
1. Ga naar https://supabase.com/dashboard
2. Klik "New Project"
3. Vul in:
   - Name: VoormanApp
   - Database Password: [sterk wachtwoord]
   - Region: Europe West
   - Plan: Free
4. Wacht ~2 minuten op provisioning
5. Project is klaar!

---

### **2. Supabase Auth Configuratie**

**Auth Providers:**
```yaml
Email/Password:
  Enabled: ✅ JA
  Confirm email: Volgens omgeving
  - Development: Uitgeschakeld voor testen
  - Production: Ingeschakeld

Social Providers:
  Google: ❌ Niet nodig
  GitHub: ❌ Niet nodig

Advanced:
  User signup: Enabled
  JWT expiry: 3600 (1 uur)
```

**Email Templates:**
- Confirmation email
- Password reset
- Magic link (optioneel)

**User Metadata Schema:**
```json
{
  "full_name": "Jan de Vries"
}
```

**Configuratie Locatie:**
```
Dashboard → Authentication → Providers → Email
```

---

### **3. API Keys & Environment Variables**

**Verkrijg API Keys:**
```
Dashboard → Settings → API
```

**Vereiste Keys:**
```bash
# .env bestand
VITE_SUPABASE_URL=https://pwdoejfodjommxskqvsn.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Service Role Key (ALLEEN voor backend!)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**⚠️ BELANGRIJK:**
- ANON key = Public (mag in frontend)
- SERVICE_ROLE key = Secret (NOOIT in frontend!)

---

### **4. Row Level Security (RLS) Verificatie**

**Check RLS Status:**
```sql
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

**Verwacht:**
```
 schemaname |     tablename      | rowsecurity
------------+--------------------+-------------
 public     | clients            | t
 public     | functions          | t
 public     | locations          | t
 public     | machine_usage      | t
 public     | machines           | t
 public     | profiles           | t
 public     | projects           | t
 public     | rate_cards         | t
 public     | staff              | t
 public     | timesheet_entries  | t
 public     | timesheets         | t
 public     | user_roles         | t
```

Alle tabellen: `rowsecurity = t` (true)

---

**Check Policies:**
```sql
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

**Verwacht:** 24 policies totaal

---

### **5. Database Extensions**

**Vereiste Extensions:**
```sql
-- Check geïnstalleerde extensions
SELECT * FROM pg_extension;
```

**Standaard aanwezig:**
- `uuid-ossp` - Voor UUID generation
- `pgcrypto` - Voor encryption (optioneel)
- `pgjwt` - Voor JWT handling (auto-enabled door Supabase)

**Activeren indien nodig:**
```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
```

---

### **6. Realtime Configuratie** (Optioneel)

**Voor Live Updates:**

```yaml
Recommended Tables:
  - timesheets
  - timesheet_entries
  - machine_usage

Configuration:
  Dashboard → Database → Replication

Enable per table:
  ✅ timesheets
  ✅ timesheet_entries
  ✅ machine_usage
```

**Frontend Gebruik:**
```javascript
const subscription = supabase
  .channel('timesheets')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'timesheets'
  }, (payload) => {
    console.log('Change received!', payload)
  })
  .subscribe()
```

**⚠️ Let op:** RLS policies blijven van kracht bij Realtime

---

### **7. Storage Configuration** (Toekomstig)

**Voor Document Uploads:**

```yaml
Buckets:
  - timesheet-pdfs (private)
  - zzp-invoices (private)
  - documents (private)

RLS:
  Enable RLS op alle buckets

Policies:
  - FOREMAN: Upload/view eigen documenten
  - ADMIN/OFFICE: View alle documenten
```

**Nog niet geïmplementeerd in huidige versie**

---

### **8. Database Backups**

**Configuratie:**
```
Dashboard → Database → Backups
```

**Aanbevolen:**
- Point-in-time Recovery: Enabled (paid plans)
- Manual Backups: Voor elke rebuild
- Backup Schedule: Dagelijks 3:00 AM

**Backup maken:**
```
Dashboard → Database → Backups → "Create Backup"
```

---

## ⚠️ KRITIEKE AANDACHTSPUNTEN

### 1. **GEEN UNIQUE Constraint op Timesheets**

**❌ VERKEERD (oude versie):**
```sql
CREATE TABLE timesheets (
  ...
  UNIQUE(date, location_id)  -- NIET DOEN!
);
```

**✅ CORRECT (huidige versie):**
```sql
CREATE TABLE timesheets (
  ...
  -- Geen UNIQUE constraint
);

COMMENT ON TABLE public.timesheets IS
  'NO unique constraint on (date, location_id) - multiple timesheets per day/location allowed';
```

**Reden:**
- Meerdere dagstaten per dag/locatie moeten mogelijk zijn
- SUBMITTED dagstaten moeten bewerkbaar blijven
- Voorman kan correcties maken na indienen

**Effect als constraint aanwezig:**
```
Error: duplicate key value violates unique constraint "timesheets_date_location_id_key"
```

**Verificatie:**
```sql
SELECT
  conname,
  contype,
  pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.timesheets'::regclass
  AND contype = 'u';  -- UNIQUE constraints

-- Verwacht: GEEN resultaten (alleen PRIMARY KEY)
```

---

### 2. **ZZP Veld is TEXT, niet BOOLEAN**

**❌ VERKEERD:**
```sql
zzp BOOLEAN DEFAULT false
```

**✅ CORRECT:**
```sql
zzp TEXT  -- 'true' of 'false' als string
```

**Reden:**
- Compatibility met bestaande data
- Flexibiliteit voor toekomstige waarden
- Historische keuze in data model

**Gebruik in code:**
```typescript
// Check ZZP status
if (staff.zzp === 'true') {
  // ZZP medewerker
  console.log(staff.zzp_company_name);
} else {
  // Reguliere medewerker
  console.log(staff.employee_number);
}
```

**Migratie van BOOLEAN naar TEXT:**
```sql
-- Als je oude data hebt met BOOLEAN
UPDATE staff
SET zzp = CASE
  WHEN zzp_old::boolean = true THEN 'true'
  ELSE 'false'
END;
```

---

### 3. **Foreman kan Medewerkers Toevoegen**

**Policy:**
```sql
CREATE POLICY "Foreman can insert staff"
ON public.staff FOR INSERT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'))
WITH CHECK (public.has_role(auth.uid(), 'FOREMAN'));
```

**Reden:**
- Voorman moet op locatie medewerkers kunnen toevoegen
- Bijvoorbeeld bij inzet van nieuwe ZZP'er
- Vereenvoudigt workflow

**Gebruik in frontend:**
```typescript
// Voorman voegt nieuwe medewerker toe
const { data, error } = await supabase
  .from('staff')
  .insert({
    full_name: 'Nieuwe Medewerker',
    email: 'nieuw@example.com',
    active: true,
    zzp: 'false'
  });
```

---

### 4. **Tarieven zijn Vertrouwelijk**

**Policy:**
```sql
-- ALLEEN deze policy op rate_cards
CREATE POLICY "Admin and Office can manage rate cards"
ON public.rate_cards FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));
```

**❌ FOREMAN heeft GEEN policy → Geen toegang**

**Reden:**
- Tarieven zijn bedrijfsvertrouwelijk
- Voorman hoeft tarieven niet te kennen
- Voorman registreert alleen uren en functies

**Effect:**
```typescript
// Als FOREMAN
const { data, error } = await supabase
  .from('rate_cards')
  .select('*');

// Result: data = [] (lege array, geen error!)
// RLS filtert resultaten, gooit geen error
```

---

### 5. **CASCADE vs SET NULL Delete Behavior**

**CASCADE (verwijdert child data):**
```sql
timesheets.location_id → locations(id) ON DELETE CASCADE
timesheet_entries.timesheet_id → timesheets(id) ON DELETE CASCADE
```
**Effect:** Locatie verwijderd → Dagstaten ook weg

**SET NULL (behoudt child data):**
```sql
timesheets.foreman_id → auth.users(id) ON DELETE SET NULL
timesheet_entries.function_id → functions(id) ON DELETE SET NULL
```
**Effect:** Voorman verwijderd → Dagstaat blijft, foreman_id = NULL

**Beslissingscriteria:**
- CASCADE: Als child geen waarde heeft zonder parent
- SET NULL: Als child historische data is die behouden moet blijven

**Voorbeelden:**
```sql
-- DELETE cascade chain
DELETE FROM clients WHERE id = 'client-uuid';
  ↓
DELETE FROM projects WHERE client_id = 'client-uuid'
  ↓
DELETE FROM locations WHERE project_id = 'project-uuid'
  ↓
DELETE FROM timesheets WHERE location_id = 'location-uuid'
  ↓
DELETE FROM timesheet_entries WHERE timesheet_id = 'timesheet-uuid'
DELETE FROM machine_usage WHERE timesheet_id = 'timesheet-uuid'

-- SET NULL: data behouden
DELETE FROM auth.users WHERE id = 'foreman-uuid';
  ↓
UPDATE timesheets SET foreman_id = NULL WHERE foreman_id = 'foreman-uuid'
-- Dagstaten blijven bestaan!
```

---

### 6. **SECURITY DEFINER Functions**

**Alle functies zijn SECURITY DEFINER:**
```sql
CREATE OR REPLACE FUNCTION public.has_role(...)
...
SECURITY DEFINER
SET search_path = public
```

**Betekenis:**
- Functie draait met rechten van CREATOR (postgres)
- Niet met rechten van CALLER (user)
- Kan RLS policies negeren

**Waarom:**
- `has_role()` moet user_roles kunnen lezen
- user_roles heeft RLS (users zien alleen eigen rollen)
- SECURITY DEFINER = functie kan alle rollen zien

**Security Measure:**
```sql
SET search_path = public
```
- Voorkomt search_path hijacking
- Zorgt dat functie alleen public schema gebruikt
- Security best practice

**⚠️ BELANGRIJK:**
- Wees voorzichtig met SECURITY DEFINER
- Valideer altijd input parameters
- Gebruik SET search_path

---

### 7. **SUBMITTED Dagstaten zijn Bewerkbaar**

**Geen trigger of policy die wijzigingen blokkeert!**

**Oude versie had mogelijk:**
```sql
-- NIET in huidige versie!
CREATE FUNCTION enforce_timesheet_lock()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'SUBMITTED' THEN
    RAISE EXCEPTION 'Cannot modify submitted timesheet';
  END IF;
  RETURN NEW;
END;
$$;
```

**Huidige versie:**
- GEEN enforce trigger
- SUBMITTED dagstaten kunnen gewijzigd worden
- Alleen LOCKED status zou beschermd moeten worden (functionaliteit nog niet geïmplementeerd)

**Workflow:**
```
DRAFT → SUBMITTED → (bewerkbaar) → LOCKED (future)
```

---

## 🧪 VALIDATIE NA REBUILD

### **Test Scenario 1: Nieuwe Dagstaat Maken**

**Doel:** Verificatie van basis dagstaat functionaliteit

**Stappen:**
1. Login als FOREMAN gebruiker
2. Navigeer naar dagstaten overzicht
3. Klik "Nieuwe Dagstaat"
4. Selecteer:
   - Datum: Vandaag
   - Locatie: Test Locatie A
5. Voeg medewerkers toe:
   - Medewerker 1: 8 uren, functie GRONDWERKER
   - Medewerker 2: 7.5 uren, functie MACHINIST
6. Voeg machine toe:
   - Kraan: 4 uren
7. Klik "Indienen"
8. Status wordt SUBMITTED

**✅ Verwacht resultaat:**
- Dagstaat succesvol aangemaakt
- Status = SUBMITTED
- submitted_at timestamp gevuld
- Entries zichtbaar in overzicht

**❌ Als dit faalt:**
- Check RLS policies op timesheets
- Verify foreman_id = auth.uid()
- Check foreign keys naar staff en functions

**SQL Verificatie:**
```sql
-- Check dagstaat
SELECT * FROM timesheets
WHERE foreman_id = auth.uid()
ORDER BY created_at DESC LIMIT 1;

-- Check entries
SELECT te.*, s.full_name, f.label
FROM timesheet_entries te
JOIN staff s ON te.staff_id = s.id
JOIN functions f ON te.function_id = f.id
WHERE te.timesheet_id = '[timesheet-id from above]';
```

---

### **Test Scenario 2: SUBMITTED Dagstaat Bewerken**

**Doel:** Verificatie dat SUBMITTED dagstaten bewerkbaar zijn (GEEN unique constraint)

**Stappen:**
1. Open dagstaat met status SUBMITTED
2. Klik "Bewerken"
3. Voeg extra medewerker toe:
   - Medewerker 3: 8 uren, functie STRATENMAKER
4. Wijzig bestaande entry:
   - Medewerker 1: 8 → 7.5 uren
5. Klik "Opslaan" / "Opnieuw Indienen"

**✅ Verwacht resultaat:**
- Wijzigingen succesvol opgeslagen
- Geen error over "timesheet is submitted"
- updated_at timestamp gewijzigd

**❌ Als dit faalt:**
- Check of er GEEN enforce_timesheet_lock trigger is
- Verify RLS policy staat UPDATE toe voor eigen dagstaten

**SQL Verificatie:**
```sql
-- Check laatste update timestamp
SELECT
  id,
  status,
  submitted_at,
  updated_at,
  updated_at > submitted_at as "modified_after_submit"
FROM timesheets
WHERE id = '[timesheet-id]';

-- Verwacht: modified_after_submit = true
```

---

### **Test Scenario 3: Meerdere Dagstaten per Dag**

**Doel:** Verificatie GEEN UNIQUE constraint op (date, location_id)

**Stappen:**
1. Maak dagstaat voor datum X, locatie Y
2. Voeg medewerker toe en dien in
3. Status = SUBMITTED
4. Maak NOGMAALS dagstaat voor datum X, locatie Y
5. Voeg andere medewerker toe en dien in

**✅ Verwacht resultaat:**
- Beide dagstaten succesvol aangemaakt
- Geen "duplicate key" error
- Beide zichtbaar in overzicht voor zelfde datum

**❌ Als dit faalt:**
- UNIQUE constraint aanwezig op timesheets
- Run OPTIE 2 rebuild (veilige rebuild)

**SQL Verificatie:**
```sql
-- Check constraint
SELECT
  conname,
  pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'public.timesheets'::regclass
  AND contype = 'u';

-- Verwacht: Alleen PRIMARY KEY, GEEN (date, location_id)

-- Check meerdere dagstaten
SELECT
  date,
  location_id,
  COUNT(*) as count
FROM timesheets
GROUP BY date, location_id
HAVING COUNT(*) > 1;

-- Als resultaten: meerdere dagstaten per dag/locatie werkt!
```

---

### **Test Scenario 4: RLS Policy Verificatie**

**Doel:** Verificatie role-based access control

**Test als FOREMAN:**
```sql
-- Kan eigen dagstaten zien
SELECT * FROM timesheets WHERE foreman_id = auth.uid();
-- Verwacht: Eigen dagstaten

-- Kan NIET andere dagstaten zien
SELECT * FROM timesheets WHERE foreman_id != auth.uid();
-- Verwacht: Leeg resultaat (RLS filtert)

-- Kan clients zien (read-only)
SELECT * FROM clients;
-- Verwacht: Alle clients

-- Kan NIET tarieven zien
SELECT * FROM rate_cards;
-- Verwacht: Leeg resultaat (geen toegang)
```

**Test als ADMIN:**
```sql
-- Kan ALLE dagstaten zien
SELECT * FROM timesheets;
-- Verwacht: Alle dagstaten van alle voormannen

-- Kan tarieven zien
SELECT * FROM rate_cards;
-- Verwacht: Alle tariefkaarten

-- Kan user_roles beheren
SELECT * FROM user_roles;
-- Verwacht: Alle rollen van alle users
```

**Test als OFFICE:**
```sql
-- Kan alle dagstaten zien
SELECT * FROM timesheets;
-- Verwacht: Alle dagstaten

-- Kan tarieven beheren
INSERT INTO rate_cards (...) VALUES (...);
-- Verwacht: Succesvol

-- Kan NIET user_roles beheren
INSERT INTO user_roles (...) VALUES (...);
-- Verwacht: Policy violation error
```

---

### **Test Scenario 5: Triggers Verificatie**

**Doel:** Verificatie automatische triggers

**Test updated_at trigger:**
```sql
-- Maak client
INSERT INTO clients (name) VALUES ('Test Client')
RETURNING id, created_at, updated_at;

-- Note created_at en updated_at

-- Update client
UPDATE clients SET name = 'Updated Client' WHERE id = '[id]'
RETURNING id, created_at, updated_at;

-- Verwacht: updated_at > created_at
```

**Test on_auth_user_created trigger:**
```typescript
// Frontend: Register nieuwe user
const { data, error } = await supabase.auth.signUp({
  email: 'test@example.com',
  password: 'password123',
  options: {
    data: {
      full_name: 'Test User'
    }
  }
});

// Check profile auto-created
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', data.user.id)
  .single();

// Verwacht: profile.full_name = 'Test User'
```

---

### **Test Scenario 6: Foreign Key Cascade**

**Doel:** Verificatie CASCADE en SET NULL behavior

**Test CASCADE:**
```sql
-- Maak client met project
INSERT INTO clients (name) VALUES ('Delete Test Client')
RETURNING id;

INSERT INTO projects (client_id, name, code)
VALUES ('[client-id]', 'Delete Test Project', 'DTP001')
RETURNING id;

-- Verwijder client
DELETE FROM clients WHERE id = '[client-id]';

-- Check project is ook weg
SELECT * FROM projects WHERE id = '[project-id]';
-- Verwacht: Geen resultaten (CASCADE deleted)
```

**Test SET NULL:**
```sql
-- Maak dagstaat
INSERT INTO timesheets (date, location_id, foreman_id, status)
VALUES (CURRENT_DATE, '[location-id]', auth.uid(), 'DRAFT')
RETURNING id;

-- Note foreman_id

-- Verwijder foreman user (SIMULATE - doe dit niet echt!)
-- DELETE FROM auth.users WHERE id = auth.uid();

-- Check dagstaat blijft bestaan met NULL foreman
SELECT id, foreman_id FROM timesheets WHERE id = '[timesheet-id]';
-- Verwacht: foreman_id = NULL, row bestaat nog
```

---

### **Test Scenario 7: Overtime Functionaliteit**

**Doel:** Verificatie overtime kolommen en berekening

**Test overtime entry:**
```typescript
// Voeg entry toe met overuren
const { data, error } = await supabase
  .from('timesheet_entries')
  .insert({
    timesheet_id: '[timesheet-id]',
    staff_id: '[staff-id]',
    function_id: '[function-id]',
    hours_decimal: 8,
    overtime_enabled: true,
    overtime_day: 'SATURDAY',
    overtime_hours: 2
  });

// Verwacht: Succesvol
// Berekening in frontend: 2 uur × 1.5 = 3 uur betaald
```

**SQL Verificatie:**
```sql
-- Check overtime kolommen
SELECT
  id,
  hours_decimal,
  overtime_enabled,
  overtime_day,
  overtime_hours,
  CASE overtime_day
    WHEN 'MONDAY' THEN 1.25
    WHEN 'TUESDAY' THEN 1.25
    WHEN 'WEDNESDAY' THEN 1.25
    WHEN 'THURSDAY' THEN 1.25
    WHEN 'FRIDAY' THEN 1.25
    WHEN 'SATURDAY' THEN 1.5
    WHEN 'SUNDAY' THEN 2.0
  END as overtime_multiplier,
  overtime_hours * CASE overtime_day
    WHEN 'MONDAY' THEN 1.25
    WHEN 'TUESDAY' THEN 1.25
    WHEN 'WEDNESDAY' THEN 1.25
    WHEN 'THURSDAY' THEN 1.25
    WHEN 'FRIDAY' THEN 1.25
    WHEN 'SATURDAY' THEN 1.5
    WHEN 'SUNDAY' THEN 2.0
  END as overtime_paid_hours
FROM timesheet_entries
WHERE overtime_enabled = true;
```

---

## 🔍 TROUBLESHOOTING

### **Problem 1: "duplicate key value violates unique constraint timesheets_date_location_id"**

**Oorzaak:** UNIQUE constraint aanwezig op timesheets(date, location_id)

**Oplossing:**
```sql
-- Verwijder constraint
ALTER TABLE timesheets
DROP CONSTRAINT IF EXISTS timesheets_date_location_id_key;

-- Verificatie
SELECT conname
FROM pg_constraint
WHERE conrelid = 'timesheets'::regclass
  AND contype = 'u';
-- Verwacht: Geen resultaten
```

**Preventie:** Gebruik OPTIE 2 (Veilige Rebuild) of OPTIE 1 (Complete Rebuild)

---

### **Problem 2: "permission denied for table [tablename]"**

**Oorzaak:** RLS policy blokkeert toegang

**Diagnose:**
```sql
-- Check RLS enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = '[tablename]';

-- Check policies
SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE tablename = '[tablename]';

-- Check user role
SELECT * FROM get_user_roles(auth.uid());
```

**Oplossing:**

1. **Verify user heeft rol:**
```sql
-- Check user_roles tabel
SELECT * FROM user_roles WHERE user_id = auth.uid();

-- Als geen rol: voeg toe
INSERT INTO user_roles (user_id, role)
VALUES (auth.uid(), 'FOREMAN');
```

2. **Check has_role() functie bestaat:**
```sql
SELECT * FROM pg_proc WHERE proname = 'has_role';

-- Als niet bestaat: run STAP 6 van rebuild script
```

3. **Verify policy syntax:**
```sql
-- Voorbeeld correcte policy
CREATE POLICY "Foreman can view staff"
ON staff FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));
```

---

### **Problem 3: "RPC function get_all_active_staff not found"**

**Oorzaak:** RPC functie niet aangemaakt

**Oplossing:**
```sql
-- Hermaak functie
CREATE OR REPLACE FUNCTION public.get_all_active_staff()
RETURNS TABLE (
  id UUID,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  active BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, full_name, email, phone, active
  FROM public.staff
  WHERE active = true
  ORDER BY full_name;
$$;

-- Verificatie
SELECT * FROM get_all_active_staff();
```

---

### **Problem 4: "function has_role does not exist"**

**Oorzaak:** Security functie niet aangemaakt

**Oplossing:**
```sql
-- Hermaak has_role functie
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Test
SELECT public.has_role(auth.uid(), 'FOREMAN');
```

---

### **Problem 5: Foreman kan geen medewerkers toevoegen**

**Oorzaak:** INSERT policy ontbreekt

**Diagnose:**
```sql
SELECT policyname, cmd
FROM pg_policies
WHERE tablename = 'staff' AND cmd = 'INSERT';

-- Verwacht: "Foreman can insert staff"
```

**Oplossing:**
```sql
CREATE POLICY "Foreman can insert staff"
ON public.staff FOR INSERT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'))
WITH CHECK (public.has_role(auth.uid(), 'FOREMAN'));
```

---

### **Problem 6: "Timesheet is SUBMITTED, cannot modify"**

**Oorzaak:** Oude trigger aanwezig die wijzigingen blokkeert

**Diagnose:**
```sql
-- Check voor enforce triggers
SELECT
  tgname,
  pg_get_triggerdef(oid)
FROM pg_trigger
WHERE tgrelid = 'timesheets'::regclass
  AND tgname LIKE '%enforce%';
```

**Oplossing:**
```sql
-- Verwijder blokkerende trigger
DROP TRIGGER IF EXISTS enforce_timesheet_lock ON timesheets;
DROP FUNCTION IF EXISTS enforce_timesheet_lock();

-- Verificatie
SELECT * FROM pg_trigger WHERE tgrelid = 'timesheets'::regclass;
-- Verwacht: Alleen update_timesheets_updated_at
```

---

### **Problem 7: updated_at wordt niet automatisch geupdate**

**Oorzaak:** Trigger ontbreekt

**Diagnose:**
```sql
-- Check trigger aanwezig
SELECT tgname
FROM pg_trigger
WHERE tgrelid = '[tablename]'::regclass
  AND tgname LIKE '%updated_at%';
```

**Oplossing:**
```sql
-- Hermaak trigger functie (indien nodig)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Voeg trigger toe aan tabel
CREATE TRIGGER update_[tablename]_updated_at
BEFORE UPDATE ON public.[tablename]
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
```

---

### **Problem 8: Nieuw geregistreerde gebruiker heeft geen profiel**

**Oorzaak:** on_auth_user_created trigger ontbreekt

**Diagnose:**
```sql
-- Check trigger op auth.users
SELECT
  tgname,
  pg_get_triggerdef(oid)
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass;
```

**Oplossing:**
```sql
-- Hermaak trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NEW.email
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

### **Problem 9: "column [columnname] does not exist"**

**Oorzaak:** Kolom ontbreekt (bijv. overtime kolommen)

**Oplossing:**
```sql
-- Voor overtime kolommen op timesheet_entries
ALTER TABLE timesheet_entries
ADD COLUMN IF NOT EXISTS overtime_enabled BOOLEAN DEFAULT false;

ALTER TABLE timesheet_entries
ADD COLUMN IF NOT EXISTS overtime_day public.day_of_week;

ALTER TABLE timesheet_entries
ADD COLUMN IF NOT EXISTS overtime_hours DECIMAL(5,2)
CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24));
```

---

### **Problem 10: TypeScript types out of sync**

**Oorzaak:** Database schema gewijzigd maar types niet gegenereerd

**Oplossing:**
```bash
# Genereer nieuwe types
supabase gen types typescript --local > src/integrations/supabase/types.ts

# Of voor remote database
supabase gen types typescript --project-id pwdoejfodjommxskqvsn > src/integrations/supabase/types.ts
```

---

## 🎓 BEST PRACTICES VOOR ONDERHOUD

### **1. Database Wijzigingen via Migraties**

**❌ VERKEERD: Direct in SQL Editor:**
```sql
-- Dit direct runnen in SQL Editor
ALTER TABLE staff ADD COLUMN new_field TEXT;
```

**✅ CORRECT: Via Migratie:**
```bash
# 1. Create migration
supabase migration new "add_new_field_to_staff"

# 2. Edit migration file
# supabase/migrations/[timestamp]_add_new_field_to_staff.sql
ALTER TABLE public.staff ADD COLUMN new_field TEXT;

# 3. Test locally
supabase db reset

# 4. Push to remote
supabase db push
```

**Voordelen:**
- Versie controle
- Herhaalbaar
- Rollback mogelijk
- Team sync

---

### **2. RLS Policy Updates**

**❌ VERKEERD: ALTER POLICY:**
```sql
ALTER POLICY "policy_name" ON table_name ...
-- Dit werkt vaak niet zoals verwacht
```

**✅ CORRECT: DROP en CREATE:**
```sql
DROP POLICY IF EXISTS "policy_name" ON table_name;

CREATE POLICY "policy_name"
ON table_name FOR [command]
TO authenticated
USING (...)
WITH CHECK (...);
```

**In Migratie:**
```sql
-- supabase/migrations/[timestamp]_update_staff_policy.sql

-- Drop oude policy
DROP POLICY IF EXISTS "Foreman can view staff" ON public.staff;

-- Create nieuwe policy met wijzigingen
CREATE POLICY "Foreman can view staff"
ON public.staff FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'FOREMAN')
  OR public.has_role(auth.uid(), 'ADMIN')
);
```

---

### **3. Data Seeding Idempotent Maken**

**❌ VERKEERD: Simpel INSERT:**
```sql
INSERT INTO functions (code, label, description)
VALUES ('NIEUWE_FUNCTIE', 'Nieuwe Functie', 'Beschrijving');
-- Error als al bestaat!
```

**✅ CORRECT: ON CONFLICT:**
```sql
INSERT INTO functions (code, label, description)
VALUES ('NIEUWE_FUNCTIE', 'Nieuwe Functie', 'Beschrijving')
ON CONFLICT (code) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description;

-- Of alleen toevoegen als nieuw:
INSERT INTO functions (code, label, description)
VALUES ('NIEUWE_FUNCTIE', 'Nieuwe Functie', 'Beschrijving')
ON CONFLICT (code) DO NOTHING;
```

---

### **4. Testing RLS Policies**

**Als Specifieke Rol Testen:**
```sql
-- Simulate FOREMAN user
SET ROLE authenticated;
SET request.jwt.claims.sub = '[user-uuid-with-foreman-role]';

-- Test queries
SELECT * FROM timesheets;
SELECT * FROM rate_cards;  -- Moet leeg zijn

-- Reset
RESET ROLE;
```

**Met Subquery:**
```sql
-- Test of foreman eigen dagstaten kan zien
SELECT EXISTS (
  SELECT 1 FROM timesheets
  WHERE foreman_id = '[foreman-user-id]'
) as can_see_own_timesheets;

-- Test of foreman andere dagstaten NIET kan zien
SELECT EXISTS (
  SELECT 1 FROM timesheets
  WHERE foreman_id != '[foreman-user-id]'
) as can_see_other_timesheets;  -- Moet false zijn
```

---

### **5. Backup Strategie**

**Voor Rebuild:**
```bash
# 1. Manual backup via dashboard
Dashboard → Database → Backups → Create Backup

# 2. Export specific tables
supabase db dump -f backup.sql --data-only

# 3. Note timestamp
echo "Backup created: $(date)" >> backup.log
```

**Na Rebuild:**
```bash
# Verify all tables
supabase db branches

# Test critical queries
psql -f test_queries.sql
```

---

### **6. TypeScript Type Generation**

**Na elke database wijziging:**
```bash
# For local development
supabase gen types typescript --local > src/integrations/supabase/types.ts

# For production
supabase gen types typescript --project-id [project-id] > src/integrations/supabase/types.ts

# Commit changes
git add src/integrations/supabase/types.ts
git commit -m "Update Supabase types after database changes"
```

---

### **7. Monitoring Database Health**

**Check Table Sizes:**
```sql
SELECT
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

**Check Index Usage:**
```sql
SELECT
  schemaname,
  tablename,
  indexname,
  idx_scan as scans,
  pg_size_pretty(pg_relation_size(indexrelid)) as size
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan ASC;
```

**Check RLS Policy Performance:**
```sql
-- Slow query log analysis
SELECT
  query,
  calls,
  mean_exec_time,
  max_exec_time
FROM pg_stat_statements
WHERE query LIKE '%timesheets%'
ORDER BY mean_exec_time DESC
LIMIT 10;
```

---

### **8. Security Checklist**

**Voor Elke Database Update:**
- [ ] RLS enabled op alle nieuwe tabellen?
- [ ] Policies gedefineerd voor alle rollen?
- [ ] SECURITY DEFINER functions gebruiken SET search_path?
- [ ] Sensitive data (passwords, keys) NIET gelogd?
- [ ] Foreign keys correct (CASCADE vs SET NULL)?
- [ ] Check constraints op place voor data validatie?
- [ ] Triggers correct en veilig?
- [ ] Backup gemaakt voor wijzigingen?

---

## 📞 SUPPORT & RESOURCES

### **Supabase Resources**
- **Dashboard**: https://supabase.com/dashboard
- **Documentation**: https://supabase.com/docs
- **Status Page**: https://status.supabase.com
- **Community**: https://github.com/supabase/supabase/discussions

### **Lokale Development**
```bash
# Start local Supabase
supabase start

# Stop local Supabase
supabase stop

# Reset local database
supabase db reset

# View logs
supabase logs
```

### **Common Commands**
```bash
# Database status
supabase db branches

# Pull remote changes
supabase db pull

# Push local changes
supabase db push

# Generate types
supabase gen types typescript --local > src/integrations/supabase/types.ts

# Run migrations
supabase migration up

# Create migration
supabase migration new "migration_name"
```

---

## 📝 SAMENVATTING

### **Database Structuur:**
- **12 tabellen** georganiseerd in 5 categorieën
- **6 ENUM types** voor type veiligheid
- **13 foreign keys** met doordachte CASCADE/SET NULL strategie
- **3 security functies** voor role checking en RPC
- **12 triggers** voor automatisering
- **24 RLS policies** voor granulaire toegangscontrole

### **Kernfunctionaliteit:**
- ✅ Multi-tenant via clients → projects → locations → timesheets
- ✅ Role-based access (ADMIN, OFFICE, FOREMAN, CLIENT)
- ✅ ZZP ondersteuning met separate administratie
- ✅ Overuren met dag-specifieke percentages
- ✅ Tariefkaarten op 3 niveaus (GLOBAL, CLIENT, PROJECT)
- ✅ Meerdere dagstaten per dag/locatie (GEEN unique constraint)
- ✅ Auto-profiel creatie bij registratie

### **Rebuild Opties:**
1. **Complete Rebuild** (DATABASE-COMPLETE-REBUILD.sql) - Voor lege database
2. **Veilige Rebuild** - Behoudt master data, rebuild timesheets
3. **Supabase CLI** - Voor development (gevaarlijk voor production)
4. **Safe Setup** - Voor updates zonder data verlies

### **Kritieke Punten:**
- ⚠️ GEEN UNIQUE op timesheets(date, location_id)
- ⚠️ ZZP veld is TEXT, niet BOOLEAN
- ⚠️ Foreman KAN medewerkers toevoegen
- ⚠️ Foreman KAN NIET tarieven zien
- ⚠️ SUBMITTED dagstaten zijn bewerkbaar
- ⚠️ CASCADE vs SET NULL goed gekozen

### **Geschatte Tijden:**
- Complete rebuild: ~30 seconden
- Veilige rebuild: ~10 seconden
- Validatie tests: ~15 minuten
- TypeScript type generation: ~5 seconden

---

**Versie:** 2.0.0
**Status:** ✅ Production Ready
**Laatste Verificatie:** 2025-10-10

---

