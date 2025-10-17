# Analyse Workflow - VoormanApp

## Executive Summary

De VoormanApp heeft een solide basis met ongeveer **70-80% van de gewenste workflow al geïmplementeerd**. De kern infrastructuur bestaat, maar kritieke verbindingen tussen work orders en invoices ontbreken. Dit document analyseert wat bestaat, wat nog moet gebeuren, en prioriteiten.

---

## Wat Al Bestaat (✅ Implemented)

### 1. Dagstaat (Timesheet) Workflow - **100% Complete**

**Database**: `public.timesheets`
**Status Flow**: DRAFT → SUBMITTED → LOCKED

**Componenten**:
- ✅ `src/components/foreman/TimesheetForm.tsx` - Formulier voor voorman
- ✅ `src/components/foreman/TimesheetList.tsx` - Lijst van dagstaten
- ✅ `src/components/foreman/TimesheetDetail.tsx` - Details bekijken
- ✅ `src/components/office/TimesheetOverview.tsx` - Kantoor approval interface

**Features**:
- ✅ Medewerker uren registratie
- ✅ Materieel gebruik registratie
- ✅ ZZP (freelancer) markering
- ✅ Batch approval voor kantoor
- ✅ Status filtering (Te Verwerken, Goedgekeurd, Alle)
- ✅ Groeperen per week en project
- ✅ Automatic grouping voor weekstaat generatie

**Kwaliteit**: **Excellent** - Volledig functioneel, goede UX, efficiënte queries

---

### 2. Weekstaat (Weekly Statement) Workflow - **95% Complete**

**Database**: `kantoor.weekly_statements`
**Status Flow**: DRAFT → APPROVED

**Componenten**:
- ✅ `src/components/office/WeeklyStatementGenerator.tsx` - Genereer weekstaat
- ✅ `src/components/office/WeeklyStatementList.tsx` - Lijst van weekstaten
- ✅ `src/components/office/WeeklyStatementDetail.tsx` - Details en approval

**Features**:
- ✅ Automatische berekening van totalen (uren, kosten)
- ✅ BTW berekening
- ✅ Overtime hours tracking
- ✅ Staff en machine kosten splitsen
- ✅ View-based data access voor performance
- ✅ Approval workflow

**Missing (5%)**:
- ⚠️ Automatische trigger naar work order generatie (moet handmatig)
- ⚠️ Email notificatie bij approval

**Kwaliteit**: **Excellent** - Bijna compleet, alleen automatisering ontbreekt

---

### 3. Opdrachtbon (Work Order) Workflow - **90% Complete**

**Database**: `kantoor.work_orders`
**Status Flow**: DRAFT → SENT → APPROVED/REJECTED/EXPIRED

**Componenten**:
- ✅ `src/components/office/WorkOrderManagement.tsx` - Kantoor interface
- ✅ `src/components/office/WorkOrderDetailDialog.tsx` - Details dialog
- ✅ `src/components/pdf/WorkOrderPDF.tsx` - PDF generatie
- ✅ `src/components/client/WorkOrderList.tsx` - Client portal lijst
- ✅ `src/components/client/WorkOrderDetail.tsx` - Client approval interface

**Features**:
- ✅ Work order number generation (WO-YYYY-0001)
- ✅ Auto-BTW calculation triggers
- ✅ Expiry date management (7 dagen in code, 14 in schema - inconsistent)
- ✅ Status badges en visual feedback
- ✅ Client portal access met RLS
- ✅ Digital signature infrastructure

**Missing (10%)**:
- 🔴 **Automatische generatie van work order uit approved weekly statement** (kritiek!)
- ⚠️ Email notificaties bij SENT en APPROVED/REJECTED
- ⚠️ Expiry date inconsistentie (7 vs 14 dagen)
- ⚠️ Automatic expiry monitoring en status update

**Kwaliteit**: **Good** - Goed gebouwd, maar mist kritieke automatisering

---

### 4. Client Portal - **95% Complete**

**Database**: `kantoor.client_portal_users`, `kantoor.client_access`, `kantoor.client_approvals`

**Componenten**:
- ✅ `src/pages/ClientPortal.tsx` - Main portal page
- ✅ `src/pages/ClientPortalAuth.tsx` - Login page
- ✅ `src/pages/ClientPortalRegister.tsx` - Registration (indien toegestaan)
- ✅ `src/hooks/useClientPortalAuth.tsx` - Auth hook
- ✅ `src/components/client/WorkOrderList.tsx` - Work order lijst
- ✅ `src/components/client/WorkOrderDetail.tsx` - Approval interface

**Features**:
- ✅ Separate authentication voor clients
- ✅ Multi-client access per user
- ✅ RLS policies voor veilige data isolatie
- ✅ Audit trail (VIEWED, DOWNLOADED, APPROVED, REJECTED)
- ✅ Permission-based access (can_approve, can_reject)

**Missing (5%)**:
- ⚠️ Email notificaties naar client bij nieuwe work orders
- ⚠️ Password reset workflow (infrastructure exists, UI missing)
- ⚠️ Email verification workflow

**Kwaliteit**: **Excellent** - Veilig, goed geïsoleerd, goede UX

---

### 5. Digital Signature System - **80% Complete**

**Database**: `kantoor.work_orders.signature_url`, `kantoor.client_approvals.signature_url`
**Storage**: Supabase Storage - Signatures bucket

**Componenten**:
- ✅ `src/components/ui/signature-pad.tsx` - Signature canvas component
- ✅ Migration voor signature storage

**Features**:
- ✅ Signature pad component (signature_pad library)
- ✅ Storage infrastructure
- ✅ Signature metadata tracking (IP, user agent)

**Missing (20%)**:
- 🔴 **Integratie in client work order approval** (component exists, maar niet fully integrated)
- ⚠️ Signature validation
- ⚠️ Signature display in office view
- ⚠️ Signature in PDF export

**Kwaliteit**: **Good** - Infrastructure solid, integration incomplete

---

### 6. Database Schema & Security - **100% Complete**

**Schemas**:
- ✅ `public` - Master data (clients, projects, locations, staff, machines)
- ✅ `voorman` - Foreman data (timesheets, entries)
- ✅ `kantoor` - Office data (weekly_statements, work_orders, invoices)

**Security**:
- ✅ Row Level Security (RLS) enabled op alle tables
- ✅ Comprehensive policies voor office/foreman/client access
- ✅ `can_access_schema()` helper function
- ✅ Role-based access functions (`has_role()`)
- ✅ Audit trail met immutable logs

**Functions & Triggers**:
- ✅ `generate_work_order_number()` - Auto work order numbers
- ✅ `calculate_btw()` - BTW calculation
- ✅ `update_updated_at_column()` - Timestamp management
- ✅ Auto-calculation triggers voor work orders
- ✅ Auto-date management triggers

**Kwaliteit**: **Excellent** - Enterprise-grade security en data model

---

## Wat Nog Moet Gebeuren (🔴 To Implement)

### PRIORITEIT 1: Kritieke Workflow Gaps

#### 1.1 Automatische Work Order Generatie uit Weekstaat - **CRITICAL**

**Probleem**:
- Kantoor moet handmatig work order aanmaken
- Veel data entry fouten mogelijk
- Inefficiënt workflow

**Oplossing**:
```typescript
// In WeeklyStatementDetail.tsx
const handleGenerateWorkOrder = async (weeklyStatementId: string) => {
  // 1. Validate weekly statement is APPROVED
  // 2. Check if work order already exists
  // 3. Create work order with auto-filled data:
  //    - Copy all amounts from weekly statement
  //    - Get client_id from project
  //    - Generate work order number
  //    - Set status to DRAFT
  // 4. Redirect to work order management
}
```

**Files to Create/Modify**:
- `src/components/office/WeeklyStatementDetail.tsx` - Add button
- `src/lib/api.ts` - Add `generateWorkOrder()` function
- Database: Check for existing work order before creation

**Effort**: 4-6 uur
**Impact**: HIGH - Elimineert belangrijkste handmatige stap

---

#### 1.2 Work Order → Invoice Conversie - **CRITICAL**

**Probleem**:
- Geen link tussen approved work order en invoice
- Invoice moet handmatig worden aangemaakt
- Data moet opnieuw worden ingevoerd

**Oplossing**:
```typescript
// In WorkOrderManagement.tsx or WorkOrderDetailDialog.tsx
const handleGenerateInvoice = async (workOrderId: string) => {
  // 1. Validate work order is APPROVED
  // 2. Check if invoice already exists for this work order
  // 3. Create invoice with auto-filled data:
  //    - Client details (name, address, KVK, BTW)
  //    - Amounts from work order
  //    - Line items from weekly statement
  //    - Auto-generate invoice number
  //    - Calculate due date (invoice_date + payment_terms_days)
  //    - Set status to DRAFT
  // 4. Open invoice for review
}
```

**Database Changes Needed**:
```sql
-- Add work_order_id to invoices table
ALTER TABLE kantoor.invoices
ADD COLUMN work_order_id UUID REFERENCES kantoor.work_orders(id);

-- Add constraint: one invoice per work order
ALTER TABLE kantoor.invoices
ADD CONSTRAINT unique_invoice_per_work_order UNIQUE (work_order_id);
```

**Files to Create/Modify**:
- `src/components/office/WorkOrderManagement.tsx` - Add "Genereer Factuur" button
- `src/lib/api.ts` - Add `generateInvoice()` function
- Database migration - Add work_order_id column
- `src/components/office/InvoiceManagement.tsx` - New component or extend existing

**Effort**: 8-12 uur
**Impact**: VERY HIGH - Completes end-to-end workflow

---

#### 1.3 Geautomatiseerde Email Verzending - **HIGH PRIORITY**

**Probleem**:
- Geen email notificaties
- Clients weten niet wanneer work orders beschikbaar zijn
- Kantoor moet handmatig emails sturen

**Oplossing**:
- Supabase Edge Functions voor email sending
- Email templates voor verschillende scenarios
- Automatic triggering op status changes

**Email Scenarios**:
1. Work order SENT → Email naar client
2. Work order APPROVED → Email naar kantoor
3. Work order REJECTED → Email naar kantoor
4. Work order EXPIRED → Email naar kantoor
5. Invoice SENT → Email naar client met PDF

**Files to Create**:
- `supabase/functions/send-work-order-email/index.ts` - Edge function
- `supabase/functions/send-invoice-email/index.ts` - Edge function
- Email templates (HTML) voor elk scenario
- Database triggers or application logic voor email triggering

**Effort**: 12-16 uur
**Impact**: HIGH - Completeert communication loop

---

### PRIORITEIT 2: Verbeteringen & Optimalisaties

#### 2.1 Signature Integratie in Client Approval

**Status**: Component exists, integration incomplete

**Tasks**:
- Voeg signature pad toe aan `WorkOrderDetail.tsx` (client view)
- Upload signature naar Supabase Storage bij approval
- Display signature in office view
- Include signature in PDF export

**Effort**: 4-6 uur
**Impact**: MEDIUM - Versterkt juridische geldigheid

---

#### 2.2 Expiry Date Inconsistentie Oplossen

**Probleem**:
- Schema zegt 14 dagen
- Code gebruikt 7 dagen
- Geen automatische expiry monitoring

**Oplossing**:
- Bepaal gewenste expiry period (voorstel: 7 dagen, updatable)
- Update alle code naar consistent gebruik
- Implement background job voor automatic expiry detection
- Set status to EXPIRED when past expiry date

**Effort**: 2-3 uur
**Impact**: LOW-MEDIUM - Consistentie en compliance

---

#### 2.3 Workflow Dashboard

**Beschrijving**: Real-time overzicht van workflow status

**Features**:
- Aantal pending items per stap
- Gemiddelde doorlooptijd per stap
- Bottleneck detectie
- Overdue/expiring work orders
- KPIs (cycle time, approval rate, etc.)

**Effort**: 8-12 uur
**Impact**: MEDIUM - Verbetert management visibility

---

#### 2.4 Notifications Center

**Beschrijving**: Centraal punt voor alle notificaties in de app

**Features**:
- Bell icon met unread count
- Notifications feed
- Mark as read/unread
- Filter per type (work orders, invoices, etc.)
- Link naar relevant item

**Effort**: 6-8 uur
**Impact**: MEDIUM - Verbetert user experience

---

### PRIORITEIT 3: Toekomstige Features

#### 3.1 Payment Tracking

**Beschrijving**: Track invoice payment status

**Features**:
- Payment status (SENT, PAID, OVERDUE)
- Payment date tracking
- Automatic overdue detection
- Payment reminders

**Effort**: 8-10 uur
**Impact**: LOW-MEDIUM - Verbetert financial management

---

#### 3.2 Automated Approval Rules

**Beschrijving**: Configureerbare auto-approval voor trusted scenarios

**Features**:
- Auto-approve timesheets from trusted foremen
- Auto-approve work orders below threshold amount
- Auto-approve recurring clients
- Override controls for exceptions

**Effort**: 12-16 uur
**Impact**: MEDIUM-HIGH - Reduces manual work significantly

---

#### 3.3 Advanced Reporting

**Beschrijving**: Uitgebreide rapportage en analytics

**Features**:
- Weekly/monthly revenue reports
- Client profitability analysis
- Foreman performance metrics
- Project cost analysis
- Export naar Excel/CSV

**Effort**: 16-20 uur
**Impact**: MEDIUM - Business intelligence features

---

## Implementation Roadmap

### Phase 1: Complete Core Workflow (MVP) - **2-3 Weeks**

**Week 1**:
- ✅ Task 1: Automatische work order generatie uit weekstaat (4-6u)
- ✅ Task 2: Database migration - add work_order_id to invoices (1-2u)
- ✅ Task 3: Work order → Invoice conversie functionaliteit (8-12u)

**Week 2**:
- ✅ Task 4: Email infrastructure setup (Supabase Edge Functions) (4-6u)
- ✅ Task 5: Email templates voor work orders (4-6u)
- ✅ Task 6: Email templates voor invoices (2-4u)

**Week 3**:
- ✅ Task 7: Signature integration in client approval (4-6u)
- ✅ Task 8: Expiry date consistency fix (2-3u)
- ✅ Task 9: Testing end-to-end workflow (4-6u)
- ✅ Task 10: Bug fixes en polish (4-6u)

**Deliverable**: Volledig werkende workflow van dagstaat tot factuur verzending

---

### Phase 2: Optimalisaties & UX Improvements - **1-2 Weeks**

**Week 4**:
- Task 11: Workflow dashboard (8-12u)
- Task 12: Notifications center (6-8u)
- Task 13: Signature display in office view en PDF (3-4u)

**Week 5 (Optional)**:
- Task 14: Performance optimalisaties (query tuning, caching) (6-8u)
- Task 15: Mobile responsive improvements (4-6u)
- Task 16: Accessibility improvements (4-6u)

**Deliverable**: Geoptimaliseerde workflow met verbeterde UX

---

### Phase 3: Advanced Features - **2-3 Weeks** (Future)

**Week 6-8**:
- Task 17: Payment tracking (8-10u)
- Task 18: Automated approval rules (12-16u)
- Task 19: Advanced reporting (16-20u)
- Task 20: API endpoints voor externe integraties (8-12u)

**Deliverable**: Enterprise-grade features en integraties

---

## Technical Debt & Refactoring Opportunities

### 1. Query Performance

**Current State**: Sommige queries zijn complex met multiple JOINs

**Improvement Opportunities**:
- Materialized views voor frequently accessed data
- Query result caching (React Query)
- Index optimization voor common queries
- Pagination voor large datasets

**Effort**: 4-6 uur
**Priority**: MEDIUM

---

### 2. Code Duplication

**Current State**: Sommige components delen vergelijkbare logic

**Improvement Opportunities**:
- Extract shared hooks (`useWorkOrderManagement`, `useWeeklyStatementGeneration`)
- Shared utility functions voor data transformations
- Reusable status badge components
- Centralized API functions

**Effort**: 6-8 uur
**Priority**: LOW-MEDIUM

---

### 3. Error Handling

**Current State**: Error handling is basic met toast notifications

**Improvement Opportunities**:
- Centralized error handling service
- Error boundary components
- Retry logic voor failed API calls
- Better user-facing error messages
- Error logging en monitoring

**Effort**: 4-6 uur
**Priority**: MEDIUM

---

### 4. Testing Coverage

**Current State**: Geen automated tests visible

**Improvement Opportunities**:
- Unit tests voor utility functions
- Integration tests voor API calls
- E2E tests voor kritieke workflows (Playwright)
- Component tests (React Testing Library)

**Effort**: 16-24 uur
**Priority**: MEDIUM-HIGH (voor production deployment)

---

## Dependencies & External Services

### Current Dependencies
- ✅ Supabase (Database, Auth, Storage)
- ✅ React + TypeScript
- ✅ TanStack React Query (data fetching)
- ✅ date-fns (date manipulation)
- ✅ signature_pad (digital signatures)
- ✅ lucide-react (icons)
- ✅ shadcn/ui (UI components)

### Required for Complete Workflow
- 🔴 **Email Service**: Supabase Edge Functions + Resend/SendGrid/Mailgun
- 🔴 **PDF Generation**: Existing (WorkOrderPDF.tsx), needs extension for invoices
- ⚠️ **Monitoring/Logging**: Sentry or similar for production

---

## Cost Estimation

### Phase 1 (MVP) - Core Workflow Completion
- **Development**: 80-100 uur @ €75-100/uur = **€6,000 - €10,000**
- **Testing**: 20-30 uur @ €75-100/uur = **€1,500 - €3,000**
- **Total Phase 1**: **€7,500 - €13,000**

### Phase 2 (Optimizations) - Optional
- **Development**: 40-60 uur @ €75-100/uur = **€3,000 - €6,000**
- **Testing**: 10-15 uur @ €75-100/uur = **€750 - €1,500**
- **Total Phase 2**: **€3,750 - €7,500**

### Phase 3 (Advanced Features) - Future
- **Development**: 80-120 uur @ €75-100/uur = **€6,000 - €12,000**
- **Testing**: 20-30 uur @ €75-100/uur = **€1,500 - €3,000**
- **Total Phase 3**: **€7,500 - €15,000**

### **Grand Total (All Phases)**: €18,750 - €35,500

---

## Risk Analysis

### HIGH RISK
1. **Email Deliverability**: Email kunnen in spam folder terechtkomen
   - Mitigation: Proper email authentication (SPF, DKIM, DMARC)

2. **Work Order Expiry Handling**: Clients missen deadline
   - Mitigation: Reminder emails, automatic extensions op verzoek

3. **Data Migration**: Existing data moet compatible blijven
   - Mitigation: Thorough testing, rollback plan

### MEDIUM RISK
1. **Client Portal Adoption**: Clients gebruiken portal niet
   - Mitigation: Training, email support, fallback to manual process

2. **Performance**: Complex queries kunnen slow worden met veel data
   - Mitigation: Query optimization, caching, pagination

3. **Mobile Usage**: Clients gebruiken mobile devices
   - Mitigation: Responsive design testing, mobile-first approach

### LOW RISK
1. **Browser Compatibility**: Signature pad werkt niet in alle browsers
   - Mitigation: Polyfills, fallback to upload option

2. **Storage Costs**: Signatures en PDFs nemen ruimte in
   - Mitigation: Compression, retention policies, archiving

---

## Conclusie

De VoormanApp heeft een **solide basis** met goede database design en security. De **kritieke gaps** zijn:

1. 🔴 **Automatische work order generatie** (hoogste prioriteit)
2. 🔴 **Work order → invoice conversie** (hoogste prioriteit)
3. 🔴 **Email notificaties** (hoge prioriteit)

Met **Phase 1 implementatie (2-3 weken)** kan de complete workflow operational zijn. De **ROI is hoog** omdat het veel handmatig werk elimineert en fouten voorkomt.

**Aanbeveling**: Start met Phase 1 voor MVP, evalueer resultaten, en besluit dan over Phase 2 en 3 based on business needs.
