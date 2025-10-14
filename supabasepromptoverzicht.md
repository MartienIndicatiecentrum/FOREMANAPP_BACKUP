🧠 Claude Code Prompt — “VoormanApp Supabase Context”
# === PROJECT CONTEXT: VOORMANAPP – SUPABASE AUTH FOUNDATION ===

## 🎯 DOEL
De applicatie "VoormanApp" gebruikt één centrale Supabase-database waarin alle gebruikers (voormannen, kantoor, admin) in hetzelfde project werken.  
Authenticatie verloopt via `auth.users`, en toegangscontrole via **RLS-policies** en de functies `has_role()` + `get_my_staff_id()`.

Frontend moet Supabase correct aanspreken, afhankelijk van de ingelogde gebruiker:
- **FOREMAN** → ziet en bewerkt alleen eigen timesheets (en gekoppelde entries, machines, overtime, etc.)
- **OFFICE** → ziet alles (alle voormannen, locaties, projecten, clients)
- **ADMIN** → heeft zelfde rechten als OFFICE + beheert rollen en staff-mapping.

---

## 🧩 DATABASE-INRICHTING

### 1️⃣ Belangrijke tabellen
- `auth.users` — standaard Supabase authenticatie (email, id UUID).
- `public.user_roles (user_id uuid, role app_role)`  
  → Primary key: `(user_id, role)`  
  → Meerdere rollen per gebruiker toegestaan.  
- `public.staff` — personeelsdossier; gekoppeld aan `auth.users.user_id`.  
  Functie: `get_my_staff_id()` gebruikt deze koppeling.  
- `public.timesheets` — urenregistratie van voormannen.  
  Kolommen o.a. `id`, `date`, `status`, `foreman_id (FK)`, `location_id (FK)`  
- `public.locations` — werkplaatsen of projectenlocaties.  
- `public.projects`, `public.clients` — hiërarchisch verbonden.  
- `storage.objects` — bevat bijlagen per timesheet (mapnaam bevat `timesheet_<uuid>`).

---

## ⚙️ FUNCTIES

### 🔸 has_role(user_id uuid, role app_role)
Controleert of een gebruiker een bepaalde rol heeft:
```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND ur.role = _role
  );
END;
$$;

🔸 has_role(email text, role app_role)

Variant die via e-mail lookup doet:

CREATE OR REPLACE FUNCTION public.has_role(_email text, _role app_role)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email ILIKE _email LIMIT 1;
  RETURN public.has_role(v_user_id, _role);
END;
$$;

🔸 get_my_staff_id()

Haalt de staff.id van de huidige gebruiker op:

CREATE OR REPLACE FUNCTION public.get_my_staff_id()
RETURNS uuid
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id FROM public.staff s WHERE s.user_id = auth.uid() LIMIT 1;
$$;

🔒 RLS-POLICIES
✅ Table: public.timesheets
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;

-- FOREMAN – kan alleen eigen timesheets lezen/schrijven
CREATE POLICY ts_select_foreman ON public.timesheets
FOR SELECT TO authenticated
USING (foreman_id = public.get_my_staff_id());

CREATE POLICY ts_insert_foreman ON public.timesheets
FOR INSERT TO authenticated
WITH CHECK (foreman_id = public.get_my_staff_id());

CREATE POLICY ts_update_foreman ON public.timesheets
FOR UPDATE TO authenticated
USING (
  foreman_id = public.get_my_staff_id()
  AND status IN ('DRAFT', 'SUBMITTED')
)
WITH CHECK (
  foreman_id = public.get_my_staff_id()
  AND status IN ('DRAFT', 'SUBMITTED')
);

CREATE POLICY ts_delete_foreman ON public.timesheets
FOR DELETE TO authenticated
USING (foreman_id = public.get_my_staff_id() AND status = 'DRAFT');

-- OFFICE / ADMIN – volledige lees/schrijfrechten
CREATE POLICY ts_select_office_admin ON public.timesheets
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(),'OFFICE'::app_role)
  OR public.has_role(auth.uid(),'ADMIN'::app_role)
);

CREATE POLICY ts_update_office_admin ON public.timesheets
FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(),'OFFICE'::app_role)
  OR public.has_role(auth.uid(),'ADMIN'::app_role)
)
WITH CHECK (
  public.has_role(auth.uid(),'OFFICE'::app_role)
  OR public.has_role(auth.uid(),'ADMIN'::app_role)
);

CREATE POLICY ts_delete_office_admin ON public.timesheets
FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(),'OFFICE'::app_role)
  OR public.has_role(auth.uid(),'ADMIN'::app_role)
);

✅ Stamtabellen – leesrechten voor kantoor

(Sommige JOINs vereisen dit.)

CREATE POLICY office_read_clients   ON public.clients   FOR SELECT TO authenticated USING (has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN'));
CREATE POLICY office_read_projects  ON public.projects  FOR SELECT TO authenticated USING (has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN'));
CREATE POLICY office_read_locations ON public.locations FOR SELECT TO authenticated USING (has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN'));
CREATE POLICY office_read_staff     ON public.staff     FOR SELECT TO authenticated USING (has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN'));
CREATE POLICY office_read_machines  ON public.machines  FOR SELECT TO authenticated USING (has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN'));

✅ Storage Policy – bucket “timesheets”
CREATE POLICY storage_ts_read ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'timesheets' AND (
    has_role(auth.uid(),'OFFICE') OR has_role(auth.uid(),'ADMIN') OR
    EXISTS (
      SELECT 1 FROM public.timesheets t
      WHERE t.id::text = substring(name FROM 'timesheet_([0-9a-f-]+)/')
      AND t.foreman_id = get_my_staff_id()
    )
  )
);

🪟 VIEW voor kantoorportaal

Kantoor ziet alles via één view (vereenvoudigt frontend-queries):

CREATE SCHEMA IF NOT EXISTS office;

CREATE OR REPLACE VIEW office.v_timesheets_overview AS
SELECT
  t.id,
  t.date,
  t.status,
  l.name AS location_name,
  p.name AS project_name,
  c.name AS client_name
FROM public.timesheets t
JOIN public.locations l ON l.id = t.location_id
JOIN public.projects  p ON p.id = l.project_id
JOIN public.clients   c ON c.id = p.client_id;

GRANT SELECT ON office.v_timesheets_overview TO authenticated;

🧾 HUIDIGE STATUS

✅ Alle policies herbouwd en gecontroleerd.
✅ has_role() en get_my_staff_id() functioneren correct.
✅ Kantoor-account (test@voormanapp.nl) toont ALLE dagstaten via v_timesheets_overview.
✅ Foreman-account ziet enkel eigen dagstaten.
✅ Storage-policy activeert toegang op basis van timesheet-UUID in bestandsnaam.
✅ user_roles ondersteunt nu multi-role structuur met samengestelde PK.

🧩 OPDRACHT VOOR CLAUDE CODE

Gebruik bovenstaande context om de frontend-koppeling (Next.js / React / Supabase Client) aan te passen of te controleren.
Controleer vooral:

Dat de frontend via Supabase Client de juiste schema-views en policies aanspreekt.

Dat login-states correct de role bepalen (FOREMAN, OFFICE, ADMIN).

Dat queries die alle timesheets tonen gebruikmaken van de view office.v_timesheets_overview.

Dat uploads naar de storage-bucket timesheets de juiste naamstructuur gebruiken:
timesheet_<uuid>/<bestand>.pdf.

Dat alle client-side queries alleen de anon key gebruiken (geen service key).

Voer waar nodig aanpassingen uit in:

/lib/supabaseClient.ts

/app/dashboard/ (Office-overview)

/app/voorman/ (Foreman-view)

/utils/storage.ts (upload/download helpers)
zodat ze naadloos overeenstemmen met de RLS- en rol-logica.

🎯 Verwachte output

Claude moet na het lezen van dit prompt:

De frontend-queries of API-calls kunnen updaten;

Weten welke tabellen/views/policies bestaan;

Geen RLS-conflicten veroorzaken;

En automatisch correcte filtering per rol toepassen (FOREMAN vs OFFICE).

🧩 Korte prompttitel:
"Supabase Auth & RLS context – VoormanApp (Claude Code Integration)"