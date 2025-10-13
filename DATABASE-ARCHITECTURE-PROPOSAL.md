# 🏗️ Database Architectuur Voorstel: Scheiding Voorman & Kantoor

**Datum:** 2025-10-13
**Versie:** 1.0
**Status:** Voorstel ter review

---

## 📋 Huidige Situatie

### Database Structuur
- **Locatie:** Eén Supabase PostgreSQL database
- **Schema:** Alle tabellen in `public` schema
- **Beveiliging:** Row Level Security (RLS) policies voor rollen
- **Tabellen:** 12 hoofdtabellen + views

### Huidige Tabel Indeling

#### Voorman-specifiek
- `timesheets` - Dagstaten
- `timesheet_entries` - Uren per werker
- `machine_usage` - Materieel gebruik
- `overtime_hours` - Overuren
- `foreman_locations` - Voorman locaties
- `foreman_workers` - Voorman werkers

#### Kantoor-specifiek
- `rate_cards` - Tarieven (vertrouwelijk)
- `saved_emails` - Email templates
- **ONTBREEKT:** `weekly_statements` (genoemd in overview.md maar niet geïmplementeerd)
- **ONTBREEKT:** `zzp_invoices` (genoemd in overview.md maar niet geïmplementeerd)

#### Gedeelde Master Data
- `clients` - Klanten
- `projects` - Projecten
- `locations` - Locaties
- `staff` - Personeel
- `functions` - Functies
- `machines` - Materieel
- `profiles` - Gebruikersprofielen
- `user_roles` - Gebruikersrollen

### Huidige RLS Policies

| Tabel | FOREMAN | OFFICE/ADMIN |
|-------|---------|--------------|
| `timesheets` | ✅ Alleen eigen | ✅ Alle |
| `rate_cards` | ❌ Geen toegang | ✅ Alle |
| `staff` | 👁️ Bekijken + ➕ Toevoegen | ✅ Alle |
| Master data | 👁️ Alleen bekijken | ✅ Alle |

---

## 🎯 Doelstellingen

1. **Logische scheiding** tussen voorman en kantoor functionaliteit
2. **Betere organisatie** van database tabellen
3. **Verbeterde beveiliging** met duidelijke toegangsrechten
4. **Schaalbaarheid** voor toekomstige uitbreidingen
5. **Onderhoudsvriendelijkheid** met duidelijke naamgeving

---

## 🏗️ Voorgestelde Architecturen

## Optie 1: Schema-gebaseerde Scheiding ⭐ AANBEVOLEN

### Structuur

```
📦 Supabase Database
│
├── 📁 public (Gedeelde data)
│   ├── clients
│   ├── projects
│   ├── locations
│   ├── staff
│   ├── functions
│   ├── machines
│   ├── profiles
│   └── user_roles
│
├── 📁 voorman (Voorman-specifiek)
│   ├── timesheets
│   ├── timesheet_entries
│   ├── machine_usage
│   ├── overtime_hours
│   ├── foreman_locations
│   └── foreman_workers
│
└── 📁 kantoor (Kantoor-specifiek)
    ├── rate_cards
    ├── weekly_statements (nieuw)
    ├── zzp_invoices (nieuw)
    ├── saved_emails
    └── [toekomstige kantoor tabellen]
```

### Voordelen ✅
- ✅ **Duidelijke scheiding** van concerns
- ✅ **Blijft in één database** - geen synchronisatie issues
- ✅ **Betere organisatie** - logische groupering
- ✅ **Schema-level security** - extra beveiligingslaag
- ✅ **Schaalbaarheid** - makkelijk uitbreidbaar
- ✅ **Performance** - geen extra netwerk overhead

### Nadelen ❌
- ❌ **Code updates** - queries moeten schema prefix krijgen
- ❌ **Type generation** - Supabase types per schema
- ❌ **Migratie werk** - bestaande data verhuizen
- ❌ **Leer curve** - team moet schema concept begrijpen

### Implementatie Schatting
- **Tijd:** 3-5 dagen
- **Risico:** Middel (breaking changes)
- **Complexiteit:** Middel

### Migratie Strategie
1. **Fase 1:** Nieuwe schema's aanmaken (`voorman`, `kantoor`)
2. **Fase 2:** Tabellen kopiëren naar nieuwe schema's
3. **Fase 3:** RLS policies migreren per schema
4. **Fase 4:** Foreign keys aanpassen
5. **Fase 5:** Frontend code updaten (schema prefix)
6. **Fase 6:** Types regenereren
7. **Fase 7:** Testing & rollout
8. **Fase 8:** Oude tabellen verwijderen

---

## Optie 2: Views en RLS Optimalisatie 🚀 SNELST

### Structuur

```
📦 Supabase Database (public schema)
│
├── 📊 Base Tables (bestaand)
│   ├── All current tables
│   └── [Nieuwe kantoor tabellen]
│
├── 👁️ Voorman Views
│   ├── v_voorman_timesheets
│   ├── v_voorman_locations
│   ├── v_voorman_staff
│   └── v_voorman_projects
│
└── 👁️ Kantoor Views
    ├── v_kantoor_all_timesheets
    ├── v_kantoor_statements
    ├── v_kantoor_invoices
    └── v_kantoor_rates
```

### Voordelen ✅
- ✅ **Minimale wijzigingen** - geen breaking changes
- ✅ **Snelle implementatie** - 1-2 dagen
- ✅ **Backwards compatible** - bestaande code werkt
- ✅ **Flexible** - makkelijk aan te passen
- ✅ **Geen data migratie** - alles blijft in public

### Nadelen ❌
- ❌ **Minder duidelijke scheiding** - alles blijft mixed
- ❌ **View overhead** - extra query layer
- ❌ **Nog steeds public schema** - minder georganiseerd
- ❌ **Toekomstige complexiteit** - views kunnen complex worden

### Implementatie Schatting
- **Tijd:** 1-2 dagen
- **Risico:** Laag (geen breaking changes)
- **Complexiteit:** Laag

### Implementatie Stappen
1. **Stap 1:** Views aanmaken voor voorman data
2. **Stap 2:** Views aanmaken voor kantoor data
3. **Stap 3:** RLS policies op views
4. **Stap 4:** Optional: Frontend migreren naar views
5. **Stap 5:** Testing

---

## Optie 3: Aparte Databases 🏢 ENTERPRISE

### Structuur

```
📦 Voorman Database (Supabase Project 1)
│
├── timesheets
├── timesheet_entries
├── machine_usage
└── [voorman tabellen]

📦 Kantoor Database (Supabase Project 2)
│
├── rate_cards
├── weekly_statements
└── [kantoor tabellen]

📦 Shared Master Database (Supabase Project 3)
│
├── clients
├── projects
├── locations
├── staff
└── [gedeelde tabellen]

🔗 Sync Mechanism
├── Supabase Realtime
├── Edge Functions
└── Database Triggers
```

### Voordelen ✅
- ✅ **Complete isolatie** - totale scheiding
- ✅ **Onafhankelijke schaling** - per database
- ✅ **Beste beveiliging** - fysieke scheiding
- ✅ **Team autonomie** - teams kunnen los werken
- ✅ **Disaster recovery** - betere backup strategie

### Nadelen ❌
- ❌ **Hoge complexiteit** - 3 databases beheren
- ❌ **Sync issues** - data consistency problemen
- ❌ **Hogere kosten** - 3x Supabase subscriptions
- ❌ **Netwerk latency** - cross-database queries
- ❌ **Veel ontwikkel werk** - 2-4 weken
- ❌ **Onderhoud overhead** - 3x migrations

### Implementatie Schatting
- **Tijd:** 2-4 weken
- **Risico:** Hoog (veel moving parts)
- **Complexiteit:** Hoog

### ⚠️ Niet Aanbevolen Voor Deze Use Case
- **Te complex** voor huidige schaal
- **Onnodige kosten** zonder voordelen
- **Over-engineered** voor MVP fase

---

## 📊 Vergelijkingstabel

| Criterium | Optie 1: Schema's | Optie 2: Views | Optie 3: Aparte DB |
|-----------|-------------------|----------------|-------------------|
| **Scheiding** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Implementatie tijd** | 3-5 dagen | 1-2 dagen | 2-4 weken |
| **Complexiteit** | Middel | Laag | Hoog |
| **Breaking changes** | Ja | Nee | Ja |
| **Onderhoud** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| **Schaalbaarheid** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Kosten** | Gratis | Gratis | 3x budget |
| **Performance** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ |
| **Beveiliging** | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

---

## 🎯 Aanbeveling

### ✅ Kies voor Optie 1: Schema-gebaseerde Scheiding

**Waarom?**
1. **Beste balans** tussen scheiding en complexiteit
2. **Toekomstbestendig** - groeit mee met applicatie
3. **Professionele structuur** - enterprise-ready
4. **Hanteerbare migratie** - gefaseerd uit te voeren
5. **Één database** - geen sync issues
6. **Duidelijke organisatie** - team snapt structuur

**Wanneer te kiezen voor andere opties?**
- **Optie 2 (Views):** Als je NU iets nodig hebt zonder breaking changes
- **Optie 3 (Aparte DB):** Als je enterprise-scale bereikt (>1M records, >100 concurrente users)

---

## 🚀 Implementatieplan: Optie 1

### Fase 1: Voorbereiding (Dag 1)
```bash
# 1. Backup maken
supabase db dump -f backup.sql

# 2. Test omgeving opzetten
supabase link --project-ref test-project

# 3. Schema's aanmaken
supabase migration new "create_voorman_kantoor_schemas"
```

### Fase 2: Schema Creatie (Dag 1-2)
```sql
-- Migration: create_voorman_kantoor_schemas.sql

-- Voorman schema
CREATE SCHEMA IF NOT EXISTS voorman;
GRANT USAGE ON SCHEMA voorman TO authenticated;

-- Kantoor schema
CREATE SCHEMA IF NOT EXISTS kantoor;
GRANT USAGE ON SCHEMA kantoor TO authenticated;

-- Bestaande public tabellen blijven (master data)
```

### Fase 3: Tabellen Migreren (Dag 2-3)
```sql
-- Voorman tabellen verhuizen
CREATE TABLE voorman.timesheets AS TABLE public.timesheets;
CREATE TABLE voorman.timesheet_entries AS TABLE public.timesheet_entries;
-- ... etc voor alle voorman tabellen

-- Kantoor tabellen verhuizen
CREATE TABLE kantoor.rate_cards AS TABLE public.rate_cards;
CREATE TABLE kantoor.saved_emails AS TABLE public.saved_emails;
-- ... etc voor alle kantoor tabellen
```

### Fase 4: RLS Policies (Dag 3)
```sql
-- Voorman RLS
ALTER TABLE voorman.timesheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "foreman_own_timesheets" ON voorman.timesheets
FOR ALL TO authenticated
USING (foreman_id = auth.uid() OR has_role(auth.uid(), 'OFFICE') OR has_role(auth.uid(), 'ADMIN'));

-- Kantoor RLS
ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "office_only_rates" ON kantoor.rate_cards
FOR ALL TO authenticated
USING (has_role(auth.uid(), 'OFFICE') OR has_role(auth.uid(), 'ADMIN'));
```

### Fase 5: Frontend Updates (Dag 4-5)
```typescript
// Voor: public schema
const { data } = await supabase.from('timesheets').select('*');

// Na: schema prefix
const { data } = await supabase.from('voorman.timesheets').select('*');

// Of: gebruik schema alias in supabase client
const voormanClient = createClient(url, key, { db: { schema: 'voorman' } });
const kantoorClient = createClient(url, key, { db: { schema: 'kantoor' } });
```

### Fase 6: Types Regenereren (Dag 5)
```bash
# Nieuwe types genereren
supabase gen types typescript --schema voorman > src/types/voorman.ts
supabase gen types typescript --schema kantoor > src/types/kantoor.ts
supabase gen types typescript --schema public > src/types/public.ts
```

### Fase 7: Testing (Dag 5)
```bash
# Run tests
npm run test

# Test voorman functies
# Test kantoor functies
# Test cross-schema queries
```

### Fase 8: Rollout & Cleanup
```bash
# Deploy to production
supabase db push --linked

# Monitor errors
# Cleanup oude tabellen na verificatie
```

---

## 📝 Ontbrekende Tabellen

### Kantoor Tabellen die nog gemaakt moeten worden

#### 1. `weekly_statements` (Afrekenstaten)
```sql
CREATE TABLE kantoor.weekly_statements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES public.projects(id),
    week_start DATE NOT NULL,
    week_end DATE NOT NULL,
    status TEXT CHECK (status IN ('DRAFT', 'APPROVED', 'SENT', 'PAID')) DEFAULT 'DRAFT',
    total_hours NUMERIC(10, 2),
    total_costs NUMERIC(12, 2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),

    CONSTRAINT unique_project_week UNIQUE (project_id, week_start)
);

-- Index voor snelle queries
CREATE INDEX idx_weekly_statements_project ON kantoor.weekly_statements(project_id);
CREATE INDEX idx_weekly_statements_dates ON kantoor.weekly_statements(week_start, week_end);
CREATE INDEX idx_weekly_statements_status ON kantoor.weekly_statements(status);
```

#### 2. `zzp_invoices` (ZZP Facturen)
```sql
CREATE TABLE kantoor.zzp_invoices (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    staff_id UUID NOT NULL REFERENCES public.staff(id),
    invoice_number TEXT UNIQUE NOT NULL,
    invoice_date DATE NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,

    -- Bedragen
    subtotal NUMERIC(12, 2) NOT NULL,
    btw_percentage NUMERIC(5, 2) DEFAULT 21.00,
    btw_amount NUMERIC(12, 2),
    total NUMERIC(12, 2) NOT NULL,

    -- Status
    status TEXT CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'PAID', 'CANCELLED')) DEFAULT 'DRAFT',

    -- Betaling
    payment_date DATE,
    payment_method TEXT,
    payment_reference TEXT,

    -- Metadata
    notes TEXT,
    attachments JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id)
);

-- Indexen
CREATE INDEX idx_zzp_invoices_staff ON kantoor.zzp_invoices(staff_id);
CREATE INDEX idx_zzp_invoices_status ON kantoor.zzp_invoices(status);
CREATE INDEX idx_zzp_invoices_dates ON kantoor.zzp_invoices(invoice_date, period_start, period_end);
```

---

## 🔐 Security Overwegingen

### Schema-level Security
```sql
-- Voorman gebruikers kunnen alleen voorman schema zien
REVOKE ALL ON SCHEMA kantoor FROM authenticated;
GRANT USAGE ON SCHEMA voorman TO authenticated;

-- Kantoor gebruikers krijgen beide
GRANT USAGE ON SCHEMA voorman TO authenticated;
GRANT USAGE ON SCHEMA kantoor TO authenticated;

-- Implementatie via RLS helper function
CREATE OR REPLACE FUNCTION can_access_schema(schema_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    CASE schema_name
        WHEN 'voorman' THEN
            RETURN true; -- Alle authenticated users
        WHEN 'kantoor' THEN
            RETURN has_role(auth.uid(), 'OFFICE') OR has_role(auth.uid(), 'ADMIN');
        ELSE
            RETURN false;
    END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 🧪 Testing Strategie

### Unit Tests
- Test RLS policies per schema
- Test cross-schema queries
- Test foreign key constraints

### Integration Tests
- Test voorman app (alleen voorman schema)
- Test kantoor app (beide schemas)
- Test role-based access

### Performance Tests
- Query performance met schema prefix
- Join performance cross-schema
- Index effectiveness

---

## 📊 Rollback Plan

### Als migratie faalt:
```bash
# 1. Stop deployment
# 2. Restore backup
supabase db reset --db-url "postgresql://..."
psql -f backup.sql

# 3. Revert code changes
git revert HEAD

# 4. Redeploy oude versie
```

### Als production issues:
1. **Monitoring**: Setup error alerts
2. **Quick fix**: Views naar oude tabellen
3. **Gradual rollback**: Per feature
4. **Communicatie**: Team en stakeholders

---

## 🎯 Success Criteria

✅ **Technisch**
- [ ] Alle tabellen in juiste schema
- [ ] RLS policies werken correct
- [ ] Foreign keys intact
- [ ] Performance gelijk of beter
- [ ] Types gegenereerd

✅ **Functioneel**
- [ ] Voorman app werkt volledig
- [ ] Kantoor app werkt volledig
- [ ] Geen data verlies
- [ ] Alle features functioneel

✅ **Non-functioneel**
- [ ] Query performance <200ms
- [ ] Zero downtime deployment
- [ ] Documentatie compleet
- [ ] Team getraind

---

## 💰 Kosten Analyse

### Optie 1: Schema's
- **Supabase:** Geen extra kosten (zelfde database)
- **Development:** 3-5 dagen (€2.000 - €3.500)
- **Testing:** 1 dag (€700)
- **Totaal:** €2.700 - €4.200

### Optie 2: Views
- **Supabase:** Geen extra kosten
- **Development:** 1-2 dagen (€700 - €1.400)
- **Testing:** 0.5 dag (€350)
- **Totaal:** €1.050 - €1.750

### Optie 3: Aparte Databases
- **Supabase:** 2x extra databases (€50/maand = €600/jaar)
- **Development:** 2-4 weken (€7.000 - €14.000)
- **Testing:** 1 week (€3.500)
- **Onderhoud:** Extra tijd (€1.000/jaar)
- **Totaal jaar 1:** €12.100 - €19.100

---

## 📞 Volgende Stappen

1. **Review dit document** met het team
2. **Kies architectuur** (aanbeveling: Optie 1)
3. **Plan implementatie** in sprint
4. **Test in development** omgeving
5. **Staged rollout** naar production

---

**Status:** ✅ Klaar voor review
**Aanbeveling:** Optie 1 - Schema-gebaseerde scheiding
**Geschatte tijd:** 3-5 dagen
**Risico:** Middel (mitigeerbaar met goede testing)
