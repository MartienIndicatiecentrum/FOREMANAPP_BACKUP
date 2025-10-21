# 🔄 Portal Switcher Handleiding

## Wat is de PortalSwitcher?

De PortalSwitcher is een **button in de header** waarmee je kunt schakelen tussen verschillende portals (Admin, Office, Foreman, Client) **zonder opnieuw in te loggen**.

## ⚙️ Hoe werkt het?

De PortalSwitcher verschijnt **alleen** als je gebruiker **meerdere rollen** heeft toegewezen. Een gebruiker met alleen de "OFFICE" rol ziet geen switch button, omdat er maar 1 portal beschikbaar is.

### Beschikbare Portals

| Rol | Portal | Route | Icoon | Beschrijving |
|-----|--------|-------|-------|--------------|
| **ADMIN** | Admin Panel | `/admin` | 🛡️ Shield | Volledige administratie |
| **OFFICE** | Kantoorportaal | `/office` | 🏢 Building2 | Kantoor beheer en facturatie |
| **FOREMAN** | Voorman App | `/foreman` | 📋 ClipboardList | Dagstaten registratie |
| **CLIENT** | Klantportaal | `/portal` | ✅ FileCheck | Opdrachtbonnen goedkeuren |

## 📋 Stap-voor-stap: Multi-Role User Aanmaken

### Optie 1: Via Supabase Dashboard (Aanbevolen)

#### Stap 1: Maak een nieuwe user aan

1. Open **Supabase Dashboard**
2. Ga naar **Authentication** → **Users**
3. Klik op **Add User** → **Create new user**
4. Vul in:
   - **Email**: `admin@voormanapp.test` (of je eigen email)
   - **Password**: `TestAdmin123!` (of je eigen wachtwoord)
   - **Auto Confirm User**: ✅ AAN (zodat email verificatie niet nodig is)
5. Klik op **Create User**

#### Stap 2: Voeg alle rollen toe

1. Open **Supabase Dashboard** → **SQL Editor**
2. Open het bestand: `create_multi_role_user.sql`
3. **Pas de email aan** op regel 26:
   ```sql
   v_email TEXT := 'admin@voormanapp.test'; -- VERANDER NAAR JOUW EMAIL
   ```
4. **Pas de naam aan** op regel 27:
   ```sql
   v_full_name TEXT := 'Super Admin'; -- VERANDER NAAR JOUW NAAM
   ```
5. **Voer het script uit** (klik op Run)

#### Stap 3: Verifieer de rollen

Na het uitvoeren van het script zie je:
```
✅ Gevonden user: admin@voormanapp.test (ID: ...)
✅ Profile bijgewerkt voor: admin@voormanapp.test
✅ ADMIN rol toegevoegd
✅ OFFICE rol toegevoegd
✅ FOREMAN rol toegevoegd
✅ CLIENT rol toegevoegd
====================================
🎉 SUCCES! Gebruiker heeft nu alle rollen!
====================================
```

#### Stap 4: Test de PortalSwitcher

1. **Log in** met je nieuwe credentials:
   - Email: `admin@voormanapp.test`
   - Password: `TestAdmin123!`

2. Je wordt automatisch naar een portal gestuurd (bijv. `/admin` of `/office`)

3. **In de header** zie je nu:
   ```
   [📋 Voorman App] [🏢 Kantoorportaal] [Uitloggen]
   ```
   Of in compact mode:
   ```
   [📋] [🏢] [Uitloggen]
   ```

4. **Klik op een portal button** om direct te schakelen zonder opnieuw in te loggen!

### Optie 2: Bestaande User Upgraden

Als je al een bestaande user hebt:

1. Open `create_multi_role_user.sql`
2. Verander de email naar je bestaande email:
   ```sql
   v_email TEXT := 'jouw-bestaande@email.com';
   ```
3. Voer het script uit in Supabase SQL Editor
4. Log opnieuw in - je hebt nu alle rollen!

## 🎨 PortalSwitcher Varianten

De PortalSwitcher heeft 2 varianten:

### 1. Compact Variant (Huidige implementatie)
```tsx
<PortalSwitcher variant="compact" />
```

Toont alleen **buttons voor andere portals** (niet de huidige):
```
[Header] [📋 Voorman App] [🏢 Kantoorportaal] [Uitloggen]
         └─ als je in Admin bent
```

### 2. Dropdown Variant
```tsx
<PortalSwitcher variant="button" />
```

Toont een **dropdown menu** met alle portals:
```
[Header] [🛡️ Admin Panel ▼] [Uitloggen]
         └─ klik voor menu met alle portals
```

## 🧪 Test Accounts

Hier zijn voorgestelde test accounts die je kunt aanmaken:

### Super Admin (Alle Rollen)
- **Email**: `admin@voormanapp.test`
- **Password**: `TestAdmin123!`
- **Rollen**: ADMIN, OFFICE, FOREMAN, CLIENT
- **Doel**: Testen van alle portals en portal switching

### Office Manager (Kantoor + Admin)
- **Email**: `office@voormanapp.test`
- **Password**: `OfficeTest123!`
- **Rollen**: OFFICE, ADMIN
- **Doel**: Kantoor management met admin rechten

### Voorman + Kantoor
- **Email**: `voorman-kantoor@voormanapp.test`
- **Password**: `VoormanTest123!`
- **Rollen**: FOREMAN, OFFICE
- **Doel**: Voorman die ook kantoor taken doet

### Alleen Voorman
- **Email**: `voorman@voormanapp.test`
- **Password**: `VoormanTest123!`
- **Rollen**: FOREMAN
- **Doel**: Normale voorman (GEEN PortalSwitcher want maar 1 rol)

## 🔍 Troubleshooting

### PortalSwitcher verschijnt niet

**Oorzaak**: Je gebruiker heeft maar 1 rol.

**Oplossing**: Voer `create_multi_role_user.sql` uit om meer rollen toe te voegen.

**Verificatie**:
```sql
-- Check rollen van huidige gebruiker
SELECT
    p.email,
    p.full_name,
    array_agg(ur.role) as rollen
FROM auth.users u
JOIN profiles p ON p.id = u.id
LEFT JOIN user_roles ur ON ur.user_id = u.id
WHERE u.email = 'JOUW-EMAIL@example.com'
GROUP BY p.email, p.full_name;
```

Als je maar 1 rol ziet, voeg dan meer rollen toe!

### Na inloggen zie ik "geen toegang"

**Oorzaak**: Je gebruiker heeft geen enkele rol toegewezen.

**Oplossing**: Voer het SQL script uit om rollen toe te voegen.

### PortalSwitcher toont verkeerde portals

**Oorzaak**: Database functie `get_user_portals()` retourneert verkeerde data.

**Verificatie**:
```sql
-- Test de get_user_portals functie
SELECT * FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'JOUW-EMAIL@example.com')
);
```

**Verwachte output** (voor gebruiker met alle rollen):
```
portal  | display_name    | route     | icon
--------|-----------------|-----------|---------------
admin   | Admin Panel     | /admin    | Shield
office  | Kantoorportaal  | /office   | Building2
foreman | Voorman App     | /foreman  | ClipboardList
client  | Klantportaal    | /portal   | FileCheck
```

### Wachtwoord vereisten

Als je een nieuw account aanmaakt via de UI (niet via Supabase Dashboard), moet het wachtwoord voldoen aan:

- **Minimaal 12 karakters**
- **Minimaal 1 hoofdletter** (A-Z)
- **Minimaal 1 kleine letter** (a-z)
- **Minimaal 1 cijfer** (0-9)
- **Minimaal 1 speciaal teken** (!@#$%^&*()_+-)

Voorbeelden van geldige wachtwoorden:
- `TestAdmin123!`
- `Voorman2025!Test`
- `Office@Password123`

## 📊 Architectuur Overzicht

```
User (auth.users)
  ↓
Profile (profiles table)
  ↓
User Roles (user_roles table)
  ├─ ADMIN
  ├─ OFFICE
  ├─ FOREMAN
  └─ CLIENT
  ↓
get_user_portals() functie
  ↓
availablePortals state (useAuth hook)
  ↓
PortalSwitcher component
  ↓
Navigation zonder logout!
```

## 🎯 Volgende Stappen

1. ✅ Maak een super admin account aan met alle rollen
2. ✅ Test de PortalSwitcher tussen verschillende portals
3. ✅ Maak specifieke test accounts voor verschillende scenario's
4. ✅ Verifieer dat switching werkt zonder opnieuw in te loggen

## 💡 Tips

- **Meerdere rollen = Flexibiliteit**: Geef belangrijke gebruikers meerdere rollen zodat ze kunnen schakelen
- **Rol Prioriteit**: ADMIN > OFFICE > FOREMAN > CLIENT (hoogste rol wordt als primair gebruikt)
- **Client Access**: Voor CLIENT rol, voeg ook client access toe via `user_client_access` tabel
- **Test in Development**: Test altijd eerst met `localhost:8080` voordat je naar productie gaat

## 🔐 Beveiliging

- **Productie**: Gebruik sterke wachtwoorden (min. 16 karakters)
- **Email verificatie**: Zet email verificatie aan voor productie
- **MFA**: Overweeg Multi-Factor Authentication voor admin accounts
- **Audit**: Log alle portal switches voor security audit trails

## ❓ Vragen?

Als je problemen hebt met de PortalSwitcher:

1. Check of je user meerdere rollen heeft (SQL query hierboven)
2. Verificeer dat `get_user_portals()` functie bestaat
3. Check browser console voor errors
4. Log opnieuw in na het toevoegen van rollen
