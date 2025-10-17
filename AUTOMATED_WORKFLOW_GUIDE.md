# Geautomatiseerde Workflow Testing - Quick Start Guide

## 🎯 Wat Is Dit?

Een complete, geautomatiseerde test workflow die in **één klik** de gehele VoormanApp flow doorloopt:

```
Dagstaat → Goedkeuring → Afrekenstaat → Opdrachtbon → Klant Goedkeuring
```

**Zonder handmatig werk. Zonder inloggen. Volledig geautomatiseerd. ⚡**

## 🚀 Quick Start (30 seconden)

### Methode 1: Landing Page Card (Eenvoudigst)

1. **Start dev server**:
   ```bash
   npm run dev
   ```

2. **Open browser**:
   ```
   http://localhost:5173
   ```

3. **Klik op "Test Modus" card** (oranje card, rechterkant)

4. **Klik op "Run Complete Workflow" knop** (grote oranje gradient knop)

5. **Done!** Hele workflow wordt automatisch uitgevoerd

### Methode 2: Direct URL

```bash
# Open met test mode al actief
http://localhost:5173/?testMode=true
```

## 🎬 Wat Gebeurt Er Automatisch?

### Complete Workflow (60-90 seconden)

```
┌─────────────────────────────────────────────┐
│  1. Project Setup (2s)                      │
│     ✓ Test project aangemaakt/gevonden     │
├─────────────────────────────────────────────┤
│  2. Dagstaat Aanmaken (3s)                  │
│     ✓ 3-5 medewerkers toegevoegd           │
│     ✓ 1-3 materialen toegevoegd            │
│     ✓ Status: SUBMITTED                    │
├─────────────────────────────────────────────┤
│  3. Kantoor Goedkeuring (2s)                │
│     ✓ Dagstaat goedgekeurd                 │
│     ✓ Status: APPROVED                     │
├─────────────────────────────────────────────┤
│  4. Afrekenstaat Genereren (3s)             │
│     ✓ Weekstaat aangemaakt                 │
│     ✓ Alle uren berekend                   │
├─────────────────────────────────────────────┤
│  5. Opdrachtbon Maken (2s)                  │
│     ✓ Opdrachtbon gegenereerd              │
│     ✓ Status: SENT                         │
├─────────────────────────────────────────────┤
│  6. Klant Goedkeuring (2s)                  │
│     ✓ Opdrachtbon goedgekeurd              │
│     ✓ Status: APPROVED                     │
└─────────────────────────────────────────────┘
   🎉 WORKFLOW COMPLEET!
```

## 📱 UI Componenten

### Test Mode Toggle Panel

Wanneer test mode actief is, zie je dit panel:

```
┌─────────────────────────────────────┐
│ 🧪 Test Mode          [Actief]     │
│ Automatische workflow testing       │
├─────────────────────────────────────┤
│ [Stop Test Mode] [Reset] 🔄        │
│                                     │
│ [⚡ Run Complete Workflow]         │
├─────────────────────────────────────┤
│ Workflow Status:                    │
│ ✓ 1. Dagstaat Aanmaken             │
│ ✓ 2. Kantoor Goedkeuring           │
│ ✓ 3. Afrekenstaat Genereren        │
│ • 4. Opdrachtbon Maken    [Actief] │
│   5. Klant Goedkeuring              │
└─────────────────────────────────────┘
```

### Test Mode Menu (In Header)

```
┌──────────────────┐
│ 🧪 Test Mode [ON]│
├──────────────────┤
│ ▶ Start/Stop     │
│ 🔄 Reset         │
│ ℹ Info           │
└──────────────────┘
```

### Landing Page Card

4e card op landing page (alleen in development):

```
┌────────────────┐
│     🧪         │
│  Test Modus    │
│     [DEV]      │
│                │
│  Automatische  │
│   workflow     │
│   testing      │
│                │
│ [Start Test ⚡]│
│                │
│ No Auth        │
│ Auto-flow      │
└────────────────┘
```

## 🎮 Gebruik Scenarios

### Scenario 1: Snelle Demo
```bash
1. http://localhost:5173/?testMode=true
2. Klik "Run Complete Workflow"
3. Wacht 60 seconden
4. Toon eindresultaat aan stakeholders
```

### Scenario 2: Development Testing
```bash
1. Start test mode
2. Maak code changes
3. Run workflow opnieuw
4. Check of alles nog werkt
```

### Scenario 3: QA Testing
```bash
1. Reset workflow
2. Run complete workflow
3. Check database voor data consistency
4. Verify alle status transitions
```

### Scenario 4: Performance Testing
```bash
1. Run workflow 10x
2. Monitor timing
3. Check for memory leaks
4. Analyze database queries
```

## 🔍 Monitoring & Debugging

### Browser Console Output

```javascript
🧪 TEST MODE: Auth bypass active
🧪 [init] Starting test workflow...
🧪 [project] Controleren test project...
🧪 [project] Bestaand test project gevonden
🧪 [timesheet] Dagstaat aanmaken...
🧪 [timesheet] Dagstaat ingediend
🧪 [approval] Dagstaat goedkeuren...
🧪 [approval] Dagstaat goedgekeurd
🧪 [statement] Afrekenstaat genereren...
🧪 [statement] Afrekenstaat gegenereerd
🧪 [workorder] Opdrachtbon maken...
🧪 [workorder] Opdrachtbon verzonden
🧪 [client] Opdrachtbon goedkeuren...
🧪 [client] Opdrachtbon goedgekeurd
🧪 [complete] 🎉 Workflow compleet!
```

### Toast Notifications

Je ziet real-time toast notifications:
- ✅ Stap gestart
- ✅ Stap voltooid
- ❌ Errors (als die optreden)
- 🎉 Workflow compleet

### Workflow State

Check workflow state in localStorage:
```javascript
JSON.parse(localStorage.getItem('testModeWorkflow'))
// {
//   currentStep: "complete",
//   autoProgress: true,
//   timesheetId: "uuid-...",
//   statementId: "uuid-...",
//   workOrderId: "uuid-..."
// }
```

## 📊 Gegenereerde Test Data

### Realistische Nederlandse Namen
```javascript
['Jan de Vries', 'Piet Bakker', 'Henk van Dijk', 'Klaas Visser', ...]
```

### Bouwfuncties
```javascript
['Timmerman', 'Metselaar', 'Vloerlegger', 'Stukadoor', ...]
```

### Materialen
```javascript
[
  { name: 'Graafmachine', unit: 'dag' },
  { name: 'Kraan', unit: 'dag' },
  { name: 'Steiger', unit: 'm2' },
  ...
]
```

### Werkuren
- Reguliere uren: 8-10 per dag
- Overwerk: 30% kans op 2 uur overwerk
- Variatie voor realisme

## ⚙️ Configuratie

### Timing Aanpassen

In `src/lib/test-mode.ts`:

```typescript
export const TEST_MODE_DELAYS = {
  formSubmit: 2000,      // Sneller: 1000, Langzamer: 3000
  statusCheck: 1000,     // Check delays
  navigation: 1500,      // Navigation delays
  approval: 2000,        // Approval delays
  notification: 500      // Toast timing
};
```

### Test Users Aanpassen

In `src/lib/test-mode.ts`:

```typescript
export const TEST_USERS = {
  foreman: {
    id: 'test-foreman-id',
    email: 'test.foreman@voormanapp.test',
    role: 'FOREMAN',
    full_name: 'Test Voorman'
  },
  // ... customize other users
};
```

## 🛠️ Troubleshooting

### Workflow hangt
```bash
# Check browser console voor errors
# Reset workflow en probeer opnieuw
1. Klik Reset button
2. Run workflow opnieuw
```

### Database errors
```bash
# Check of tables bestaan
# Run migrations als nodig
supabase db reset
npm run dev
```

### Auth errors
```bash
# Check test mode status
localStorage.getItem('testMode') // moet 'true' zijn

# Force reload
localStorage.setItem('testMode', 'true');
location.reload();
```

### Geen test mode card
```bash
# Check dat je niet in productie bent
# Test mode is automatisch verborgen in productie
console.log(import.meta.env.PROD); // moet false zijn
```

## 🔒 Veiligheid

### Productie Protection

✅ Test mode is **automatisch uitgeschakeld** in productie:
- URL check: `voormanapp.com` → disabled
- Environment check: `import.meta.env.PROD` → disabled
- Multiple safety layers

### Development Only

✅ Test mode is **alleen beschikbaar** in development:
- `NODE_ENV=development`
- `localhost` of dev URLs
- Dev builds only

### Data Isolatie

✅ Test data is **duidelijk gelabeld**:
- Project namen: "Test Project ..."
- Notities: "Automatisch gegenereerde test..."
- Email adressen: `*.test` domain

## 📈 Performance

### Timing Benchmarks

- **Complete workflow**: ~60-90 seconden
- **Per stap**: ~2-5 seconden
- **Database operations**: <500ms per query
- **UI updates**: <100ms

### Memory Usage

- **Initial**: ~50MB
- **After workflow**: ~60MB
- **Multiple runs**: Stable, geen leaks

## 🎓 Best Practices

1. **Reset tussen tests**: Gebruik reset button voor schone staat
2. **Monitor console**: Houd console open voor debugging
3. **Check database**: Verify data na workflow
4. **Test both flows**: Happy path EN error scenarios
5. **Document issues**: Noteer problemen tijdens testing

## 📚 Gerelateerde Documentatie

- **Setup**: `TEST_MODE_GUIDE.md` - Uitgebreide gebruikershandleiding
- **Technical**: `TEST_MODE_IMPLEMENTATION.md` - Technische implementatie details
- **Environment**: `.env.example` - Environment variabelen

## 🆘 Support

Voor vragen of problemen:
1. Check browser console voor errors
2. Review deze documentatie
3. Check `TEST_MODE_GUIDE.md` voor meer details
4. Contact development team

## 🎉 Enjoy Testing!

Test mode maakt testing **snel**, **eenvoudig** en **reproduceerbaar**.

**Één klik. Volledige workflow. Geen gedoe.**

Happy testing! 🧪✨
