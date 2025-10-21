Supabase Frontend ↔ Backend koppeling – Controle Prompt (MCP + CLI + DevTools)

Doel
- Verifieer en herstel de koppeling tussen de frontend (Vite/React) en Supabase (Auth, DB, RLS, RPC/views).
- Automatiseer controles via Supabase MCP Server, Supabase CLI en ChromeDevTools MCP Server.
- Genereer een duidelijk overzicht van wat al werkt, wat ontbreekt en wat direct gefixt kan worden.

Hoe te gebruiken (korte instructie)
1) Open de MCP-omgeving (Cursor/Agent) en laad de volgende servers: supabase-mcp, chromedevtools-mcp.
2) Voer onderstaand “Orchestratie‑Prompt” uit (copy/paste in je MCP/Agent).
3) Bekijk de resultaten en volg de “Volgende acties” onderaan.

Orchestratie‑Prompt (kopieer dit blok)
```
Je bent een Supabase- en Frontend-auditor. Gebruik in deze volgorde de beschikbare MCP tools:

Stap 1 — Config & Env
- Lees project env uit (.env/.env.local) en bevestig:
  - VITE_SUPABASE_URL
  - VITE_SUPABASE_ANON_KEY
  - (optioneel) VITE_SUPABASE_SERVICE_ROLE_KEY – waarschuw als die client-side gelekt wordt
- Valideer dat de frontend Supabase client (`src/integrations/supabase/client.ts`) deze envs gebruikt.

Stap 2 — Supabase Project (CLI)
- supabase projects list → identificeer actieve projectRef
- supabase projects api-keys --project-ref <ref> → toon anon key prefix voor cross-check
- supabase db remote commit list (indien toegestaan) → geef globaal migratiestatus overzicht

Stap 3 — Auth Health
- Test login via Auth Password Grant (Fetch of CLI curl):
  POST {url}/auth/v1/token?grant_type=password { email, password } met ANON KEY
  - Succes: bevestig access_token + expires_in
  - Fout: rapporteer error.code / invalid_grant / rate limiting
- Haal user_roles op voor de huidige user (SELECT role FROM public.user_roles WHERE user_id = auth.uid()).

Stap 4 — Database Schema Check
Controleer (best-effort):
- Tabel: clients → kolommen: id, name, is_active; optioneel: email, phone, address, contact_name, kvk, vat_number
- Tabel: projects → id, name, code, client_id, is_active
- Tabel: locations → id, name, project_id, is_active
- Tabel: staff → id, full_name, is_active, zzp, zzp_company_name
- Views/RPC die frontend gebruikt (zoals v_saved_emails, get_user_portals)
Noteer ontbrekende kolommen/objects met een korte fix‑SQL.

Stap 5 — RLS & Policies
- Toon of RLS aan staat voor: clients, projects, locations, staff.
- Toon policies voor SELECT/INSERT/UPDATE voor role authenticated.
- Als een INSERT policy ontbreekt, geef een concrete policy‑suggestie, bv. “OFFICE/ADMIN mogen INSERT” op basis van public.user_roles.

Stap 6 — Frontend API‑paden
- Zoek in code (TimesheetForm.tsx / TimesheetList.tsx / Auth.tsx / hooks) naar:
  - from('clients').select/insert/update
  - from('projects').select/insert/update
  - staff queries
  - auth.signInWithPassword
- Rapporteer: kolomnamen die frontend verwacht (active vs is_active), en of dit matcht met stap 4.

Stap 7 — Chrome DevTools (chromedevtools-mcp)
- Open http://localhost:8080/foreman en http://localhost:8080/auth
- Intercepteer network requests naar {url}/rest/v1/* en {url}/auth/v1/*.
- Rapporteer laatste 5 fouten (status, path, response JSON). Koppel elke fout aan: env mismatch / RLS / schema mismatch / timeouts.

Stap 8 — Conclusie & Acties
Geef een korte tabel met:
- Onderdeel | Status (OK/Needs Fix) | Oorzaak | Concrete Fix (SQL/code)

Eindresultaat: presenteer de bevindingen compact maar precies. Voeg codeblokken (SQL/TypeScript) toe waar relevant.
```

Wat is er al aanwezig (huidige repo)
- Frontend
  - Supabase client: `src/integrations/supabase/client.ts` (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY)
  - Auth flow: `src/hooks/useAuth.tsx`, `src/pages/Auth.tsx`
  - Foreman UI: `src/components/foreman/TimesheetForm.tsx` en `TimesheetList.tsx`
  - Env debug widget: `src/components/EnvDebug.tsx`
  - Rate limiter client-side: `src/lib/rate-limiter.ts` (in dev/test uitgeschakeld)
- SQL/migraties
  - Hoofdmigratie: `supabase/migrations/20251020200000_clean_voormanapp_migration.sql`
  - Fix scripts: `fix_schema_compat.sql`, `RUN_THIS_IN_SUPABASE_STUDIO.sql`

Wat moet (vaak) nog gebeuren
- RLS Policies aanvullen
  - `clients`: INSERT/UPDATE voor ADMIN/OFFICE; SELECT voor authenticated
  - idem voor `projects`, `locations`, `staff` (indien nodig)
- Schema‑align
  - Frontend gebruikt `is_active`; zorg dat tabellen dat veld hebben of pas queries aan
  - Optionele kolommen op `clients` toevoegen als je extra klantgegevens opslaat
- Auth roles
  - Bevestig dat user de juiste rollen heeft (ADMIN/OFFICE/FOREMAN) in `public.user_roles`
- Views/RPC
  - `v_saved_emails` en `get_user_portals` bestaan en hebben permissies voor anon/authenticated (alleen SELECT)

Snelle SQL Snippets (copy/paste indien relevant)
```sql
-- Optionele kolommen op clients
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS contact_name TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS kvk TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS vat_number TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- RLS & policies voor clients
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.clients TO authenticated;

DROP POLICY IF EXISTS clients_select_authenticated ON public.clients;
CREATE POLICY clients_select_authenticated ON public.clients
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS clients_insert_office_admin ON public.clients;
CREATE POLICY clients_insert_office_admin ON public.clients
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
);

DROP POLICY IF EXISTS clients_update_office_admin ON public.clients;
CREATE POLICY clients_update_office_admin ON public.clients
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
);
```

Checklist (vink af)
- [ ] Frontend env geladen (URL/ANON) en geen service role in client
- [ ] Auth password grant werkt buiten de UI (curl/test)
- [ ] user_roles bevat verwachte rol(len)
- [ ] `clients` SELECT/INSERT/UPDATE policies aanwezig
- [ ] `projects/locations/staff` policies gecontroleerd
- [ ] Schema: `is_active` kolom conform frontend queries
- [ ] Views/RPC bestaan en hebben permissies
- [ ] Chrome DevTools: geen 401/403/400 met RLS of schema‑fouten

Volgende acties (indien problemen)
- Creëer ontbrekende policies (bovenstaande snippets)
- Voeg ontbrekende kolommen toe
- Pas frontend queries aan op juiste kolomnamen
- Herstart dev server na env‑wijzigingen en clear localStorage rate‑limit (`auth_rate_limit`)

Einde

---

Automatisch ingevulde bevindingen (op basis van huidige code/SQL)

Frontend gebruik (broncode scan)
- Auth
  - `src/hooks/useAuth.tsx`: gebruikt `supabase.auth.signInWithPassword`, bewaakt session, leest `public.user_roles` om primaire rol te bepalen (ADMIN > OFFICE > FOREMAN > CLIENT).
  - `src/pages/Auth.tsx`: trims email/wachtwoord; timeout 15s; toont rate‑limit meldingen via toast.
- Data
  - `src/components/foreman/TimesheetForm.tsx` en `TimesheetList.tsx`:
    - Lezen/filtreren op `is_active` voor: `clients`, `locations`, `machines`, `projects`, `staff`.
    - Nieuwe project‑dialoog schrijft naar `projects` (velden: name, code, description?, client_id, active=true) en ververst state.
    - Nieuwe klant‑dialoog schrijft naar `clients` met minimaal: `name`, `is_active=true`. Optioneel: `email`, `phone`, `address`, `contact_name`, `kvk`, `vat_number` (insert valt automatisch terug op minimaal payload als kolommen ontbreken).
  - Views/RPC: code refereert aan `v_saved_emails`, en `get_user_portals` voor portal navigatie.
- Dev helpers
  - `src/components/EnvDebug.tsx`: toont geladen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, (optioneel) `VITE_SUPABASE_PUBLISHABLE_KEY/SERVICE_ROLE_KEY`.
  - `src/lib/rate-limiter.ts`: client‑side rate limiter is uitgeschakeld in dev/localhost/VITE_TEST_MODE, zodat debugging login niet blokkeert.

Schema verwachtingen (afgeleid)
- `clients`
  - Vereist: `id`, `name`, `is_active` (frontend filtert op `is_active`).
  - Optioneel (nu ondersteund in UI): `email`, `phone`, `address`, `contact_name`, `kvk`, `vat_number`.
- `projects`
  - `id`, `name`, `code`, `client_id`, `is_active` (UI schrijft `active: true`; zorg dat kolom bestaat of map dit om).
- `locations`
  - `id`, `name`, `project_id`, `is_active` (UI filtert op `is_active`).
- `staff`
  - `id`, `full_name`, `is_active`, en (optioneel) `zzp`, `zzp_company_name`.
- Views/RPC
  - `v_saved_emails` (SELECT rechten voor anon/authenticated)
  - `get_user_portals(user_id)` gefixed om DISTINCT/ORDER BY te combineren.

RLS/policies – directe aanbevelingen
- Schakel RLS in voor `clients`, `projects`, `locations`, `staff` en voeg minimaal toe:
  - SELECT policy voor `authenticated` (USING true)
  - INSERT/UPDATE policy voor `authenticated` met rolcheck op `public.user_roles` (ALLOW: `ADMIN`, `OFFICE`).
  - Eventueel `FOREMAN` INSERT beperken tot domeinen waar nodig.

Snelle fix‑SQL (clients) – recap
```sql
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.clients TO authenticated;

DROP POLICY IF EXISTS clients_select_authenticated ON public.clients;
CREATE POLICY clients_select_authenticated ON public.clients
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS clients_insert_office_admin ON public.clients;
CREATE POLICY clients_insert_office_admin ON public.clients
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
);

DROP POLICY IF EXISTS clients_update_office_admin ON public.clients;
CREATE POLICY clients_update_office_admin ON public.clients
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE')
  )
);
```

Actielijst (front‑to‑back)
- [ ] `clients` policies toepassen (bovenstaande SQL). Test: klant toevoegen in UI → geen 42501/403.
- [ ] Indien nodig dezelfde policies voor `projects`, `locations`, `staff` toevoegen.
- [ ] Confirm kolom `is_active` in alle tabellen; anders queries aanpassen of kolom toevoegen.
- [ ] Bevestig via EnvDebug dat `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` geladen zijn; verwijder SERVICE ROLE uit client.
- [ ] Auth password grant testen (buiten UI). Als OK, maar UI faalt: check rate‑limit localStorage en netwerkpad naar `{url}/auth/v1/token`.
- [ ] Chrome DevTools: laatste 5 verzoeken naar `/rest/v1/*` en `/auth/v1/*` nalopen; label elke fout als RLS/Schema/Env/Timeout.

Notities
- De UI voor “Nieuwe klant” is nu uitgebreid. Als je schema de extra kolommen (email/phone/address/contact_name/kvk/vat_number) niet heeft, blijft insert toch slagen dankzij fallback naar minimale payload.
- Voor `projects` zet de UI `active: true`; als je kolom `active` niet hebt, maak `active` aan of verander frontend naar `is_active`.

