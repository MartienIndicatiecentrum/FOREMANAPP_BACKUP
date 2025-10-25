# Client Portal Fix - Implementatie Samenvatting

## Probleem
Wanneer een work order werd verzonden vanuit het Office portal, werd de gebruiker automatisch doorgestuurd naar `/portal`, maar de pagina bleef wit/leeg.

### Root Cause
Het ClientPortal component vereist dat gebruikers een **CLIENT rol** hebben. Wanneer een OFFICE/ADMIN gebruiker werd doorgestuurd naar `/portal` zonder CLIENT rol, werd deze gebruiker meteen geredirect naar `/portal/login`, wat resulteerde in een witte pagina of redirect loop.

## Oplossingen Geïmplementeerd

### ✅ Optie A: Database Fix - CLIENT Rol Toegevoegd

**Uitgevoerd:**
1. CLIENT rol toegevoegd aan test user: `admin.test@voormanapp.nl`
2. Toegang verleend tot alle 7 clients in de database:
   - BAM Utiliteitsbouw
   - Gemeente Amsterdam
   - ProRail
   - Schiphol Group
   - Test Klant BV
   - Test RLS Client
   - Woningbouwvereniging De Alliantie

**Resultaat:**
- User `admin.test@voormanapp.nl` heeft nu: ADMIN, OFFICE, FOREMAN, CLIENT rollen
- User kan nu toegang krijgen tot `/portal` zonder redirect
- User kan work orders zien en goedkeuren in het klantportaal

**Scripts Gemaakt:**
- `check_user_roles.mjs` - Bekijk alle users en hun rollen
- `add_client_role.mjs` - Voeg CLIENT rol toe aan users
- `add_client_access.mjs` - Verleen client toegang aan users

### ✅ Optie B: Code Fix - Workflow Navigator Update

**Gewijzigde Bestanden:**
1. **`src/lib/workflow-navigator.ts`**:
   - Nieuwe functie `hasRequiredRole()` toegevoegd die checkt of user CLIENT rol heeft
   - `navigateToNextStep()` aangepast om userRoles parameter te accepteren
   - Voordat navigatie naar `/portal` plaatsvindt, wordt nu gecontroleerd of user CLIENT rol heeft
   - Als user geen CLIENT rol heeft, wordt navigatie overgeslagen met een waarschuwing

2. **`src/components/office/WorkOrderManagement.tsx`**:
   - `useAuth` hook geïmporteerd om userRoles op te halen
   - `checkAutoNavigate()` call nu met userRoles parameter

**Logica:**
```typescript
// Als next step is client_approval (/portal)
if (nextStep === 'client_approval' && nextStepConfig.path === '/portal') {
  // Check of user CLIENT rol heeft
  if (!hasRequiredRole('CLIENT', userRoles)) {
    // Skip navigatie, toon waarschuwing
    toast.warning('Workflow navigatie overgeslagen', {
      description: 'Je account heeft geen CLIENT rol. Workflow gestopt bij kantoor stap.'
    });
    return;
  }
}
```

**Voordeel:**
- Voorkomt toekomstige problemen met users die geen CLIENT rol hebben
- Geeft duidelijke feedback aan gebruiker waarom navigatie niet plaatsvindt
- Backward compatible - oude code blijft werken

## Test Instructies

### Test Scenario 1: User MET CLIENT Rol (Happy Path)

**Gebruiker:** `admin.test@voormanapp.nl` of `admin@voormanapp.demo`

**Stappen:**
1. Log in met OFFICE/ADMIN account die CLIENT rol heeft
2. Navigeer naar Office → Opdrachtbonnen tab
3. Selecteer een DRAFT work order
4. Klik op "Verzenden" knop
5. **Verwacht:**
   - ✅ Toast: "Opdrachtbon verzonden"
   - ✅ Als workflow navigator enabled is: Auto-navigate naar `/portal` na 1.5 seconden
   - ✅ Klantportaal laadt correct (geen witte pagina)
   - ✅ Work order is zichtbaar in "Te Beoordelen" tab

### Test Scenario 2: User ZONDER CLIENT Rol

**Gebruiker:** Create nieuwe test user met alleen OFFICE rol

**Stappen:**
1. Log in met OFFICE account zonder CLIENT rol
2. Navigeer naar Office → Opdrachtbonnen tab
3. Enable Workflow Navigator (als in test mode)
4. Selecteer een DRAFT work order
5. Klik op "Verzenden" knop
6. **Verwacht:**
   - ✅ Toast: "Opdrachtbon verzonden"
   - ✅ Toast (warning): "Workflow navigatie overgeslagen - Je account heeft geen CLIENT rol..."
   - ✅ GEEN navigatie naar `/portal`
   - ✅ User blijft op Office portal

### Test Scenario 3: Manuele Navigatie

**Stappen:**
1. Log in als `admin.test@voormanapp.nl`
2. Type handmatig in address bar: `localhost:8080/portal`
3. **Verwacht:**
   - ✅ Klantportaal laadt correct
   - ✅ Work orders zijn zichtbaar
   - ✅ Geen witte pagina
   - ✅ Geen redirect naar `/portal/login`

## Verificatie Checklist

- [ ] Test Scenario 1 uitgevoerd en geslaagd
- [ ] Test Scenario 2 uitgevoerd en geslaagd (optioneel - als je user zonder CLIENT rol hebt)
- [ ] Test Scenario 3 uitgevoerd en geslaagd
- [ ] Geen console errors meer van TimesheetForm in ClientPortal
- [ ] Work orders zijn zichtbaar in klantportaal
- [ ] Goedkeuringsflow werkt correct
- [ ] Workflow navigator werkt naar behoren

## Rollback Plan (indien nodig)

Als er problemen zijn:

1. **Database Rollback:**
   ```sql
   -- Verwijder CLIENT rol van admin.test user
   DELETE FROM user_roles
   WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9'
   AND role = 'CLIENT';

   -- Verwijder client access
   DELETE FROM client_access
   WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
   ```

2. **Code Rollback:**
   - Revert changes in `workflow-navigator.ts`
   - Revert changes in `WorkOrderManagement.tsx`
   - Gebruik git: `git checkout HEAD~1 -- src/lib/workflow-navigator.ts src/components/office/WorkOrderManagement.tsx`

## Technische Details

### Database Changes
- **Table:** `user_roles`
  - Added: 1 row (CLIENT role for admin.test user)
- **Table:** `client_access`
  - Added: 7 rows (access to all clients for admin.test user)

### Code Changes
- **Modified:** `src/lib/workflow-navigator.ts` (+36 lines)
  - New function: `hasRequiredRole()`
  - Updated: `navigateToNextStep()` - added userRoles parameter
  - Updated: `checkAutoNavigate()` - added userRoles parameter

- **Modified:** `src/components/office/WorkOrderManagement.tsx` (+3 lines)
  - Imported: `useAuth` hook
  - Added: `const { userRoles } = useAuth()`
  - Updated: `checkAutoNavigate()` call with userRoles

### Testing Scripts Created
- `check_user_roles.mjs` - Check current user roles
- `add_client_role.mjs` - Add CLIENT role to users
- `add_client_access.mjs` - Grant client access to users

## Volgende Stappen

1. Test alle scenarios
2. Bevestig dat witte pagina probleem is opgelost
3. Verwijder test scripts uit project root (optioneel - behouden voor toekomstige debugging)
4. Update documentatie indien nodig
5. Deploy naar productie (na succesvolle tests)

## Support

Bij vragen of problemen:
- Check console logs voor 🧭 workflow navigator messages
- Check database: `SELECT * FROM user_roles WHERE user_id = '[user-id]'`
- Run `node check_user_roles.mjs` om alle users en rollen te zien
