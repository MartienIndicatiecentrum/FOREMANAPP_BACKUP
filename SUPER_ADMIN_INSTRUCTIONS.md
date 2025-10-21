# Super Admin Aanmaken - Instructies

## ✅ Optie 1: Via Supabase Studio (AANBEVOLEN)

### Stap 1: Open Supabase Studio
```
http://127.0.0.1:55433
```

### Stap 2: Navigeer naar SQL Editor
- Klik op "SQL Editor" in het linkermenu
- Klik op "New query"

### Stap 3: Kopieer en plak de SQL
Plak de inhoud van `create_super_admin_direct.sql` in de SQL editor

### Stap 4: Voer uit
- Klik op "Run" of druk op `Ctrl+Enter`
- Bekijk de output in het results panel

### Stap 5: Verificatie
Je zou moeten zien:
```
✅ SUPER ADMIN CREATED SUCCESSFULLY!

📧 Email: superadmin@test.nl
🔑 Password: SuperAdmin123!

🎯 Portal Access:
   ✅ Admin Panel → /admin
   ✅ Office Portal → /office
   ✅ Foreman App → /foreman
   ✅ Client Portal → /client
```

---

## ✅ Optie 2: Via Supabase CLI Migration

### Stap 1: Kopieer SQL naar migrations folder
```bash
cp create_super_admin_direct.sql supabase/migrations/99999999999999_create_super_admin.sql
```

### Stap 2: Reset database
```bash
supabase db reset
```

Dit voert alle migraties opnieuw uit inclusief de super admin creation.

---

## ✅ Optie 3: Handmatige Gebruiker + Script

Als de SQL niet werkt, kun je ook:

### Stap 1: Maak gebruiker via UI
1. Open Supabase Studio → Authentication → Users
2. Klik "Add user"
3. Email: `superadmin@test.nl`
4. Password: `SuperAdmin123!`
5. Auto-confirm user: ✅
6. Klik "Create user"

### Stap 2: Voeg rollen toe via script
```bash
node add_super_admin_roles.mjs
```

Dit script detecteert de aangemaakte user en voegt alle rollen toe.

---

## 🔍 Verificatie

Na het aanmaken, controleer met:

```bash
node verify_super_admin.mjs
```

Of login in de app met:
- Email: `superadmin@test.nl`
- Password: `SuperAdmin123!`

Je zou toegang moeten hebben tot alle 4 de portals!

---

## 🎯 Wat doet de Super Admin?

Deze gebruiker heeft:
- ✅ **ADMIN** role → Toegang tot Admin Panel
- ✅ **OFFICE** role → Toegang tot Office Portal
- ✅ **FOREMAN** role → Toegang tot Foreman App
- ✅ **CLIENT** role → Toegang tot Client Portal

Plus:
- 👷 Staff entry (voor foreman functionaliteit)
- 👥 Client portal user (voor client portal functionaliteit)
- 🔗 Linked aan eerste client (Gemeente Amsterdam)
