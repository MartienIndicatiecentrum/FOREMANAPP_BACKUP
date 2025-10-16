# Send Invoice Email Edge Function

Deze Supabase Edge Function verstuurt factuur emails via Resend.

## Deployment Instructies

### 1. Login bij Supabase CLI

```bash
# Login met access token
npx supabase login

# Of set de access token als environment variable
export SUPABASE_ACCESS_TOKEN=sbp_87c98f64c53b66b7e2b893e15bd7cf89652b5ee9
```

### 2. Deploy de Edge Function

```bash
# Deploy de function
npx supabase functions deploy send-invoice-email --project-ref vqypzyhqgszgzbhwhitz

# Of deploy alle functions
npx supabase functions deploy
```

### 3. Configureer Resend API Key Secret

De Resend API key moet als secret worden toegevoegd aan Supabase:

```bash
# Set Resend API key als secret
npx supabase secrets set RESEND_API_KEY=re_4j7XAGuj_Ka6EZyPXbazkaYgVYMaTNCir --project-ref vqypzyhqgszgzbhwhitz
```

Of via Supabase Dashboard:
1. Ga naar: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/settings/functions
2. Klik op "Manage secrets"
3. Voeg toe:
   - Key: `RESEND_API_KEY`
   - Value: `re_4j7XAGuj_Ka6EZyPXbazkaYgVYMaTNCir`

### 4. Test de Function

```bash
# Test de function lokaal
npx supabase functions serve send-invoice-email

# Test met curl
curl -X POST https://vqypzyhqgszgzbhwhitz.supabase.co/functions/v1/send-invoice-email \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "to": "test@example.com",
    "invoiceData": {
      "week_number": 42,
      "year": 2024,
      "week_start": "14 okt 2024",
      "week_end": "20 okt 2024",
      "client_name": "Test Klant",
      "project_name": "Test Project",
      "total_hours": "40.00",
      "total_staff_costs": 1000,
      "total_machine_costs": 200,
      "total_costs": 1200,
      "btw_percentage": 21,
      "btw_amount": 252,
      "total_including_btw": 1452,
      "invoice_date": "21 okt 2024",
      "notes": ""
    },
    "pdfBase64": null
  }'
```

## Function Details

### Request Body

```typescript
{
  to: string | string[],        // Email address(es)
  invoiceData: {
    week_number: number,
    year: number,
    week_start: string,
    week_end: string,
    client_name: string,
    project_name: string,
    total_hours: string,
    total_staff_costs: number,
    total_machine_costs: number,
    total_costs: number,
    btw_percentage: number,
    btw_amount: number,
    total_including_btw: number,
    invoice_date: string,
    notes?: string
  },
  pdfBase64?: string             // Optional PDF attachment
}
```

### Response

Success:
```json
{
  "success": true,
  "data": {
    "id": "email-id",
    "from": "facturen@xrsimulations.eu",
    "to": ["recipient@example.com"],
    "created_at": "2024-10-21T10:30:00.000Z"
  }
}
```

Error:
```json
{
  "error": "Error message"
}
```

## Email Details

- **From**: ForemanApp Facturen <facturen@xrsimulations.eu>
- **Subject**: Factuur Week {week_number} {year} - {project_name}
- **Format**: HTML email met professionele styling
- **Attachment**: PDF factuur (optioneel)

## Frontend Integration

De frontend roept deze function aan in `EmployeeInvoiceOverview.tsx`:

```typescript
const { data, error } = await supabase.functions.invoke('send-invoice-email', {
  body: {
    to: 'klant@example.com',
    invoiceData,
    pdfBase64,
  },
});
```

## TODO

- [ ] Voeg email adres toe aan clients tabel
- [ ] Haal client email op uit database
- [ ] Voeg CC/BCC ondersteuning toe
- [ ] Implementeer email templates in database
- [ ] Voeg tracking/logging toe voor verzonden emails
