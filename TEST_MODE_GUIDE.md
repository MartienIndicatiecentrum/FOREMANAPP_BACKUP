# Test Mode Gebruikershandleiding

## Overzicht

Test Mode is een speciale feature waarmee je de **complete workflow** van VoormanApp kunt doorlopen zonder herhaaldelijk in te loggen. Dit is ideaal voor:
- 🧪 Testen van de complete user experience
- 🎯 Demo's aan stakeholders
- 🚀 Development en QA testing
- 📊 Workflow validatie

## ⚠️ Belangrijke Waarschuwingen

- **ALLEEN voor development/test environments**
- **NOOIT in productie gebruiken**
- Automatisch uitgeschakeld in productie omgevingen
- Auth bypass is actief in test mode

## Hoe Test Mode Activeren

### Methode 1: URL Parameter (Aanbevolen voor eerste keer)
```
http://localhost:5173/?testMode=true
```

### Methode 2: Browser Console
```javascript
localStorage.setItem('testMode', 'true');
location.reload();
```

### Methode 3: Environment Variable (Voor development team)
```bash
# In .env.local
VITE_TEST_MODE=true
```

## Hoe Test Mode Gebruiken

### Stap 1: Activeer Test Mode
1. Ga naar `http://localhost:5173/?testMode=true`
2. Je ziet een oranje "Test Mode" banner
3. Je wordt automatisch ingelogd als test user

### Stap 2: Start de Workflow
1. Navigeer naar **Voorman App** (automatisch of via header)
2. Je ziet een **Test Mode Toggle** component
3. De workflow begint bij "Dagstaat Aanmaken"

### Stap 3: Laat de Automatische Workflow Lopen
De workflow doorloopt automatisch de volgende stappen:

```
1. 📝 Dagstaat Aanmaken (Voorman)
   └─ Auto-submit na 2 seconden
   └─ Auto-navigate naar Kantoor

2. ✅ Kantoor Goedkeuring (Office)
   └─ Auto-approve dagstaten
   └─ Auto-navigate naar Afrekenstaten

3. 📊 Afrekenstaat Genereren (Office)
   └─ Auto-generate statement
   └─ Auto-navigate naar Opdrachtbonnen

4. 📄 Opdrachtbon Maken (Office)
   └─ Auto-create work order
   └─ Auto-navigate naar Klantportaal

5. 🤝 Klant Goedkeuring (Client)
   └─ Auto-approve work order
   └─ Workflow compleet! 🎉
```

### Stap 4: Monitor de Voortgang
- Open de **Test Mode Toggle** component
- Zie real-time welke stap actief is
- Groene vinkjes tonen voltooide stappen
- Blauwe indicator toont actieve stap

## Test Mode Componenten

### Test Mode Toggle
```
┌─────────────────────────────────────┐
│ 🧪 Test Mode          [Actief]     │
│ Automatische workflow testing       │
├─────────────────────────────────────┤
│ [Start Test Mode] [Reset] 🔄       │
├─────────────────────────────────────┤
│ Workflow Status:                    │
│ ✓ 1. Dagstaat Aanmaken             │
│ ✓ 2. Kantoor Goedkeuring           │
│ • 3. Afrekenstaat Genereren  [Actief]│
│   4. Opdrachtbon Maken              │
│   5. Klant Goedkeuring              │
└─────────────────────────────────────┘
```

### Test Users
Test mode maakt automatisch mock users aan:

**Voorman (Foreman)**
- Email: `test.foreman@voormanapp.test`
- Rol: `FOREMAN`
- Naam: `Test Voorman`

**Kantoor (Office)**
- Email: `test.office@voormanapp.test`
- Rol: `OFFICE`
- Naam: `Test Kantoor`

**Admin**
- Email: `test.admin@voormanapp.test`
- Rol: `ADMIN`
- Naam: `Test Admin`

**Client**
- Email: `test.client@voormanapp.test`
- Bedrijf: `Test Klant BV`

## Test Mode Uitschakelen

### Methode 1: Via Toggle Button
1. Klik op **"Stop Test Mode"** in de Test Mode Toggle
2. Pagina wordt automatisch herladen
3. Normale auth flow is weer actief

### Methode 2: Via URL
1. Verwijder `?testMode=true` uit URL
2. Ververs de pagina
3. Normale auth flow is weer actief

### Methode 3: Browser Console
```javascript
localStorage.removeItem('testMode');
location.reload();
```

## Workflow Reset

Als je de workflow opnieuw wilt starten:
1. Klik op het **🔄 Reset** icoon in Test Mode Toggle
2. Workflow begint weer bij stap 1
3. Alle tijdelijke data wordt gewist

## Handmatige Workflow Controle

Als je handmatig door de workflow wilt gaan (zonder automatisch):
1. In `localStorage` kun je `autoProgress` uitschakelen:
```javascript
let workflow = JSON.parse(localStorage.getItem('testModeWorkflow'));
workflow.autoProgress = false;
localStorage.setItem('testModeWorkflow', JSON.stringify(workflow));
```

## Troubleshooting

### Test Mode activeert niet
**Probleem**: Test mode toggle verschijnt niet
**Oplossing**:
1. Check of je in development mode bent (niet productie)
2. Controleer browser console voor errors
3. Probeer `localStorage.clear()` en herlaad

### Auth bypass werkt niet
**Probleem**: Wordt gevraagd om in te loggen
**Oplossing**:
1. Controleer of test mode echt actief is via console:
```javascript
console.log(localStorage.getItem('testMode')); // moet 'true' zijn
```
2. Herlaad de pagina volledig (Ctrl+Shift+R)

### Workflow blijft hangen
**Probleem**: Automatische transitions gebeuren niet
**Oplossing**:
1. Check browser console voor errors
2. Reset workflow via reset button
3. Controleer of `autoProgress` op `true` staat

### Productie waarschuwing
**Probleem**: "TEST MODE cannot be enabled in production!"
**Oplossing**:
- Dit is normaal en gewenst
- Test mode is automatisch uitgeschakeld in productie
- Gebruik alleen in development/test environments

## Technische Details

### Timing Configuration
```typescript
TEST_MODE_DELAYS = {
  formSubmit: 2000,      // 2 sec na form invullen
  statusCheck: 1000,     // 1 sec status check
  navigation: 1500,      // 1.5 sec voor navigatie
  approval: 2000,        // 2 sec voor goedkeuring
  notification: 500      // 0.5 sec voor notifications
}
```

### Workflow State Storage
```typescript
interface TestModeWorkflowState {
  currentStep: 'timesheet' | 'office-approval' | 'statement' | 'workorder' | 'client-approval' | 'complete';
  autoProgress: boolean;
  timesheetId?: string;
  statementId?: string;
  workOrderId?: string;
}
```

Opgeslagen in `localStorage.testModeWorkflow`

### Safety Checks
```typescript
// Automatisch uitgeschakeld in productie
isProduction() {
  return import.meta.env.PROD ||
         window.location.hostname === 'voormanapp.com';
}
```

## Best Practices

1. **Altijd resetten na test**: Gebruik reset button om schone staat te krijgen
2. **Monitor console**: Houd browser console open voor debug info
3. **Een workflow per sessie**: Reset tussen verschillende test scenarios
4. **Test beide flows**: Test happy path EN error scenarios
5. **Documenteer issues**: Noteer eventuele problemen tijdens workflow

## Support

Voor vragen of problemen:
- Check browser console voor errors
- Review deze documentatie
- Contact development team

## Changelog

### v1.0.0 (2025-01-17)
- ✨ Initiële implementatie
- 🧪 Auth bypass voor test mode
- 🔄 Automatische workflow transitions
- 📊 Real-time progress tracking
- 🎯 Test mode toggle component
- 🔒 Productie safety checks
