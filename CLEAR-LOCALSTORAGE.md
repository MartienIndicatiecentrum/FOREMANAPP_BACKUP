# LocalStorage Cleanup Instructie

## Probleem
Oude localStorage data kan lege `machine_id` entries bevatten die een foreign key error veroorzaken bij het opslaan van dagstaten.

## Oplossing

### Optie 1: Via Browser Console
1. Open de browser Developer Tools (F12)
2. Ga naar de Console tab
3. Voer dit commando uit:
```javascript
localStorage.removeItem('timesheetFormData');
window.location.reload();
```

### Optie 2: Via Application Tab
1. Open Developer Tools (F12)
2. Ga naar Application tab
3. Onder "Storage" → "Local Storage" → selecteer je domein
4. Vind "timesheetFormData" en klik op delete (🗑️)
5. Refresh de pagina (F5)

### Optie 3: Hard Refresh
1. Druk op Ctrl + Shift + R (Windows/Linux) of Cmd + Shift + R (Mac)
2. Of Ctrl + F5

## Verificatie
Na het clearen:
1. Ga naar Nieuwe Dagstaat
2. Vul een medewerker en functie in
3. Probeer op te slaan
4. De error zou nu opgelost moeten zijn

## Alternatief: Test in Incognito Mode
Open een nieuw Incognito/Private venster om zonder oude localStorage data te testen.
