# Volledige Workflow Navigator Gids

## 🎯 Workflow Overzicht

De complete workflow bestaat uit 5 handmatige stappen met automatische navigatie:

1. **Dagstaat indienen** (Voorman pagina)
2. **Kantoor goedkeuring** (Office - Dagstaten tab)
3. **Weekstaat genereren** (Office - Afrekenstaten tab)
4. **Opdrachtbon genereren** (Office - Opdrachtbonnen tab)
5. **Client goedkeuring** (Client portaal - nog te implementeren)

## 📋 Stap voor Stap Handleiding

### Voorbereiding

1. Open je browser en navigeer naar http://localhost:8086
2. Log in met je office credentials
3. Zorg dat Workflow Navigator is **ingeschakeld** (toggle ON met "Actief" badge)

### Stap 1: Dagstaat Indienen (Voorman)

**Locatie**: `/foreman`

**Acties**:
1. Klik op "Test Voorman App" knop (rechtsboven)
2. Controleer dat Workflow Navigator actief is
3. Vul het dagstaat formulier in:
   - Selecteer project en locatie
   - Voeg medewerkers toe met uren
   - Voeg eventueel materieel toe
   - Voeg optionele notities toe
4. Klik op **"Opslaan"** knop

**Resultaat**:
- ✅ Dagstaat wordt opgeslagen met status "SUBMITTED"
- 🧭 Toast melding: "Navigeren naar: Stap 2: Kantoor - Dagstaat goedkeuren"
- 🔄 Na 1.5 seconden: automatische navigatie naar Office pagina, Dagstaten tab

### Stap 2: Kantoor Goedkeuring (Office - Dagstaten)

**Locatie**: `/office` (tab: "Dagstaten")

**Acties**:
1. Je bent automatisch op de Dagstaten tab
2. **⚡ NIEUW**: De ingediende dagstaat wordt automatisch geopend in detail view
3. Bekijk de dagstaat details en klik op **"Keur goed"**
   - Of ga terug naar de lijst en klik **"Keur alles goed"** voor batch goedkeuring

**Resultaat**:
- ✅ Dagstaat(en) status wordt "LOCKED"
- 🧭 Toast melding: "Navigeren naar: Stap 3: Kantoor - Weekstaat genereren"
- 🔄 Na 1.5 seconden: automatische navigatie naar Afrekenstaten tab

### Stap 3: Weekstaat Genereren (Office - Afrekenstaten)

**Locatie**: `/office` (tab: "Afrekenstaten")

**Acties**:
1. Je bent automatisch op de Afrekenstaten tab
2. Vul het formulier in:
   - Selecteer project
   - Kies jaar en weeknummer
   - Controleer de preview van dagstaten
3. Klik op **"Genereer Afrekenstaat"** knop

**Resultaat**:
- ✅ Weekstaat wordt aangemaakt
- 🧭 Toast melding: "Navigeren naar: Stap 4: Kantoor - Opdrachtbon genereren"
- 🔄 Na 1.5 seconden: automatische navigatie naar Opdrachtbonnen tab
- 🔄 Pagina refresh na 2 seconden

### Stap 4: Opdrachtbon Genereren (Office - Opdrachtbonnen)

**Locatie**: `/office` (tab: "Opdrachtbonnen")

**Acties**:
1. Je bent automatisch op de Opdrachtbonnen tab
2. Zoek de nieuwe opdrachtbon met status "Concept"
3. Klik op **"Verzenden naar klant"** knop

**Resultaat**:
- ✅ Opdrachtbon status wordt "SENT"
- ✅ Vervaldatum wordt ingesteld (7 dagen)
- 🧭 Toast melding: "Navigeren naar: Stap 5: Client - Goedkeuring opdrachtbon"
- 🔄 Navigatie naar client portaal (indien beschikbaar)
- **LET OP**: Client portaal moet nog geïmplementeerd worden, dus workflow eindigt hier

### Stap 5: Client Goedkeuring (Toekomstig)

**Locatie**: `/client` (nog te implementeren)

**Acties**:
- Client portaal moet nog gebouwd worden
- Hier kan de klant de opdrachtbon goedkeuren of afwijzen

**Resultaat**:
- 🎉 "Workflow Compleet!" melding
- Workflow kan worden gereset voor een nieuwe cyclus

## 🎨 Visuele Feedback

### Workflow Navigator Card

De purple card toont:
- **Huidige stap**: Welke stap je nu uitvoert
- **Volgende stap**: Waar je naartoe gaat
- **Reset knop**: Start workflow opnieuw
- **Tip**: Handmatige acties, automatische navigatie

### Toast Notificaties

- **Blauw (info)**: Navigeren naar volgende stap
- **Groen (success)**: Actie succesvol voltooid
- **Rood (error)**: Fout opgetreden

### Console Logging

Open browser console (F12) om debug logs te zien:
```
🧭 Workflow Navigator ENABLED
🧭 Action "timesheet_submitted" triggers navigation from foreman
🧭 Navigating: Stap 1 → Stap 2
```

## 🔧 Technische Details

### Workflow State

Opgeslagen in `localStorage` met key `workflow_navigator_state`:

```typescript
{
  enabled: true,
  currentStep: 'office_timesheets',
  timestamp: 1234567890,
  contextData: { timesheetId: 'abc-123' } // Optional context data passed between steps
}
```

**Context Data**:
- Wordt gebruikt om specifieke informatie door te geven tussen workflow stappen
- Bijvoorbeeld: timesheetId van Foreman naar Office voor automatische detail view
- Wordt via React Router navigation state doorgegeven

### Workflow Steps Configuratie

```typescript
const WORKFLOW_STEPS = {
  foreman: {
    path: '/foreman',
    title: 'Stap 1: Voorman - Dagstaat indienen',
    nextStep: 'office_timesheets',
    trigger: 'timesheet_submitted',
    tab: null
  },
  office_timesheets: {
    path: '/office',
    title: 'Stap 2: Kantoor - Dagstaat goedkeuren',
    nextStep: 'office_statements',
    trigger: 'timesheet_approved',
    tab: 'timesheets'
  },
  office_statements: {
    path: '/office',
    title: 'Stap 3: Kantoor - Weekstaat genereren',
    nextStep: 'office_workorders',
    trigger: 'statement_generated',
    tab: 'statements'
  },
  office_workorders: {
    path: '/office',
    title: 'Stap 4: Kantoor - Opdrachtbon genereren',
    nextStep: 'client_approval',
    trigger: 'workorder_generated',
    tab: 'workorders'
  },
  client_approval: {
    path: '/client',
    title: 'Stap 5: Client - Goedkeuring opdrachtbon',
    nextStep: 'complete',
    trigger: 'workorder_approved',
    tab: null
  }
}
```

### Triggers Per Stap

| Stap | Trigger | Locatie |
|------|---------|---------|
| 1 → 2 | `timesheet_submitted` | `Foreman.tsx:61` |
| 2 → 3 | `timesheet_approved` | `TimesheetOverview.tsx:294, 474` |
| 3 → 4 | `statement_generated` | `Office.tsx:183` |
| 4 → 5 | `workorder_generated` | `WorkOrderManagement.tsx:224` |

## 🐛 Troubleshooting

### Workflow start niet

**Probleem**: Workflow Navigator is ingeschakeld maar navigatie gebeurt niet

**Oplossingen**:
1. Check browser console voor 🧭 logs
2. Klik op "Reset" knop
3. Refresh de pagina (F5)
4. Check localStorage (F12 → Application → localStorage)

### Blijft hangen op één stap

**Probleem**: Navigatie gebeurt niet na actie

**Oplossingen**:
1. Check of je de juiste actie uitvoert (bijv. "Keur goed" klikken)
2. Kijk in console of trigger wordt aangeroepen
3. Check of currentStep juist is in localStorage
4. Reset de workflow en start opnieuw

### Verkeerde tab wordt geopend

**Probleem**: Office pagina opent maar verkeerde tab is actief

**Oplossingen**:
1. Check of `activeTab` state in Office.tsx correct wordt gezet
2. Kijk naar navigation state logging in console
3. Manually switch naar juiste tab
4. Bug rapporteren als het consistent gebeurt

### Client portaal niet gevonden

**Probleem**: Na opdrachtbon verzenden → 404 error

**Verwacht**: Dit is normaal! Client portaal moet nog gebouwd worden.

**Workaround**:
- Navigeer handmatig terug naar `/office`
- Of click "Reset" en start nieuwe workflow

## 📊 Test Scenario

### Complete Workflow Test

1. ✅ **Start**: Schakel Workflow Navigator in
2. ✅ **Stap 1**: Vul dagstaat in als voorman → Submit
3. ✅ **Check**: Auto-navigatie naar Office/Dagstaten
4. ✅ **Stap 2**: Keur dagstaat goed
5. ✅ **Check**: Auto-navigatie naar Office/Afrekenstaten
6. ✅ **Stap 3**: Genereer weekstaat
7. ✅ **Check**: Auto-navigatie naar Office/Opdrachtbonnen
8. ✅ **Stap 4**: Verzend opdrachtbon
9. ✅ **Check**: Navigatie naar /client (verwacht 404)
10. ✅ **Reset**: Klik Reset en start opnieuw

### Snelle Test (per stap)

**Test Stap 1 → 2**:
1. Ga naar `/foreman`
2. Enable workflow
3. Submit timesheet
4. Verify navigation

**Test Stap 2 → 3**:
1. Ga naar `/office` tab Dagstaten
2. Enable workflow
3. Approve timesheet
4. Verify navigation

**Test Stap 3 → 4**:
1. Ga naar `/office` tab Afrekenstaten
2. Enable workflow
3. Generate statement
4. Verify navigation

**Test Stap 4 → 5**:
1. Ga naar `/office` tab Opdrachtbonnen
2. Enable workflow
3. Send work order
4. Verify navigation attempt (404 expected)

## 🚀 Toekomstige Uitbreidingen

### Client Portaal (Stap 5)

**Benodigde Functionaliteit**:
- Client authenticatie (link via email)
- Opdrachtbon bekijken
- Goedkeuren/Afwijzen met reden
- PDF download

**Workflow Trigger**:
```typescript
// In client portal component
checkAutoNavigate('workorder_approved', 'client_approval', navigate);
```

### Extra Stappen Toevoegen

Om nieuwe stappen toe te voegen:

1. **Update WORKFLOW_STEPS** in `workflow-navigator.ts`
2. **Voeg route toe** in routing
3. **Voeg trigger toe** in component waar actie plaatsvindt
4. **Test de volledige flow**

Voorbeeld voor nieuwe stap:
```typescript
nieuwe_stap: {
  path: '/nieuwe-pagina',
  title: 'Stap X: Beschrijving',
  nextStep: 'volgende_stap',
  trigger: 'actie_voltooid',
  tab: null // of 'tab-name' voor Office tabs
}
```

## 📞 Support

**Vragen of problemen?**
1. Check console logs (F12)
2. Check localStorage state
3. Test met nieuwe browser session (incognito)
4. Rapporteer bugs met:
   - Browser en versie
   - Console logs
   - Stappen om te reproduceren
   - Screenshots

## ✨ Succes Criteria

De workflow is succesvol als:
- ✅ Alle 5 stappen zijn gedefinieerd
- ✅ Auto-navigatie werkt tussen stappen
- ✅ Tabs worden correct geopend in Office
- ✅ Context data wordt doorgegeven (timesheetId voor auto-selection)
- ✅ Ingediende dagstaat wordt automatisch geopend in Office
- ✅ Toast notificaties verschijnen
- ✅ State blijft bewaard in localStorage
- ✅ Reset functie werkt correct
- ✅ Console logging is helder en nuttig

## 🎓 Conclusie

Je hebt nu een volledig geautomatiseerde workflow navigator die:
- **5 stappen** ondersteunt
- **Automatisch navigeert** tussen pagina's
- **Tabs beheerd** binnen Office pagina
- **Gebruiksvriendelijk** is met visuele feedback
- **Uitbreidbaar** is voor toekomstige stappen
- **Debugbaar** is met console logging

**Veel succes met het testen van de workflow!** 🚀
