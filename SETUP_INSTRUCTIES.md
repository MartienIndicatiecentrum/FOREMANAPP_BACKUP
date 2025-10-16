# 🚀 Client Portal Setup - Uitvoeringsinstructies

## ✅ Wat is al klaar:

1. **Auth gebruiker** aangemaakt in Supabase:
   - Email: `klantportaal@test.nl`
   - Password: `klantportaal`
   - Auth User ID: `16b2da2b-1f97-420a-9420-9c17763068da`

2. **Frontend geïmplementeerd**:
   - Login pagina: `/portal/login`
   - Registratie pagina: `/portal/register`
   - Volledige authenticatie flows
   - Password strength validation
   - Rate limiting
   - Session management

3. **Database migrations** voorbereid:
   - Migration file aangemaakt: `20251016124514_setup_client_portal.sql`
   - SQL script klaar voor uitvoering

## ⚠️ ACTIE VEREIST: Database Setup

### Methode 1: Via Supabase Dashboard (Aanbevolen - 3 minuten)

**Stap 1:** Open Supabase Dashboard
- URL: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/editor

**Stap 2:** Ga naar SQL Editor
- Klik op "SQL Editor" in het linker menu
- Of ga naar: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/sql/new

**Stap 3:** Kopieer en plak het SQL script
- Open: `supabase/migrations/20251016124514_setup_client_portal.sql`
- Kopieer de VOLLEDIGE inhoud
- Plak in de SQL Editor

**Stap 4:** Voer uit
- Klik op "Run" (groene play button)
- Of gebruik Ctrl+Enter

**Stap 5:** Controleer output
Je zou moeten zien:
```
CLIENT PORTAL SETUP COMPLETE
Portal Users: 1
Client Access Records: 1

Test Login Credentials:
  Email: klantportaal@test.nl
  Password: klantportaal
```

### Methode 2: Via Supabase CLI (Met Database Password)

Als je het database password hebt:

```bash
# Set database password
set DB_PASSWORD=your_database_password_here

# Push migration
npx supabase db push
```

### Methode 3: Via SQL Editor - Direct Copy/Paste

Kopieer onderstaand SQL en voer uit in Supabase SQL Editor:

\`\`\`sql
-- CREATE CLIENT_PORTAL_USERS TABLE
CREATE TABLE IF NOT EXISTS public.client_portal_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone TEXT,
    job_title TEXT,
    active BOOLEAN DEFAULT true,
    email_verified BOOLEAN DEFAULT false,
    last_login_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT client_portal_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE INDEX IF NOT EXISTS idx_client_portal_users_email ON public.client_portal_users(email);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_auth_user ON public.client_portal_users(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_client_portal_users_active ON public.client_portal_users(active);

ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
    ON public.client_portal_users FOR SELECT
    USING (auth_user_id = auth.uid());

CREATE POLICY "Users can update own profile"
    ON public.client_portal_users FOR UPDATE
    USING (auth_user_id = auth.uid())
    WITH CHECK (auth_user_id = auth.uid());

-- CREATE CLIENT_ACCESS TABLE
CREATE TABLE IF NOT EXISTS public.client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_portal_user_id UUID NOT NULL REFERENCES public.client_portal_users(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    can_approve BOOLEAN DEFAULT true,
    can_reject BOOLEAN DEFAULT true,
    can_view_history BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_user_client UNIQUE (client_portal_user_id, client_id)
);

CREATE INDEX IF NOT EXISTS idx_client_access_user ON public.client_access(client_portal_user_id);
CREATE INDEX IF NOT EXISTS idx_client_access_client ON public.client_access(client_id);

ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own client access"
    ON public.client_access FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM public.client_portal_users cpu
            WHERE cpu.id = client_access.client_portal_user_id
            AND cpu.auth_user_id = auth.uid()
        )
    );

-- INSERT TEST USER
INSERT INTO public.client_portal_users (
    auth_user_id, email, full_name, phone, job_title, active, email_verified
)
SELECT
    '16b2da2b-1f97-420a-9420-9c17763068da'::UUID,
    'klantportaal@test.nl',
    'Test Gebruiker',
    '+31612345678',
    'Test Beheerder',
    true,
    true
WHERE NOT EXISTS (
    SELECT 1 FROM public.client_portal_users WHERE email = 'klantportaal@test.nl'
);

-- GRANT ACCESS TO CLIENT
INSERT INTO public.client_access (client_portal_user_id, client_id, can_approve, can_reject, can_view_history)
SELECT cpu.id, c.id, true, true, true
FROM public.client_portal_users cpu
CROSS JOIN (SELECT id FROM public.clients WHERE active = true LIMIT 1) c
WHERE cpu.email = 'klantportaal@test.nl'
AND NOT EXISTS (
    SELECT 1 FROM public.client_access ca
    WHERE ca.client_portal_user_id = cpu.id AND ca.client_id = c.id
);
\`\`\`

## 🧪 Testen na Setup

### Stap 1: Start Development Server
```bash
npm run dev
```

### Stap 2: Test Login
1. Ga naar: http://localhost:5173/portal/login
2. Log in met:
   - Email: `klantportaal@test.nl`
   - Password: `klantportaal`
3. Je zou nu ingelogd moeten zijn in het klantportaal

### Stap 3: Test Registratie
1. Ga naar: http://localhost:5173/portal/register
2. Vul het formulier in met je eigen gegevens
3. Controleer je email voor verificatie
4. Na verificatie moet een admin je toegang verlenen

## 📊 Verificatie

### In Supabase Dashboard:

**Check Tabellen:**
```sql
SELECT COUNT(*) as portal_users FROM public.client_portal_users;
SELECT COUNT(*) as client_access FROM public.client_access;
```

Verwacht resultaat:
- portal_users: 1
- client_access: 1

**Check Test User:**
```sql
SELECT email, full_name, active, email_verified
FROM public.client_portal_users
WHERE email = 'klantportaal@test.nl';
```

## 🔧 Troubleshooting

### "Table does not exist"
→ SQL script is nog niet uitgevoerd. Volg Methode 1 hierboven.

### "Login fails"
→ Controleer of:
1. Database setup is voltooid
2. Auth user bestaat in Auth dashboard
3. client_portal_users record is aangemaakt
4. client_access is gekoppeld

### "No client access after login"
→ Voer dit uit in SQL Editor:
```sql
INSERT INTO public.client_access (client_portal_user_id, client_id, can_approve, can_reject, can_view_history)
SELECT cpu.id, c.id, true, true, true
FROM public.client_portal_users cpu
CROSS JOIN (SELECT id FROM public.clients WHERE active = true LIMIT 1) c
WHERE cpu.email = 'klantportaal@test.nl'
AND NOT EXISTS (
    SELECT 1 FROM public.client_access ca
    WHERE ca.client_portal_user_id = cpu.id AND ca.client_id = c.id
);
```

## 🎉 Na Succesvolle Setup

Je hebt nu:
- ✅ Client Portal login functionaliteit
- ✅ Client Portal registratie systeem
- ✅ Test gebruiker met volledige toegang
- ✅ RLS policies voor beveiliging
- ✅ Rate limiting en session management
- ✅ Password strength validation

## 📝 Volgende Stappen

1. **Test de complete flow** (login, registratie)
2. **Configureer email templates** in Supabase voor verificatie emails
3. **Bouw admin panel** voor client_access beheer
4. **Implementeer work order functionaliteit**
5. **Voeg PDF generatie toe** voor opdrachtbonnen

## 🔒 Beveiliging

- RLS policies actief op alle tabellen
- Rate limiting: max 5 login attempts per 15 minuten
- Session timeout: 30 minuten idle
- Password requirements: min 8 chars, uppercase, lowercase, number, special char
- Email verificatie vereist voor nieuwe accounts
