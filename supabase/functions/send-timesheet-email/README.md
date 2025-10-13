# Send Timesheet Email - Supabase Edge Function

Deze Edge Function verstuurt dagstaat emails met PDF bijlage via Resend.

## Setup Instructies

### 1. Deploy de Edge Function

```bash
# Zorg dat je ingelogd bent bij Supabase CLI
supabase login

# Link je project
supabase link --project-ref <your-project-ref>

# Deploy de functie
supabase functions deploy send-timesheet-email
```

### 2. Configureer Supabase Secrets

Je moet de Resend API key instellen als Supabase secret:

```bash
# Haal je Resend API key uit je .env file
# De variabele heet 'Resend_email' in je .env

# Stel de secret in
supabase secrets set Resend_email=<your-resend-api-key>

# Of gebruik RESEND_API_KEY als naam (beide worden ondersteund)
supabase secrets set RESEND_API_KEY=<your-resend-api-key>
```

### 3. Test de Functie

Je kunt de functie testen met:

```bash
supabase functions serve send-timesheet-email
```

En dan een POST request sturen naar `http://localhost:54321/functions/v1/send-timesheet-email`

## API Gebruik

### Request Format

```json
{
  "to": "ontvanger@email.nl",
  "timesheetData": {
    "date": "zondag 12 oktober 2025",
    "client": "Demo Klant BV",
    "project": "Stadbrug Renovatie",
    "location": "Locatie Zuidzijde",
    "status": "Ingediend",
    "notes": "Optionele notitie",
    "workers": [
      {
        "name": "Martien strik",
        "function": "Machinist",
        "hours": 8,
        "break": 30,
        "overtime": null,
        "notes": ""
      }
    ],
    "equipment": [
      {
        "name": "Hitachi ZX210LC",
        "hours": 1,
        "days": 0
      }
    ]
  },
  "pdfBase64": "<base64-encoded-pdf>"
}
```

### Response

Success:
```json
{
  "success": true,
  "data": { ... }
}
```

Error:
```json
{
  "error": "Error message"
}
```

## Environment Variabelen

De functie ondersteunt beide variabele namen:
- `RESEND_API_KEY` (standaard)
- `Resend_email` (fallback, zoals gebruikt in je .env)

## Resend Configuratie

**Let op**: Update de "from" email in `index.ts` regel 92:

```typescript
from: 'ForemanApp <onboarding@resend.dev>', // Update met je geverifieerde domein
```

Je moet een geverifieerd domein hebben in Resend. Zie: https://resend.com/docs/dashboard/domains/introduction

## Troubleshooting

### Functie kan email niet versturen

1. Check of de Resend API key correct is ingesteld:
   ```bash
   supabase secrets list
   ```

2. Check de logs:
   ```bash
   supabase functions logs send-timesheet-email
   ```

3. Zorg dat je een geverifieerd domein hebt in Resend

### CORS errors

De functie ondersteunt CORS voor alle origins. Als je specifieke origins wilt:

```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': 'https://jouweigen.domein.nl',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
```
