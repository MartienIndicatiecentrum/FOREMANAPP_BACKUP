# Quick Fix: Client Portal Redirect

## Probleem
Na succesvol inloggen blijft de gebruiker op `/portal/login` in plaats van naar `/portal` te gaan.

## Root Cause
De `useClientPortalAuth` hook probeert data op te halen uit de oude `client_portal_users` tabel die errors geeft.

## Snelle Oplossing (Handmatig)

**Direct navigeren naar portal**:

Type in de browser adresbalk:
```
http://localhost:8080/portal
```

**Of gebruik de console**:

Open browser console (F12) en voer uit:
```javascript
window.location.href = '/portal';
```

## Permanente Fix (Code)

De ClientPortal component zou moeten overschakelen van `useClientPortalAuth` naar `useAuth` met CLIENT role check.

**Wijziging nodig in**:
- `src/pages/ClientPortal.tsx` - regel 16 en verder
- Vervang `useClientPortalAuth()` met `useAuth()`
- Check `userRoles.includes('CLIENT')` in plaats van clientUser

## Test na handmatige navigatie

Als je handmatig naar `/portal` gaat, zou je moeten zien:
1. Work orders lijst met tabs
2. WO-2025-0034 in "Te beoordelen" tab
3. Knop om work order te bekijken/goedkeuren

---

**Actie**: Type nu `localhost:8080/portal` in de adresbalk en druk op Enter.
