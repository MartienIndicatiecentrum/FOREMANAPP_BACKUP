# 🏗️ VoormanApp - Volledig Project Overzicht

**Versie:** 2.0.0  
**Laatste update:** 2025-01-26  
**Status:** Production Ready  
**Project type:** Progressive Web App (PWA) + Mobile App

---

## 📋 Inhoudsopgave

1. [Project Beschrijving](#project-beschrijving)
2. [Technologie Stack](#technologie-stack)
3. [Applicatie Architectuur](#applicatie-architectuur)
4. [Gebruikersrollen](#gebruikersrollen)
5. [Hoofdfunctionaliteiten](#hoofdfunctionaliteiten)
6. [Database Structuur](#database-structuur)
7. [Frontend Componenten](#frontend-componenten)
8. [Backend & API](#backend--api)
9. [Security & Beveiliging](#security--beveiliging)
10. [Deployment & Infrastructure](#deployment--infrastructure)
11. [Development Workflow](#development-workflow)

---

## 🎯 Project Beschrijving

**VoormanApp** (ook wel BouwApp genoemd) is een professioneel tijdregistratie en facturatie systeem specifiek ontwikkeld voor de bouwsector. De applicatie bestaat uit drie hoofdportalen:

1. **Voorman Portaal** - Mobiele interface voor voormannen om dagstaten in te vullen
2. **Kantoor Portaal** - Web-interface voor administratie, facturatie en beheer
3. **Klant Portaal** - Web-interface voor klanten om werkopdrachten te bekijken en facturen te downloaden

### 🎯 Kernfunctionaliteiten

- ✅ **Urenregistratie** per locatie, project en medewerker
- ✅ **Automatische kostenberekening** met flexibele tariefkaarten
- ✅ **Werkstroombeheer** van concept tot facturatie
- ✅ **ZZP-ondersteuning** voor externe medewerkers
- ✅ **Offline-first** met PWA support
- ✅ **Multi-platform** (Web, Android via Capacitor)
- ✅ **Real-time synchronisatie** via Supabase
- ✅ **Documentbeheer** met PDF generatie
- ✅ **E-mail integratie** voor factuur versturen

### 🎯 Business Case

De app lost de volgende problemen op:
- 📝 Handmatige papieren dagstaten → Digitale automatische registratie
- 💰 Complexe tariefbeheer → Centrale tariefkaarten
- 📊 Gebrekkige rapportage → Real-time dashboards
- ⏱️ Tijdrovende facturatie → Automatische factuurgeneratie
- 📱 Mobiele toegankelijkheid → PWA op elk apparaat

---

## 🛠️ Technologie Stack

### Frontend Technologies

#### Core Framework
- **React 18.3.1** - UI framework met modern hooks
- **TypeScript 5.8.3** - Type-safe development
- **Vite 5.4.19** - Build tool en dev server

#### UI Component Library
- **shadcn/ui** - Radix UI based component library
- **Radix UI Primitives** (25+ components)
  - Dialog, Dropdown, Select, Tabs, Toast, etc.
- **Lucide React 0.462.0** - Icon library
- **Tailwind CSS 3.4.17** - Utility-first CSS
- **tailwindcss-animate** - Animation utilities

#### State Management & Data Fetching
- **TanStack Query (React Query) 5.83.0** - Server state management
- **React Router DOM 6.30.1** - Client-side routing
- **React Hook Form 7.61.1** - Form management
- **Zod 3.25.76** - Schema validation

#### Additional Libraries
- **date-fns 3.6.0** - Date manipulation
- **jspdf 3.0.3** + **jspdf-autotable 5.0.2** - PDF generation
- **@react-pdf/renderer 4.3.1** - React PDF components
- **resend 6.2.2** - Transactional emails
- **Sonner 1.7.4** - Toast notifications
- **recharts 2.15.4** - Chart library
- **react-signature-canvas** - Signature capture

### Backend & Database

#### Database Platform
- **Supabase** - Backend-as-a-Service
  - **PostgreSQL 17** - Relational database
  - **Supabase Auth** - Authentication & authorization
  - **Row Level Security (RLS)** - Database-level security
  - **Real-time Subscriptions** - Live updates
  - **Storage API** - File management
  - **Edge Functions** - Serverless functions (TypeScript)

#### API Integration
- **@supabase/supabase-js 2.74.0** - Official Supabase client
- **pg 8.16.3** - PostgreSQL driver (for scripts)

### Mobile & PWA

#### Mobile Framework
- **Capacitor 7.4.3**
  - `@capacitor/core`
  - `@capacitor/cli`
  - `@capacitor/android` - Android platform

#### PWA Features
- **Vite PWA Plugin 1.0.3**
  - Service Worker implementation
  - Offline support
  - App manifest
  - Cache strategies (CacheFirst, NetworkFirst, NetworkOnly)
  - Background sync

### Development Tools

#### Testing
- **@playwright/test 1.56.1** - E2E testing framework
  - Cross-browser testing (Chrome, Firefox, WebKit)
  - Mobile testing (Chrome Mobile, Safari Mobile)
  - Accessibility testing (@axe-core/playwright)
  - Performance testing

#### Code Quality
- **ESLint 9.32.0** - Linting
- **TypeScript ESLint 8.38.0** - Type-aware linting
- **ESLint React plugins** - React-specific rules

#### Build & Dev Tools
- **@vitejs/plugin-react-swc 3.11.0** - React SWC compiler
- **vite-plugin-pwa** - PWA support
- **lovable-tagger** - Component tagging for Lovable platform

### Infrastructure & Deployment

#### Hosting
- **Vercel** (voor production deployment)
- **Netlify** (alternative hosting)
- **Supabase Cloud** - Managed database hosting

#### Additional Services
- **Resend API** - Email delivery
- **Mailjet 6.0.9** - Alternative email service
- **Nodemailer 7.0.10** - Email utility

---

## 🏗️ Applicatie Architectuur

### Architectuur Patroon

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │    Pages     │  │ Components  │  │    Hooks    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│  ┌──────────────────────────────────────────────┐  │
│  │           React Query (State)                  │  │
│  └────────────────────────────────────────────────┘  │
└────────────────────────┬───────────────────────────────┘
                         │
                         │ REST API
                         ▼
┌─────────────────────────────────────────────────────────┐
│              Supabase Backend                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Database   │  │     Auth     │  │   Storage   │  │
│  │  (PostgreSQL)│  │  (Supabase)  │  │   (Files)   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│  ┌───────────────────────────────────────────────────┐  │
│  │         Edge Functions (Serverless)              │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Directory Structuur

```
foremanapp/
├── src/
│   ├── components/          # React components
│   │   ├── auth/           # Authentication components
│   │   ├── client/          # Client portal components
│   │   ├── foreman/         # Foreman-specific components
│   │   ├── office/          # Office/admin components
│   │   ├── workflow/        # Workflow navigation
│   │   └── ui/              # Shared UI components (shadcn)
│   ├── hooks/               # Custom React hooks
│   │   ├── useAuth.tsx      # Authentication logic
│   │   ├── useUserRole.ts   # Role management
│   │   └── use-mobile.tsx   # Responsive hooks
│   ├── pages/               # Page components
│   │   ├── AdminPanel.tsx
│   │   ├── ClientPortal.tsx
│   │   ├── Foreman.tsx
│   │   └── Office.tsx
│   ├── lib/                 # Utility functions
│   │   ├── api.ts          # API calls
│   │   ├── pdf-utils.ts    # PDF generation
│   │   ├── resend-client.ts # Email setup
│   │   └── utils.ts        # Helper functions
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts   # Supabase client
│   │       └── types.ts    # Type definitions
│   └── config/             # Configuration
├── supabase/
│   ├── migrations/          # Database migrations
│   ├── functions/           # Edge functions
│   │   ├── send-invoice/
│   │   └── send-timesheet-email/
│   └── seed.sql            # Seed data
├── public/                  # Static assets
└── android/                 # Capacitor Android config
```

### Component Architecture

```
App.tsx
├── Auth.tsx (Authentication)
├── Index.tsx (Landing)
├── Foreman.tsx (Foreman Portal)
│   ├── TimesheetList
│   ├── TimesheetForm
│   └── TimesheetDetail
├── Office.tsx (Office Portal)
│   ├── OfficeDashboard
│   ├── TimesheetOverview
│   ├── WorkOrderManagement
│   ├── RateCardManager
│   └── StaffManagement
└── ClientPortal.tsx (Client Portal)
    ├── WorkOrderList
    └── WorkOrderDetail
```

---

## 👥 Gebruikersrollen

### 🔨 FOREMAN (Voorman)
**Doelgroep:** Werkvoerder op locatie

**Rechten:**
- ✅ Eigen dagstaten aanmaken en bewerken
- ✅ Medewerkers en materieel registreren
- ✅ Overtime uren invoeren
- ✅ Eigen dagstaten bekijken en indienen
- ✅ BIjlagen toevoegen (foto's, PDF's)

**Restricties:**
- ❌ Geen toegang tot tariefkaarten
- ❌ Geen andere voormannen hun dagstaten
- ❌ Geen facturatie functionaliteit
- ❌ Kan dagstaten niet verwijderen na indiening

**Access Levels:**
- Read own timesheets
- Write own timesheets
- Read own timesheet entries
- No access to rates
- No access to work orders

### 🏢 OFFICE (Kantoor)
**Doelgroep:** Administratieve medewerkers

**Rechten:**
- ✅ Alle dagstaten bekijken en verwerken
- ✅ Dagstaten vergrendelen (LOCKED status)
- ✅ Afrekenstaten genereren
- ✅ Tarieven beheren (rate cards)
- ✅ ZZP facturen beheren
- ✅ Klanten en projecten beheren
- ✅ Personeelsbeheer
- ✅ Dashboard met statistieken

**Access Levels:**
- Read all timesheets
- Lock/unlock timesheets
- Manage rate cards
- Generate invoices
- Manage staff
- Manage clients/projects/locations

### 👑 ADMIN (Beheerder)
**Doelgroep:** Systeembeheerders

**Rechten:**
- ✅ Alle OFFICE rechten
- ✅ Gebruikersbeheer (rollen toekennen)
- ✅ Database onderhoud
- ✅ Systeeminstellingen
- ✅ RLS policy management
- ✅ Volledige data toegang

**Access Levels:**
- Full system access
- User management
- Role assignment
- Database administration

### 🏠 CLIENT (Klant)
**Doelgroep:** Opdrachtgevers/cliënten

**Rechten:**
- ✅ Eigen werkopdrachten bekijken
- ✅ Facturen downloaden
- ✅ Project status volgen
- ✅ Werkopdracht details inzien

**Restricties:**
- ❌ Geen toegang tot dagstaten
- ❌ Geen toegang tot tarieven
- ❌ Geen toegang tot personeelsgegevens
- ❌ Alleen eigen projecten

---

## ⚡ Hoofdfunctionaliteiten

### 📱 Voorman Portaal

#### 1. Timesheet Management
- **Nieuwe dagstaat**
  - Datum, locatie, project selectie
  - Team selectie met functie toewijzing
  - Urenregistratie per medewerker
  - Overtime berekening (Ma-Vr +25%, Za +50%, Zo +100%)
  
- **Dagstaat bewerken**
  - Status: DRAFT → SUBMITTED → LOCKED
  - Edit toegang tot SUBMITTED status
  - Auto-save functionaliteit
  
- **Medewerkers**
  - Reguliere medewerkers (naam, telefoon, email)
  - ZZP medewerkers (extra: KVK, BTW, IBAN)
  - Functies: Voorman, Machinist, Grondwerker, Stratenmaker
  
- **Materieel Tracking**
  - Per uur of per dag tarief
  - Koppeling aan medewerkers
  - Standalone gebruik

#### 2. Timesheet Overzicht
- Geschiedenis van alle ingediende dagstaten
- Filtering op datum, status, locatie
- Detail weergave met volledige informatie
- Mogelijkheid tot terugzetten naar DRAFT voor wijzigingen

### 🏢 Kantoor Portaal

#### 1. Timesheet Overview
- Alle ingediende dagstaten van alle voormannen
- Bulk acties (select multiple, lock/unlock)
- Export functionaliteit
- Filtering en zoeken

#### 2. Work Order Management
- Werkopdrachten aanmaken en beheren
- Client koppeling
- Status tracking (concept → approved → invoiced)
- PDF generatie voor klanten
- E-mail verzenden naar klanten

#### 3. Rate Card Manager
- Flexibele tariefkaarten op verschillende niveaus:
  - **Global rates** - standaard tarieven
  - **Client rates** - klant-specifieke tarieven
  - **Custom hourly rates** - per project/locatie tarieven
- Functie-specifieke tarieven
- Machine tarieven
- Currency support (EUR)

#### 4. Staff Management
- Personeelsregister beheren
- Functie toewijzing
- ZZP beheer (bedrijfsgegevens)
- Inactief maken van medewerkers

#### 5. Invoice Generation
- **Weekly Statements** - afrekenstaten voor medewerkers
- **Client Invoices** - facturen voor opdrachtgevers
- **ZZP Invoices** - externe zzp facturatie
- PDF generatie met professional branding
- E-mail versturen via Resend API

#### 6. Dashboard & Analytics
- Real-time statistieken
- Charts met Recharts
- Revenue tracking
- Employee hours tracking
- Project progress

#### 7. Client/Project/Location Management
- Master data beheer
- Hiërarchische structuur (Client → Project → Location)
- CRUD operaties voor alle entiteiten

### 🏠 Klant Portaal

#### 1. Work Order Viewing
- Alle toegewezen werkopdrachten
- Status tracking per werkopdracht
- Filtreer op status, datum, project

#### 2. Invoice Access
- Facturen downloaden
- PDF preview in browser
- Historische facturen
- Status tracking (submitted, approved, paid)

#### 3. Project Tracking
- Real-time project status
- Werkzaamheden overzicht
- Communication tools

---

## 🗄️ Database Structuur

### Core Tables

#### Users & Authentication
```sql
auth.users
├── id (uuid, primary key)
├── email (text)
└── created_at (timestamp)

public.user_roles
├── user_id (uuid, FK to auth.users)
├── role (app_role enum: ADMIN, OFFICE, FOREMAN, CLIENT)
└── PRIMARY KEY (user_id, role)

public.staff
├── id (uuid, primary key)
├── user_id (uuid, FK to auth.users)
├── first_name (text)
├── last_name (text)
├── phone (text)
├── email (text)
├── function (function_type enum)
├── is_active (boolean)
└── is_zzp (boolean)
```

#### Projects & Locations
```sql
public.clients
├── id (uuid, primary key)
├── name (text)
├── contact_email (text)
└── is_active (boolean)

public.projects
├── id (uuid, primary key)
├── client_id (uuid, FK to clients)
├── name (text)
└── is_active (boolean)

public.locations
├── id (uuid, primary key)
├── project_id (uuid, FK to projects)
├── name (text)
└── address (text)
```

#### Timesheets
```sql
public.timesheets
├── id (uuid, primary key)
├── date (date)
├── location_id (uuid, FK to locations)
├── foreman_id (uuid, FK to staff)
├── status (timesheet_status enum)
├── total_hours (decimal)
├── total_amount (decimal)
├── created_at (timestamp)
└── updated_at (timestamp)

public.timesheet_entries
├── id (uuid, primary key)
├── timesheet_id (uuid, FK to timesheets)
├── employee_id (uuid, FK to staff)
├── hours (decimal)
├── overtime_enabled (boolean)
├── overtime_day (date)
├── overtime_hours (decimal)
└── custom_hourly_rate (decimal)
```

#### Machines & Rates
```sql
public.machines
├── id (uuid, primary key)
├── name (text)
├── rate_per_hour (decimal)
├── rate_per_day (decimal)
└── is_active (boolean)

public.machine_usage
├── id (uuid, primary key)
├── timesheet_id (uuid, FK to timesheets)
├── machine_id (uuid, FK to machines)
├── employee_id (uuid, FK to staff, nullable)
├── hours (decimal)
└── cost (decimal)

public.rate_cards
├── id (uuid, primary key)
├── scope (rate_scope enum: GLOBAL, CLIENT, CUSTOM)
├── client_id (uuid, FK to clients, nullable)
├── function (function_type enum)
├── rate_per_hour (decimal)
└── currency (text)
```

#### Work Orders & Invoicing
```sql
public.work_orders
├── id (uuid, primary key)
├── number (text, unique)
├── client_id (uuid, FK to clients)
├── project_id (uuid, FK to projects)
├── location_id (uuid, FK to locations)
├── status (work_order_status enum)
├── approved_at (timestamp)
├── invoiced_at (timestamp)
└── invoice_number (text)
```

#### Weekly Statements
```sql
public.weekly_statements
├── id (uuid, primary key)
├── staff_id (uuid, FK to staff)
├── week_start (date)
├── total_hours (decimal)
├── total_amount (decimal)
├── is_zzp (boolean)
└── status (statement_status enum)
```

### Database Functions

```sql
-- Role checking function
has_role(user_id, role) → boolean

-- Get staff ID for current user
get_my_staff_id() → uuid

-- Generate work order number
generate_work_order_number(client_id) → text
```

### Row Level Security (RLS)

All tables have RLS policies ensuring:
- ✅ Users can only see their own data (when applicable)
- ✅ OFFICE can see all timesheets
- ✅ ADMIN has full access
- ✅ CLIENT can only see their own work orders and invoices
- ✅ Proper INSERT, UPDATE, DELETE restrictions per role

---

## 🎨 Frontend Componenten

### Shared UI Components (shadcn/ui)

- **Form Controls**: Input, Textarea, Select, Checkbox, Radio, Switch
- **Feedback**: Toast, Alert Dialog, Dialog, Progress, Skeleton
- **Navigation**: Tabs, Breadcrumb, Dropdown Menu, Navigation Menu
- **Data Display**: Table, Card, Avatar, Badge, Separator
- **Layout**: Container, Grid, Flex, Sidebar, Resizable Panels
- **Overlays**: Popover, Hover Card, Tooltip, Sheet, Drawer

### Custom Components

#### Foreman Portal
- `TimesheetForm` - Main timesheet creation/editing form
- `TimesheetList` - List of all timesheets
- `TimesheetDetail` - Detailed view of a timesheet

#### Office Portal
- `OfficeDashboard` - Overview with charts and stats
- `TimesheetOverview` - All timesheets management
- `WorkOrderManagement` - Work orders CRUD
- `RateCardManager` - Manage rate cards
- `StaffManagement` - Manage employees
- `ZzpInvoiceGenerator` - Generate ZZP invoices

#### Client Portal
- `WorkOrderList` - List client's work orders
- `WorkOrderDetail` - Detailed work order view
- `InvoicePreviewModal` - Invoice PDF preview

### State Management

**React Query** is used for all server state:
- Automatic caching
- Background updates
- Optimistic updates
- Error handling
- Loading states

**React Hook Form** for forms:
- Validation with Zod
- Field-level validation
- Dirty state tracking
- Auto-save capability

---

## 🔌 Backend & API

### Supabase Integration

#### Database Access
```typescript
// Supabase client setup
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// Usage in components
const { data, error } = await supabase
  .from('timesheets')
  .select('*, staff:foreman_id(*), location:location_id(*)')
  .eq('status', 'SUBMITTED')
```

#### Real-time Subscriptions
```typescript
// Listen for real-time updates
supabase
  .channel('timesheets')
  .on('postgres_changes', 
    { event: '*', schema: 'public', table: 'timesheets' },
    (payload) => {
      // Handle update
    }
  )
  .subscribe()
```

### Edge Functions

#### Send Invoice Email
```typescript
// supabase/functions/send-invoice/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  // Generate invoice PDF
  // Send via Resend API
  // Store delivery status
})
```

#### Send Timesheet Email
```typescript
// Notify office when foreman submits timesheet
import { Resend } from 'resend'
// ... implementation
```

### API Patterns

#### TanStack Query Hooks
```typescript
// Custom hooks for data fetching
export function useTimesheets(filters: TimesheetFilters) {
  return useQuery({
    queryKey: ['timesheets', filters],
    queryFn: () => fetchTimesheets(filters),
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}
```

---

## 🔒 Security & Beveiliging

### Authentication Flow

1. **User Registration**
   - Email/password via Supabase Auth
   - Email verification required
   - Auto-create `staff` record via trigger
   - Role assignment by admin

2. **User Login**
   - Supabase Auth login
   - Fetch user role from `user_roles`
   - Redirect based on role
   - Session storage

3. **Session Management**
   - JWT tokens via Supabase
   - Automatic refresh
   - Session timeout (30 min inactivity)
   - Logout cleanup

### Row Level Security (RLS)

Every table has policies like:

```sql
-- Foreman can only see own timesheets
CREATE POLICY "Foreman own timesheets" ON timesheets
  FOR ALL USING (
    foreman_id = get_my_staff_id()
  );

-- Office can see all
CREATE POLICY "Office all timesheets" ON timesheets
  FOR ALL USING (
    has_role(auth.uid(), 'OFFICE'::app_role)
    OR has_role(auth.uid(), 'ADMIN'::app_role)
  );
```

### API Security

- ✅ CORS configured
- ✅ Rate limiting (via custom rate limiter)
- ✅ Input validation with Zod
- ✅ XSS protection
- ✅ CSRF protection
- ✅ Environment variables for secrets

### Password Security

- Strong password requirements
- bcrypt hashing (via Supabase)
- Password strength meter
- Session timeout warnings

---

## 🚀 Deployment & Infrastructure

### Environments

#### Development
```bash
npm run dev
# Runs on http://localhost:8080
# Hot module replacement
# Automatic seeding
```

#### Production
```bash
npm run build
npm run preview  # Test production build
```

### Deployment Platforms

#### Vercel (Recommended)
- Automatic deployment on git push
- Environment variables setup
- Edge functions support
- Analytics included

#### Netlify
- Alternative hosting
- Similar features to Vercel
- Form handling support

#### Android (Capacitor)
```bash
npx cap add android
npx cap sync
npx cap open android
# Build APK in Android Studio
```

### Database Management

#### Supabase Dashboard
- Web-based SQL editor
- Table management
- Migration execution
- Backup/restore

#### CLI Commands
```bash
# Link project
supabase link --project-ref <ref>

# Push migrations
supabase db push

# Generate types
supabase gen types typescript --local > src/integrations/supabase/types.ts

# Dump database
supabase db dump > backup.sql
```

### Environment Variables

```env
# Frontend
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx

# Email (Resend)
VITE_RESEND_API_KEY=xxx

# Feature flags
VITE_ENABLE_TEST_MODE=false
```

---

## 👨‍💻 Development Workflow

### Getting Started

```bash
# 1. Clone repository
git clone <url>
cd foremanapp

# 2. Install dependencies
npm install

# 3. Start Supabase locally
supabase start

# 4. Run migrations
supabase db reset

# 5. Start dev server
npm run dev
```

### Project Structure

```
foremanapp/
├── .env                    # Environment variables
├── .gitignore
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── capacitor.config.ts
│
├── src/
│   ├── App.tsx            # Root component
│   ├── main.tsx           # Entry point
│   ├── index.css          # Global styles
│   │
│   ├── components/        # UI components
│   ├── pages/             # Page components
│   ├── hooks/             # Custom hooks
│   ├── lib/               # Utilities
│   └── integrations/      # 3rd party integrations
│
├── public/
│   └── icons/             # PWA icons
│
├── supabase/
│   ├── config.toml        # Supabase config
│   ├── migrations/         # DB migrations
│   ├── functions/          # Edge functions
│   └── seed.sql           # Seed data
│
└── android/               # Capacitor Android
```

### Coding Standards

#### TypeScript
- Strict mode enabled
- No `any` types
- Interface over type where possible
- Explicit return types for functions

#### React
- Functional components only
- Custom hooks for logic
- Props interface defined separately
- Error boundaries for error handling

#### File Naming
- Components: PascalCase (e.g., `TimesheetForm.tsx`)
- Hooks: camelCase with `use` prefix (e.g., `useAuth.tsx`)
- Utils: camelCase (e.g., `api.ts`)
- Pages: PascalCase (e.g., `AdminPanel.tsx`)

### Git Workflow

1. Create feature branch
2. Make changes
3. Run linter: `npm run lint`
4. Test: `npm run test`
5. Commit with conventional commits
6. Push and create PR
7. Deploy after merge

### Testing

#### E2E Tests (Playwright)
```bash
npm run test              # Run all tests
npm run test:ui           # UI mode
npm run test:headed       # See browser
npm run test:chromium     # Specific browser
npm run test:mobile       # Mobile tests
```

Test coverage:
- ✅ Authentication flow
- ✅ Timesheet CRUD
- ✅ Role-based access
- ✅ Mobile responsiveness
- ✅ Accessibility

---

## 📊 Project Statistieken

### Code Metrics
- **Lines of Code**: ~25,000+
- **TypeScript Files**: 120+
- **React Components**: 80+
- **Database Tables**: 12
- **RLS Policies**: 50+
- **Edge Functions**: 3
- **Migrations**: 30+

### Performance Metrics
- **Initial Load**: < 3s
- **Bundle Size**: ~700KB gzipped
- **Lighthouse Score**: 90+ (Performance, Accessibility, Best Practices, SEO)
- **Time to Interactive**: < 2s

### Dependencies
- **Production Dependencies**: 50+
- **Development Dependencies**: 20+
- **Framework Size**: ~200KB (React core)
- **UI Library Size**: ~150KB (Radix UI)

---

## 📞 Support & Resources

### Documentation
- **Database**: `DATABASE-OVERVIEW.md`
- **Workflow**: `AUTOMATED_WORKFLOW_GUIDE.md`
- **Setup**: `DATABASE-SETUP-INSTRUCTIES.md`
- **Security**: `AUTHENTICATION-AND-RLS-GUIDE.md`

### External Resources
- [Supabase Docs](https://supabase.com/docs)
- [React Docs](https://react.dev)
- [TanStack Query](https://tanstack.com/query)
- [shadcn/ui](https://ui.shadcn.com)
- [Capacitor Docs](https://capacitorjs.com/docs)

---

## 🎯 Roadmap

### ✅ Phase 1 (Completed)
- Basic timesheet functionality
- Foreman and Office portals
- Rate card management
- ZZP support
- PWA implementation

### 🚧 Phase 2 (In Progress)
- Advanced reporting
- Mobile app (Android/iOS)
- Workflow automation enhancements
- Client portal improvements

### 📋 Phase 3 (Planned)
- AI-powered cost estimation
- Advanced analytics dashboard
- Third-party integrations
- Multi-language support

---

**Laatste wijziging:** 2025-01-26  
**Versie:** 2.0.0  
**Status:** Production Ready ✅

