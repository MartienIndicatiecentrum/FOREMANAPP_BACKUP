# Gewenste Workflow - VoormanApp

## Overzicht

Complete end-to-end workflow van dagstaat tot factuur met volledige automatisering en client approval.

## Workflow Stappen

### Stap 1: Voorman Stuurt Dag/Weekstaat
**Actor**: Voorman (Foreman)
**Systeem**: VoormanApp - Foreman Portal

**Proces**:
1. Voorman vult dagstaat in met:
   - Datum en locatie
   - Medewerkers (staff) en gewerkte uren
   - Materieel (machines) en gebruik
   - Opmerkingen/notities
2. Voorman slaat op als DRAFT (concept)
3. Voorman dient in → Status: SUBMITTED (ingediend)

**Database**: `public.timesheets`
**Status Flow**: `DRAFT` → `SUBMITTED`

---

### Stap 2: Kantoor Ontvangt en Controleert Dagstaat
**Actor**: Kantoor (Office Staff)
**Systeem**: VoormanApp - Office Portal

**Proces**:
1. Kantoor ziet ingediende dagstaten in TimesheetOverview
2. Kantoor controleert:
   - Juistheid van uren en medewerkers
   - Correctheid van materieel gebruik
   - Compleetheid van gegevens
3. **Verificatie Stap 1**: Kantoor beslist:
   - ✅ Goedkeuren → Status: LOCKED
   - ❌ Afwijzen → Terug naar voorman met feedback

**Database**: `public.timesheets`
**Status Flow**: `SUBMITTED` → `LOCKED`
**Component**: `src/components/office/TimesheetOverview.tsx`

**Human-in-the-Loop Guardrail**:
- Kantoor moet expliciet goedkeuren
- Kan batch approval gebruiken voor efficiency
- Afgewezen dagstaten moeten opnieuw worden ingediend

---

### Stap 3: Automatisch Omzetten naar Weekstaat
**Actor**: Systeem (Geautomatiseerd) + Kantoor (Verificatie)
**Systeem**: VoormanApp - Weekly Statement Generator

**Proces**:
1. **Automatisch**: Systeem groepeert goedgekeurde dagstaten (LOCKED) per:
   - Project
   - Week
   - Jaar
2. **Semi-automatisch**: Kantoor genereert weekstaat via WeeklyStatementGenerator:
   - Selecteert project, jaar, week
   - Systeem berekent automatisch:
     - Totale uren per medewerker
     - Totale kosten (staff + machines)
     - BTW berekening
3. Weekstaat wordt aangemaakt als DRAFT
4. **Verificatie Stap 2**: Kantoor controleert en keurt goed:
   - ✅ Bedragen correct
   - ✅ Alle dagstaten opgenomen
   - → Status: APPROVED

**Database**: `kantoor.weekly_statements`
**Status Flow**: `DRAFT` → `APPROVED`
**Component**: `src/components/office/WeeklyStatementGenerator.tsx`

**Human-in-the-Loop Guardrail**:
- Kantoor moet weekstaat expliciet goedkeuren
- Systeem voorkomt dubbele weekstaten
- Berekeningen zijn transparant en controleerbaar

---

### Stap 4: Automatisch Omzetten naar Opdrachtbon
**Actor**: Systeem (Geautomatiseerd) + Kantoor (Verificatie)
**Systeem**: VoormanApp - Work Order Generator

**Proces**:
1. **Huidige Situatie**: Kantoor moet handmatig opdrachtbon aanmaken
2. **Gewenst - Automatisch**:
   - Bij goedkeuring weekstaat (APPROVED):
   - Systeem maakt automatisch opdrachtbon aan:
     - Work order number: WO-YYYY-0001 (auto-increment)
     - Kopieert alle bedragen van weekstaat
     - Linkt naar client via project
     - Status: DRAFT
3. **Verificatie Stap 3**: Kantoor controleert opdrachtbon:
   - ✅ Client gegevens correct
   - ✅ Bedragen correct overgenomen
   - ✅ Project informatie compleet
4. Kantoor verzendt naar client → Status: SENT
   - Expiry date: +7 dagen
   - Email notificatie naar client

**Database**: `kantoor.work_orders`
**Status Flow**: `DRAFT` → `SENT`
**Component**: `src/components/office/WorkOrderManagement.tsx`

**Human-in-the-Loop Guardrail**:
- Kantoor moet opdrachtbon expliciet verzenden
- Systeem valideert client access permissions
- Expiry date voorkomt onbepaalde wachttijd

**🔴 MISSING IMPLEMENTATION**: Automatische opdrachtbon generatie uit weekstaat

---

### Stap 5: Client Ontvangt en Bekijkt Opdrachtbon
**Actor**: Client (via Client Portal)
**Systeem**: VoormanApp - Client Portal

**Proces**:
1. Client ontvangt email met link naar portal
2. Client logt in met eigen credentials
3. Client ziet verzonden opdrachtbonnen (status: SENT)
4. Client opent opdrachtbon:
   - Ziet complete details (uren, materieel, bedragen)
   - Kan PDF downloaden
   - Ziet expiry date (7 dagen)
5. **Audit Trail**: Elke actie wordt gelogd in `kantoor.client_approvals`:
   - VIEWED: Client heeft opdrachtbon bekeken
   - DOWNLOADED: Client heeft PDF gedownload

**Database**: `kantoor.work_orders`, `kantoor.client_approvals`
**Component**: `src/components/client/WorkOrderList.tsx`, `WorkOrderDetail.tsx`

**Security**:
- RLS policies zorgen dat client alleen eigen opdrachtbonnen ziet
- Complete audit trail voor compliance

---

### Stap 6: Client Ondertekent Digitaal
**Actor**: Client (via Client Portal)
**Systeem**: VoormanApp - Digital Signature

**Proces**:
1. Client besluit opdrachtbon goed te keuren
2. Client gebruikt signature pad:
   - Tekent digitaal met muis/touchscreen
   - Signature wordt opgeslagen in Supabase Storage
   - Signature URL wordt opgeslagen in work order
3. Client klikt "Goedkeuren":
   - Status: APPROVED
   - `approved_at`: Current timestamp
   - `approved_by_client_user_id`: Client user ID
   - `signature_url`: Link naar handtekening
   - `signature_metadata`: IP, user agent, device info
4. **Audit Trail**: APPROVED actie gelogd met volledige context

**Database**: `kantoor.work_orders`, `kantoor.client_approvals`
**Storage**: Supabase Storage - Signatures bucket
**Component**: `src/components/ui/signature-pad.tsx`

**Alternatief - Afwijzing**:
- Client kan ook afwijzen:
  - Status: REJECTED
  - `rejection_reason`: Verplicht veld
  - `rejection_notes`: Optionele details
  - Email notificatie naar kantoor

**Human-in-the-Loop Guardrail**:
- Client moet expliciet goedkeuren OF afwijzen
- Digitale handtekening verplicht bij goedkeuring
- Complete audit trail voor juridische geldigheid

**🔴 PARTIALLY IMPLEMENTED**: Signature capture exists, integration needs verification

---

### Stap 7: Kantoor Ziet Goedgekeurde Opdrachtbon
**Actor**: Kantoor (Office Staff)
**Systeem**: VoormanApp - Office Portal

**Proces**:
1. Kantoor ontvangt email notificatie bij goedkeuring
2. Kantoor ziet goedgekeurde opdrachtbon (status: APPROVED)
3. Kantoor kan:
   - Details bekijken
   - Handtekening zien
   - Audit trail controleren
   - PDF genereren voor archief
4. Kantoor is klaar voor facturatie

**Database**: `kantoor.work_orders`
**Component**: `src/components/office/WorkOrderManagement.tsx`

---

### Stap 8: Omzetten naar Factuur (Automatisch Invullen)
**Actor**: Kantoor (Office Staff) + Systeem (Geautomatiseerd)
**Systeem**: VoormanApp - Invoice Generator

**Proces - Gewenst**:
1. Kantoor ziet goedgekeurde opdrachtbon (APPROVED)
2. Kantoor klikt button "Omzetten naar Factuur"
3. **Automatisch Invullen** - Systeem vult factuur automatisch in:
   - **Client gegevens**:
     - Naam
     - Adres (straat, huisnummer, postcode, stad)
     - KVK nummer
     - BTW nummer
     - Email voor verzending
   - **Bedragen** (van work order):
     - Subtotaal (total_costs)
     - BTW percentage en bedrag
     - Totaal incl. BTW
   - **Project informatie**:
     - Project naam
     - Periode (week start - week end)
   - **Invoice details**:
     - Invoice nummer (auto-generated)
     - Invoice datum (current date)
     - Vervaldatum (invoice_date + payment_terms_days)
   - **Line items** (van weekly statement):
     - Uren per medewerker
     - Materieel gebruik
     - Tarieven en bedragen

4. **Verificatie Stap 4**: Kantoor controleert factuur:
   - ✅ Client gegevens compleet en correct
   - ✅ Bedragen correct overgenomen
   - ✅ Periode en project informatie juist
   - ✅ Line items compleet
5. Kantoor kan eventueel:
   - Opmerkingen toevoegen
   - Betalingsvoorwaarden aanpassen
   - Extra line items toevoegen

**Database**: `kantoor.invoices` (moet mogelijk worden aangemaakt)
**Status**: `DRAFT` (na aanmaken)

**Human-in-the-Loop Guardrail**:
- Kantoor moet factuur controleren voor verzending
- Systeem voorkomt dubbele facturatie (1 factuur per work order)
- Validatie van verplichte velden

**🔴 MISSING IMPLEMENTATION**:
- Invoice table structure needs verification
- Automatic invoice generation from work order
- Link between work order and invoice

---

### Stap 9: Kantoor Controleert en Verzendt Factuur
**Actor**: Kantoor (Office Staff)
**Systeem**: VoormanApp - Invoice Management

**Proces**:
1. Kantoor controleert concept factuur (DRAFT)
2. **Verificatie Stap 5** - Kantoor verifieert:
   - ✅ Alle gegevens correct
   - ✅ Bedragen kloppen
   - ✅ Client email correct
3. Kantoor klikt "Verzenden" button:
   - Status: SENT
   - Factuur PDF wordt gegenereerd
   - Email wordt automatisch verzonden naar client
   - `sent_at`: Current timestamp
4. **Audit Trail**: Email verzending gelogd

**Database**: `kantoor.invoices`
**Status Flow**: `DRAFT` → `SENT`

**Human-in-the-Loop Guardrail**:
- Kantoor moet expliciet verzenden
- Email preview mogelijk voor verificatie
- Verzending kan niet ongedaan worden gemaakt (immutable audit trail)

**🔴 MISSING IMPLEMENTATION**:
- Automated email sending system
- Email templates
- PDF generation for invoices

---

### Stap 10: Client Ontvangt Factuur via Email
**Actor**: Client
**Systeem**: Email System + Client Portal

**Proces**:
1. Client ontvangt email met:
   - Factuur als PDF bijlage
   - Betaalinformatie
   - Link naar client portal voor online bekijken
   - Betalingstermijn en vervaldatum
2. Client kan:
   - Factuur downloaden
   - Factuur bekijken in portal
   - Betalingsstatus controleren (future feature)
3. **Audit Trail**: Email delivery status gelogd

**Database**: `kantoor.invoices`, audit log
**Component**: Email template + Client Portal

**🔴 MISSING IMPLEMENTATION**:
- Email sending infrastructure
- Email templates for invoices
- Delivery tracking

---

## Samenvatting Workflow

```mermaid
graph TD
    A[Voorman: Dagstaat Indienen] -->|SUBMITTED| B[Kantoor: Dagstaat Goedkeuren]
    B -->|LOCKED| C[System: Weekstaat Genereren]
    C -->|DRAFT| D[Kantoor: Weekstaat Goedkeuren]
    D -->|APPROVED| E[System: Opdrachtbon Genereren]
    E -->|DRAFT| F[Kantoor: Opdrachtbon Verzenden]
    F -->|SENT| G[Client: Opdrachtbon Bekijken]
    G --> H[Client: Digitaal Ondertekenen]
    H -->|APPROVED| I[Kantoor: Zie Goedkeuring]
    I --> J[Kantoor: Genereer Factuur]
    J -->|DRAFT| K[Kantoor: Controleer Factuur]
    K -->|SENT| L[System: Verzend Email naar Client]
    L --> M[Client: Ontvangt Factuur]
```

## Verificatie Stappen & Guardrails

### 2-Step Verification Punten
1. **Dagstaat Approval**: Kantoor keurt dagstaat goed
2. **Weekstaat Approval**: Kantoor keurt weekstaat goed
3. **Opdrachtbon Verzending**: Kantoor verzendt naar client
4. **Client Approval**: Client keurt goed met handtekening
5. **Factuur Verzending**: Kantoor verzendt factuur

### Human-in-the-Loop Guardrails
- Elke status wijziging vereist expliciete actie
- Geen automatische status progressie zonder approval
- Complete audit trail voor compliance
- Rollback mogelijkheid bij afwijzing
- Expiry dates voorkom onbepaalde wachttijden
- Email notificaties bij elke belangrijke stap

## Toekomstige Volledige Automatisering

Het systeem is ontworpen voor toekomstige automatisering:

### Niveau 1: Huidig (Semi-Automatisch)
- Manuele goedkeuringen op elk punt
- Automatische berekeningen en data overdracht
- Email notificaties

### Niveau 2: Smart Automation (Toekomst)
- Auto-approval voor vertrouwde voormannen
- Auto-approval voor kleine bedragen (< drempelwaarde)
- Automatische factuur verzending voor vaste clients
- Nog steeds menselijke review voor uitzonderingen

### Niveau 3: Volledige Automatisering (Toekomst)
- ML model voor anomalie detectie
- Automatische workflow van dagstaat tot factuur
- Menselijke interventie alleen bij afwijkingen
- Real-time dashboards en rapportage

**Ontwerp Principes voor Toekomst**:
- ✅ Alle stappen zijn geautomatiseerd mogelijk
- ✅ Audit trail blijft compleet
- ✅ Guardrails zijn configureerbaar (niet hardcoded)
- ✅ Workflow is state-machine gebaseerd
- ✅ API-first design voor integraties
- ✅ Event-driven architecture voor notificaties

## Status: Huidige Implementatie

### ✅ Volledig Geïmplementeerd
- Dagstaat workflow (DRAFT → SUBMITTED → LOCKED)
- Weekstaat workflow (DRAFT → APPROVED)
- Opdrachtbon workflow (DRAFT → SENT → APPROVED/REJECTED)
- Client portal authenticatie
- Digital signature infrastructure
- RLS policies en security

### ⚠️ Gedeeltelijk Geïmplementeerd
- Invoice management (ZZP invoices exist, maar geen link naar work orders)
- Email notificaties (infrastructure exists, maar niet volledig geïntegreerd)
- Signature capture (component exists, integration needs verification)

### 🔴 Nog Te Implementeren
1. **Automatische Opdrachtbon Generatie**: Van approved weekstaat naar work order
2. **Opdrachtbon → Factuur Conversie**: Button met automatische data overname
3. **Geautomatiseerde Email Verzending**: Voor invoices
4. **Complete Invoice Workflow**: Link tussen work order en invoice
5. **Dashboard voor Workflow Status**: Real-time overzicht van alle stappen
6. **Notifications Center**: Centraal punt voor alle notificaties
7. **Expiry Monitoring**: Automatische status update voor verlopen work orders
8. **Reporting & Analytics**: Workflow performance metrics
