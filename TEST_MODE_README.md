# 🧪 Test Mode - Complete Workflow Automation

## 📖 Wat Is Dit?

**Test Mode** is een development feature die de **complete VoormanApp workflow automatiseert** voor testing, demo's en development. In plaats van handmatig door alle stappen te gaan, klikt je één knop en de hele flow wordt automatisch uitgevoerd.

```
⚡ ÉÉN KLIK → VOLLEDIGE WORKFLOW (60 seconden)
```

## 🎯 Quick Start

### Stap 1: Setup (Eenmalig, 2 minuten)

**❌ Error "Niet ingelogd"?** → **Lees eerst: `QUICK_FIX.md`**

Maak een test account aan via Supabase Dashboard:
```
Email: test@voormanapp.dev
Password: Test123!
Role: OFFICE (via SQL: INSERT INTO user_roles...)
```

> **Waarom?** Test mode gebruikt échte database operaties, dus je hebt een echt account nodig voor RLS policies.

### Stap 2: Log In

```bash
1. npm run dev
2. http://localhost:8086/auth
3. Log in met je test account
```

### Stap 3: Activeer Test Mode

```bash
# Optie 1: URL
http://localhost:8086/?testMode=true

# Optie 2: Landing page
Klik "Test Modus" card (oranje, 4e card)

# Optie 3: Header menu
Klik "Test Mode" button in app header
```

### Stap 4: Run Workflow

```bash
1. Open Test Mode Toggle panel
2. Klik "⚡ Run Complete Workflow"
3. Wacht 60 seconden
4. Done! 🎉
```

## 🔄 Wat Gebeurt Er Automatisch?

```
┌──────────────────────────────────────┐
│  VOLLEDIGE WORKFLOW IN 60 SECONDEN  │
├──────────────────────────────────────┤
│  1. ✅ Test Project Setup            │
│  2. ✅ Dagstaat + 3-5 Medewerkers    │
│  3. ✅ Materialen + Uren             │
│  4. ✅ Automatisch Indienen          │
│  5. ✅ Kantoor Goedkeuring           │
│  6. ✅ Afrekenstaat Genereren        │
│  7. ✅ Opdrachtbon Maken             │
│  8. ✅ Klant Goedkeuring             │
│  9. 🎉 WORKFLOW COMPLEET!            │
└──────────────────────────────────────┘
```

Realistische test data:
- Nederlandse namen: `Jan de Vries`, `Piet Bakker`
- Functies: `Timmerman`, `Metselaar`
- Materialen: `Graafmachine`, `Kraan`
- Werkuren: 8-10 uur, 30% kans op overwerk

## 📚 Documentatie

| Document | Wanneer Te Lezen |
|----------|-----------------|
| **QUICK_FIX.md** | ⚡ Je krijgt "Niet ingelogd" error |
| **TEST_MODE_SETUP.md** | 🔧 Eerste keer setup + account maken |
| **TEST_MODE_GUIDE.md** | 📖 Uitgebreide gebruikershandleiding |
| **AUTOMATED_WORKFLOW_GUIDE.md** | 🤖 Details over automatisering |
| **TEST_MODE_IMPLEMENTATION.md** | 💻 Technische implementatie details |

## 🎮 Gebruik Scenarios

### Scenario 1: Quick Demo (30 sec)
```bash
1. Log in
2. Test mode ON
3. Run workflow
4. Show results to stakeholders
```

### Scenario 2: Development Testing
```bash
1. Make code changes
2. Run workflow to test
3. Check if everything still works
4. Debug if needed
```

### Scenario 3: QA Testing
```bash
1. Reset workflow
2. Run complete flow
3. Verify all status transitions
4. Check database consistency
```

### Scenario 4: Performance Testing
```bash
1. Run workflow 10x
2. Monitor timing
3. Check for memory leaks
4. Analyze database queries
```

## 🎨 UI Componenten

### 1. Landing Page Card
```
┌────────────────┐
│     🧪         │
│  Test Modus    │
│     [DEV]      │
│                │
│  Automatische  │
│   workflow     │
│                │
│ [Start Test ⚡]│
└────────────────┘
```
4e card op landing page (alleen in development)

### 2. Test Mode Menu (Header)
```
┌──────────────────┐
│ 🧪 Test Mode [ON]│
├──────────────────┤
│ ▶ Start/Stop     │
│ 🔄 Reset         │
│ ℹ Info           │
└──────────────────┘
```
Compact dropdown in app header

### 3. Test Mode Toggle Panel
```
┌─────────────────────────────────────┐
│ 🧪 Test Mode          [Actief]     │
├─────────────────────────────────────┤
│ [Stop Test Mode] [🔄]              │
│                                     │
│ [⚡ Run Complete Workflow]         │
├─────────────────────────────────────┤
│ Workflow Status:                    │
│ ✓ 1. Dagstaat Aanmaken             │
│ ✓ 2. Kantoor Goedkeuring           │
│ • 3. Afrekenstaat [Actief]         │
│   4. Opdrachtbon                    │
│   5. Klant Goedkeuring              │
└─────────────────────────────────────┘
```
Volledig control panel met real-time status

## 🔍 Monitoring

### Browser Console
```javascript
🧪 [init] Starting test workflow...
🧪 [project] Test project gevonden
🧪 [timesheet] Dagstaat aanmaken...
🧪 [timesheet] Dagstaat ingediend
🧪 [approval] Dagstaat goedgekeurd
🧪 [statement] Afrekenstaat gegenereerd
🧪 [workorder] Opdrachtbon verzonden
🧪 [client] Opdrachtbon goedgekeurd
🧪 [complete] 🎉 Workflow compleet!
```

### Toast Notifications
- ✅ Real-time progress updates
- ✅ Success confirmations
- ❌ Error messages
- 🎉 Completion celebration

## 🔧 Troubleshooting

### "Niet ingelogd"
→ Lees `QUICK_FIX.md` - Je hebt een test account nodig

### "Permission denied"
→ Check je role: `SELECT role FROM user_roles WHERE user_id = auth.uid()`

### "Project not found"
→ Workflow maakt automatisch een project aan, wacht even

### Workflow hangt
→ Check browser console voor errors, gebruik Reset button

## 🔒 Veiligheid

✅ **Automatisch disabled in productie**
- Hostname check: `voormanapp.com` → disabled
- Environment check: `import.meta.env.PROD` → disabled
- Multiple safety layers

✅ **Gebruikt echte authenticatie**
- Real Supabase auth
- RLS policies respected
- Audit trail compleet

✅ **Test data gelabeld**
- Duidelijke namen: "Test Project ..."
- Test email: `*.test` domain
- Notities: "Automatisch gegenereerd..."

## 📊 Performance

- **Complete workflow**: 60-90 seconden
- **Per stap**: 2-5 seconden
- **Database ops**: <500ms per query
- **UI updates**: <100ms
- **Memory**: Stable, geen leaks

## 🎓 Best Practices

1. ✅ **Reset tussen tests** - Schone staat voor elke test
2. ✅ **Monitor console** - Houd console open voor debugging
3. ✅ **Check database** - Verify data na workflow
4. ✅ **Test beide flows** - Happy path EN error scenarios
5. ✅ **Document issues** - Noteer problemen tijdens testing

## 🗑️ Cleanup

```sql
-- Delete test data
DELETE FROM timesheets
WHERE notes ILIKE '%automatisch gegenereerde test%';

DELETE FROM projects
WHERE name ILIKE '%test project%';

-- OR: Complete reset
supabase db reset
```

## 🎉 Geniet van Testing!

Test mode maakt testing **snel**, **eenvoudig** en **reproduceerbaar**.

**Één klik. Volledige workflow. Geen gedoe.**

---

## 🆘 Support

Voor vragen of problemen:
1. Check `QUICK_FIX.md` voor common issues
2. Review browser console voor errors
3. Check documentatie in deze folder
4. Contact development team

## 📦 Files Overview

```
foremanapp/
├── TEST_MODE_README.md                 ← JE BENT HIER
├── QUICK_FIX.md                        ← Start hier bij errors
├── TEST_MODE_SETUP.md                  ← Eenmalige setup
├── TEST_MODE_GUIDE.md                  ← Uitgebreide handleiding
├── AUTOMATED_WORKFLOW_GUIDE.md         ← Automation details
└── TEST_MODE_IMPLEMENTATION.md         ← Technical docs
```

**Happy Testing!** 🧪✨
