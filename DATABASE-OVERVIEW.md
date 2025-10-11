# 📊 VoormanApp - Database Overzicht

## 🎯 Doel
Dit document beschrijft de **volledige database structuur** van de VoormanApp, zodat de database opnieuw kan worden opgebouwd.

---

## 📐 Database Schema Overzicht

### 🔑 ENUM Types

| ENUM Type | Values | Beschrijving |
|-----------|--------|--------------|
| `app_role` | ADMIN, OFFICE, FOREMAN, CLIENT | Gebruikersrollen in de applicatie |
| `function_code` | VOORMAN, MACHINIST, GRONDWERKER, STRATENMAKER | Functie codes voor medewerkers |
| `machine_unit` | HOUR, DAY | Eenheid voor machine usage (per uur of per dag) |
| `rate_scope` | GLOBAL, CLIENT, PROJECT | Scope van tariefkaarten |
| `timesheet_status` | DRAFT, SUBMITTED, LOCKED | Status van een dagstaat |
| `day_of_week` | MONDAY, TUESDAY, ..., SUNDAY | Dagen van de week voor overuren |

---

## 📋 Tabellen

### 1. **clients** (Opdrachtgevers)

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

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- 👁️ FOREMAN: Alleen lezen

---

### 2. **projects** (Projecten)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| client_id | UUID | FK → clients(id) CASCADE | Verwijzing naar opdrachtgever |
| name | TEXT | NOT NULL | Naam van het project |
| code | TEXT | UNIQUE NOT NULL | Projectcode |
| description | TEXT | | Omschrijving |
| active | BOOLEAN | DEFAULT true | Of het project actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- 👁️ FOREMAN: Alleen lezen

---

### 3. **locations** (Locaties)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| project_id | UUID | FK → projects(id) CASCADE | Verwijzing naar project |
| name | TEXT | NOT NULL | Naam van de locatie |
| address | TEXT | | Adres |
| active | BOOLEAN | DEFAULT true | Of de locatie actief is |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- 👁️ FOREMAN: Alleen lezen

---

### 4. **user_roles** (Gebruikersrollen)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| user_id | UUID | FK → auth.users(id) CASCADE | Verwijzing naar gebruiker |
| role | app_role | NOT NULL | De rol van de gebruiker |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |

**Unique Constraint:** `(user_id, role)` - Elke gebruiker kan elke rol maar 1x hebben

**RLS Policies:**
- 👁️ Gebruikers: Eigen rollen bekijken
- ✅ ADMIN: Volledige controle over alle rollen

---

### 5. **profiles** (Gebruikersprofielen)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY, FK → auth.users(id) CASCADE | Gelijk aan auth user ID |
| full_name | TEXT | NOT NULL | Volledige naam |
| email | TEXT | NOT NULL | E-mailadres |
| phone | TEXT | | Telefoonnummer |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**RLS Policies:**
- 👁️ Iedereen (authenticated): Alle profielen bekijken
- ✏️ Gebruikers: Eigen profiel wijzigen
- ➕ Gebruikers: Eigen profiel aanmaken

**Trigger:** Auto-create profile bij nieuwe gebruiker via `handle_new_user()`

---

### 6. **staff** (Medewerkers, inclusief ZZP)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| user_id | UUID | FK → auth.users(id) SET NULL | Optionele link naar auth user |
| external | BOOLEAN | DEFAULT false | Is externe medewerker |
| kvk | TEXT | | KVK nummer (ZZP) |
| iban | TEXT | | IBAN rekeningnummer |
| vendor_name | TEXT | | Naam leverancier/bedrijf |
| full_name | TEXT | NOT NULL | Volledige naam |
| email | TEXT | | E-mailadres |
| phone | TEXT | | Telefoonnummer |
| active | BOOLEAN | DEFAULT true | Of de medewerker actief is |
| zzp | TEXT | | 'true' of 'false' als text |
| zzp_company_name | TEXT | | Bedrijfsnaam (ZZP) |
| zzp_kvk | TEXT | | KVK nummer (ZZP) |
| zzp_btw | TEXT | | BTW nummer (ZZP) |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- 👁️ FOREMAN: Alleen lezen
- ➕ FOREMAN: Kan nieuwe medewerkers toevoegen

**RPC Function:** `get_all_active_staff()` - Haalt alle actieve medewerkers op

---

### 7. **functions** (Functies/Werkzaamheden)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| code | function_code | UNIQUE NOT NULL | Functiecode (ENUM) |
| label | TEXT | NOT NULL | Naam van de functie |
| description | TEXT | | Omschrijving |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |

**Default Data:**
- VOORMAN - "Voorman" - Leiding geven op locatie
- MACHINIST - "Machinist" - Bedienen van machines
- GRONDWERKER - "Grondwerker" - Grondwerk en graafwerkzaamheden
- STRATENMAKER - "Stratenmaker" - Bestrating en wegenwerk

**RLS Policies:**
- 👁️ Iedereen (authenticated): Bekijken
- ✅ ADMIN: Volledige controle

---

### 8. **machines** (Machines/Materieel)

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

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- 👁️ FOREMAN: Alleen lezen

---

### 9. **rate_cards** (Tariefkaarten)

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

**Check Constraints:**
- Scope check: GLOBAL heeft geen scope_id, CLIENT/PROJECT heeft wel scope_id
- Resource check: Of function_id OF machine_id, niet beide

**RLS Policies:**
- ✅ ADMIN & OFFICE: Volledige controle
- ❌ FOREMAN: **GEEN toegang** (tarieven zijn vertrouwelijk)

---

### 10. **timesheets** (Dagstaten) ⚠️ BELANGRIJK!

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| date | DATE | NOT NULL | Datum van de dagstaat |
| location_id | UUID | FK → locations(id) CASCADE | Verwijzing naar locatie |
| foreman_id | UUID | FK → auth.users(id) SET NULL | Verwijzing naar voorman |
| status | timesheet_status | DEFAULT 'DRAFT' | Status (DRAFT/SUBMITTED/LOCKED) |
| notes | TEXT | | Opmerkingen |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |
| submitted_at | TIMESTAMPTZ | | Datum/tijd van indienen |

⚠️ **KRITIEK: GEEN UNIQUE constraint op (date, location_id)!**
- Meerdere dagstaten per dag/locatie zijn TOEGESTAAN
- Dit is belangrijk voor de functionaliteit

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over eigen dagstaten (foreman_id = auth.uid())
- 👁️ ADMIN & OFFICE: Alle dagstaten bekijken
- ✏️ ADMIN & OFFICE: Status van dagstaten wijzigen

---

### 11. **timesheet_entries** (Dagstaat regels - Medewerkers)

| Kolom | Type | Constraints | Beschrijving |
|-------|------|-------------|--------------|
| id | UUID | PRIMARY KEY | Unieke identificatie |
| timesheet_id | UUID | FK → timesheets(id) CASCADE | Verwijzing naar dagstaat |
| staff_id | UUID | FK → staff(id) CASCADE | Verwijzing naar medewerker |
| function_id | UUID | FK → functions(id) SET NULL | Verwijzing naar functie |
| hours_decimal | DECIMAL(5,2) | NOT NULL CHECK (0-24) | Aantal uren gewerkt |
| break_minutes | INTEGER | DEFAULT 0 | Pauze in minuten |
| notes | TEXT | | Opmerkingen |
| **overtime_enabled** | BOOLEAN | DEFAULT false | Of er overuren zijn |
| **overtime_day** | day_of_week | | Dag van de overuren |
| **overtime_hours** | DECIMAL(5,2) | CHECK (0-24 or NULL) | Aantal overuren |
| created_at | TIMESTAMPTZ | DEFAULT now() | Aanmaak datum |
| updated_at | TIMESTAMPTZ | DEFAULT now() | Laatste wijziging |

**Overuren Percentages:**
- Maandag-Vrijdag: +25%
- Zaterdag: +50%
- Zondag: +100%

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over entries van eigen dagstaten
- 👁️ ADMIN & OFFICE: Alle entries bekijken

---

### 12. **machine_usage** (Machinegebruik)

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

**RLS Policies:**
- ✅ FOREMAN: Volledige controle over machine usage van eigen dagstaten
- 👁️ ADMIN & OFFICE: Alle machine usage bekijken

---

## 🔗 Database Relaties

```
┌─────────────┐
│   clients   │
└──────┬──────┘
       │
       │ 1:N
       ▼
┌─────────────┐
│  projects   │
└──────┬──────┘
       │
       │ 1:N
       ▼
┌─────────────┐      ┌──────────────┐
│  locations  │◄─────┤  timesheets  │
└─────────────┘  N:1 └──────┬───────┘
                            │
                            │ 1:N
                 ┌──────────┴──────────┐
                 │                     │
                 ▼                     ▼
        ┌──────────────────┐  ┌───────────────┐
        │ timesheet_entries│  │ machine_usage │
        └─────────┬────────┘  └───────┬───────┘
                  │                   │
                  │ N:1           N:1 │
                  ▼                   ▼
            ┌──────────┐        ┌──────────┐
            │  staff   │        │ machines │
            └──────────┘        └──────────┘
                  │
                  │ N:1
                  ▼
            ┌────────────┐
            │ functions  │
            └────────────┘

┌──────────────┐
│  auth.users  │◄──── Supabase Auth
└──────┬───────┘
       │
       │ 1:1
       ▼
┌──────────────┐      ┌──────────────┐
│   profiles   │      │  user_roles  │
└──────────────┘      └──────────────┘
```

---

## 🛡️ Security Functies

### 1. `has_role(_user_id UUID, _role app_role)` → BOOLEAN
Controleert of een gebruiker een specifieke rol heeft.

**Gebruik:**
```sql
SELECT public.has_role(auth.uid(), 'ADMIN');
```

### 2. `get_user_roles(_user_id UUID)` → SETOF app_role
Haalt alle rollen van een gebruiker op.

**Gebruik:**
```sql
SELECT * FROM public.get_user_roles(auth.uid());
```

### 3. `get_all_active_staff()` → TABLE
RPC functie voor frontend om alle actieve medewerkers op te halen.

**Gebruik (JavaScript):**
```javascript
const { data, error } = await supabase.rpc('get_all_active_staff');
```

---

## ⚡ Triggers

### 1. **updated_at Triggers**
Automatisch `updated_at` updaten bij elke UPDATE:
- `update_clients_updated_at`
- `update_projects_updated_at`
- `update_locations_updated_at`
- `update_profiles_updated_at`
- `update_staff_updated_at`
- `update_machines_updated_at`
- `update_rate_cards_updated_at`
- `update_timesheets_updated_at`
- `update_timesheet_entries_updated_at`
- `update_machine_usage_updated_at`

### 2. **on_auth_user_created Trigger**
Automatisch een profiel aanmaken wanneer een nieuwe gebruiker zich registreert.

**Functie:** `handle_new_user()`

---

## 🔐 Row Level Security (RLS) Samenvatting

| Tabel | ADMIN | OFFICE | FOREMAN | CLIENT |
|-------|-------|--------|---------|--------|
| **clients** | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| **projects** | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| **locations** | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| **user_roles** | ✅ ALL | - | 👁️ Own roles | - |
| **profiles** | 👁️ ALL, ✏️ Own | 👁️ ALL, ✏️ Own | 👁️ ALL, ✏️ Own | - |
| **staff** | ✅ ALL | ✅ ALL | 👁️ SELECT, ➕ INSERT | - |
| **functions** | ✅ ALL | 👁️ SELECT | 👁️ SELECT | - |
| **machines** | ✅ ALL | ✅ ALL | 👁️ SELECT | - |
| **rate_cards** | ✅ ALL | ✅ ALL | ❌ NONE | - |
| **timesheets** | 👁️ SELECT, ✏️ UPDATE | 👁️ SELECT, ✏️ UPDATE | ✅ Own timesheets | - |
| **timesheet_entries** | 👁️ SELECT | 👁️ SELECT | ✅ Own entries | - |
| **machine_usage** | 👁️ SELECT | 👁️ SELECT | ✅ Own usage | - |

**Legenda:**
- ✅ ALL = Volledige controle (SELECT, INSERT, UPDATE, DELETE)
- 👁️ SELECT = Alleen lezen
- ✏️ UPDATE = Alleen wijzigen
- ➕ INSERT = Alleen toevoegen
- ❌ NONE = Geen toegang

---

## 📝 Belangrijke Notities

### ⚠️ KRITIEKE WIJZIGINGEN

1. **GEEN UNIQUE constraint op timesheets(date, location_id)**
   - In tegenstelling tot eerdere versies
   - Meerdere dagstaten per dag/locatie zijn TOEGESTAAN
   - Dit is een bewuste keuze voor de functionaliteit

2. **Overtime Support**
   - Toegevoegd aan `timesheet_entries`
   - Ondersteuning voor verschillende percentages per dag

3. **ZZP Ondersteuning**
   - `staff` tabel heeft extra velden voor ZZP'ers
   - `zzp` veld is TEXT ('true'/'false') i.p.v. BOOLEAN

4. **Foreman kan medewerkers toevoegen**
   - Foreman heeft INSERT rechten op `staff` tabel
   - Dit is nodig voor de functionaliteit

5. **Tarieven zijn vertrouwelijk**
   - FOREMAN heeft GEEN toegang tot `rate_cards`
   - Alleen ADMIN en OFFICE kunnen tarieven zien

---

## 🚀 Database Opnieuw Opbouwen

Gebruik het bestand: **`DATABASE-COMPLETE-REBUILD.sql`**

### Stappen:
1. Open Supabase Dashboard
2. Ga naar SQL Editor
3. Kopieer het hele script
4. Run het script
5. Controleer of alle tabellen zijn aangemaakt
6. Test de applicatie

---

## 📊 Database Statistieken

- **12 tabellen**
- **6 ENUM types**
- **3 security functies**
- **24 RLS policies**
- **11 triggers**
- **13 foreign key constraints**

---

## 🔍 Troubleshooting

### Problem: "duplicate key value violates unique constraint"
**Oplossing:** Controleer of de UNIQUE constraint op timesheets(date, location_id) is verwijderd.

### Problem: "Timesheet is SUBMITTED, wijzigen niet toegestaan"
**Oplossing:** Dit zou NIET moeten voorkomen - er is geen trigger die dit blokkeert in deze versie.

### Problem: Foreman kan geen medewerkers toevoegen
**Oplossing:** Controleer of de INSERT policy voor FOREMAN op `staff` tabel actief is.

### Problem: "RPC function get_all_active_staff not found"
**Oplossing:** Run stap 6 van het rebuild script opnieuw.

---

**Laatste update:** 2025-10-09
**Versie:** 2.0.0
**Status:** ✅ Production Ready
