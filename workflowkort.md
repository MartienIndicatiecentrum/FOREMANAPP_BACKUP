Huidige Workflow: Dagstaat → Opdrachtbon

  Stap 1: Voorman Dagstaat ✅ (100% compleet)

  - Locatie: src/components/foreman/TimesheetForm.tsx
  - Status flow: DRAFT → SUBMITTED
  - Wat werkt:
    - Voorman vult dagstaat in met medewerkers, uren, materieel
    - Opslaan als concept mogelijk
    - Indienen naar kantoor

  Stap 2: Kantoor Goedkeuring ✅ (100% compleet)

  - Locatie: src/components/office/TimesheetOverview.tsx
  - Status flow: SUBMITTED → LOCKED
  - Wat werkt:
    - Kantoor ziet ingediende dagstaten
    - Controleert uren, medewerkers, materieel
    - Batch approval mogelijk
    - Groepering per week en project

  Stap 3: Weekstaat Generatie ✅ (95% compleet)

  - Locatie: src/components/office/WeeklyStatementGenerator.tsx
  - Status flow: DRAFT → APPROVED
  - Wat werkt:
    - Systeem groepeert goedgekeurde dagstaten (LOCKED) per project/week
    - Automatische berekening: totale uren, kosten, BTW
    - Kantoor genereert weekstaat via interface
    - Kantoor keurt weekstaat goed
  - ⚠️ Wat mist: Automatische email notificatie bij approval

  Stap 4: Opdrachtbon Generatie 🔴 KRITIEK GAP (90% compleet)

  - Locatie: src/components/office/WorkOrderManagement.tsx
  - Status flow: DRAFT → SENT
  - Wat werkt:
    - Opdrachtbon infrastructure bestaat
    - Work order numbering (WO-YYYY-0001)
    - BTW berekening
    - Client portal access
    - Digital signature infrastructure (80%)
  - 🔴 KRITIEKE MISSING FEATURE:
  ❌ Automatische opdrachtbon generatie uit approved weekstaat

  Huidig proces:
  Approved Weekstaat → Kantoor moet HANDMATIG opdrachtbon aanmaken
                     → Alle data handmatig invullen
                     → Hoog risico op fouten

  Gewenst proces:
  Approved Weekstaat → [Button: "Genereer Opdrachtbon"]
                     → Automatisch opdrachtbon met vooringevulde data
                     → Kantoor controleert en verzendt

  Stap 5: Client Goedkeuring ✅ (95% compleet)

  - Locatie: src/components/client/WorkOrderDetail.tsx
  - Status flow: SENT → APPROVED/REJECTED
  - Wat werkt:
    - Client portal met veilige toegang (RLS)
    - Client ziet opdrachtbon details
    - PDF download mogelijk
    - Audit trail (VIEWED, DOWNLOADED, APPROVED)
  - ⚠️ Wat mist: Email notificaties bij verzending/goedkeuring

  ---
  Kritieke Bevindingen

  ✅ Wat volledig werkt:

  1. Dagstaat workflow (voorman → kantoor)
  2. Weekstaat generatie en approval
  3. Opdrachtbon infrastructure
  4. Client portal en security

  🔴 Kritieke gaps:

  1. Automatische Opdrachtbon Generatie (HOOGSTE PRIORITEIT)
    - Momenteel: Handmatig werk, fouten, inefficiënt
    - Impact: 5-10 minuten → 1-2 minuten, elimineert fouten
    - Effort: 4-6 uur ontwikkeling
  2. Email Notificaties Systeem
    - Geen emails bij status changes
    - Client weet niet wanneer opdrachtbon beschikbaar is
    - Effort: 12-16 uur ontwikkeling
  3. Digital Signature Integratie
    - Component bestaat maar niet volledig geïntegreerd
    - Effort: 4-6 uur ontwikkeling

  ---
  Samenvatting Status

  | Workflow Stap         | Status | Blocker                |
  |-----------------------|--------|------------------------|
  | Dagstaat indienen     | ✅ 100% | Geen                   |
  | Kantoor goedkeuring   | ✅ 100% | Geen                   |
  | Weekstaat genereren   | ✅ 95%  | Email notificaties     |
  | Opdrachtbon genereren | 🔴 90% | Automatische generatie |
  | Client goedkeuring    | ✅ 95%  | Email notificaties     |

  De workflow is 70-80% compleet, maar de kritieke gap zit in de automatische conversie van
  weekstaat naar opdrachtbon.

  Wil je dat ik deze missing feature implementeer?
Dagstaat indienen
Kantoor goedkeuring
| Weekstaat genereren 
 Opdrachtbon genereren
Client goedkeuring