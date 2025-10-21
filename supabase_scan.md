Supabase Scan – Tabellen, RLS en Policies (Voormanapp)

Let op: Dit document is samengesteld uit de huidige codebase en beschikbare SQL‑scripts. Waar CLI/MCP output ontbreekt, geef ik expliciete SQL die je kunt draaien in Supabase Studio om de feitelijke status te bevestigen.

1. Tabellen (verwacht/gebruikt)
- public.clients
  - id (uuid), name (text), is_active (boolean)
  - optioneel: email, phone, address, contact_name, kvk, vat_number
- public.projects
  - id (uuid), name (text), code (text), client_id (uuid → clients.id), is_active (boolean)
- public.locations
  - id (uuid), name (text), project_id (uuid → projects.id), is_active (boolean)
- public.staff
  - id (uuid), full_name (text), is_active (boolean), zzp (bool/text), zzp_company_name (text)
- Views/RPC
  - public.v_saved_emails (view)
  - public.get_user_portals(p_user_id uuid) RETURNS TABLE(...)

2. RLS status (aan/uit) – controle SQL
Voer dit uit in Supabase SQL Editor om de RLS‑status te zien:
```sql
SELECT schemaname, tablename, relrowsecurity AS rls_enabled
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE relkind = 'r' AND schemaname = 'public' AND tablename IN ('clients','projects','locations','staff');
```

3. Policies (overzicht per tabel) – controle SQL
```sql
-- Toon policies per tabel
SELECT pol.polrelid::regclass AS table_name,
       pol.polname AS policy_name,
       pol.polcmd AS command,    -- r=writes (a=all, r=select, w=insert/update/delete)
       pg_get_expr(pol.polqual, pol.polrelid) AS using_expr,
       pg_get_expr(pol.polwithcheck, pol.polrelid) AS check_expr,
       rol.rolname AS to_role
FROM pg_policy pol
JOIN pg_roles rol ON rol.oid = pol.polroles[1]
WHERE pol.polrelid::regclass::text IN ('public.clients','public.projects','public.locations','public.staff')
ORDER BY table_name, policy_name;
```

4. Minimale policies die passen bij de frontend
(Pas toe als de checks in §2/§3 ontbreken)
```sql
-- Clients
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.clients TO authenticated;

DROP POLICY IF EXISTS clients_select_authenticated ON public.clients;
CREATE POLICY clients_select_authenticated ON public.clients
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS clients_insert_office_admin ON public.clients;
CREATE POLICY clients_insert_office_admin ON public.clients
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

DROP POLICY IF EXISTS clients_update_office_admin ON public.clients;
CREATE POLICY clients_update_office_admin ON public.clients
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

-- Projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.projects TO authenticated;

DROP POLICY IF EXISTS projects_select_authenticated ON public.projects;
CREATE POLICY projects_select_authenticated ON public.projects
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS projects_insert_office_admin ON public.projects;
CREATE POLICY projects_insert_office_admin ON public.projects
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

DROP POLICY IF EXISTS projects_update_office_admin ON public.projects;
CREATE POLICY projects_update_office_admin ON public.projects
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

-- Locations
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE ON public.locations TO authenticated;

DROP POLICY IF EXISTS locations_select_authenticated ON public.locations;
CREATE POLICY locations_select_authenticated ON public.locations
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS locations_insert_office_admin ON public.locations;
CREATE POLICY locations_insert_office_admin ON public.locations
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

DROP POLICY IF EXISTS locations_update_office_admin ON public.locations;
CREATE POLICY locations_update_office_admin ON public.locations
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);

-- Staff (alleen SELECT/UPDATE voorbeeld; pas INSERT toe indien nodig)
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.staff TO authenticated;

DROP POLICY IF EXISTS staff_select_authenticated ON public.staff;
CREATE POLICY staff_select_authenticated ON public.staff
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS staff_update_office_admin ON public.staff;
CREATE POLICY staff_update_office_admin ON public.staff
FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role IN ('ADMIN','OFFICE'))
);
```

5. Extra kolommen – clients (indien gewenst door UI)
```sql
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS contact_name TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS kvk TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS vat_number TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
```

6. Chrome DevTools – network quick check (handmatig)
Open http://localhost:8080/foreman en controleer in Network:
- /auth/v1/token?grant_type=password → 200/invalid_grant
- /rest/v1/clients (POST/GET) → 200/403/401 → label als Schema/RLS/Env
- /rest/v1/projects, /rest/v1/locations, /rest/v1/staff idem

7. Supabase CLI – nuttige commando’s
```bash
supabase projects list
supabase projects api-keys --project-ref <ref>
supabase db remote commit list   # indien permissies
```

8. Acties samengevat
- [ ] RLS policies toepassen waar ontbrekend (minimaal SELECT + INSERT/UPDATE voor ADMIN/OFFICE)
- [ ] `is_active` in alle tabellen of frontend queries aanpassen
- [ ] Optionele client kolommen toevoegen indien UI gebruikt
- [ ] Auth test buiten UI (password grant) bevestigen; bij succes UI‑fout → rate limiter of env/URL mismatch controleren


