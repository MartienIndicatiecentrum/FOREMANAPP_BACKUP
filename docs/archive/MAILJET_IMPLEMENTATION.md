# 📧 Mailjet Email Implementation Guide

Complete implementatie van **2 email systemen** met eenvoudige configuratie om tussen beide te switchen.

---

## 🎯 Beschikbare Oplossingen

### **Optie A: Direct Mailjet (Frontend)**
- ⚠️ **Development only** - API keys in browser
- ✅ Geen CORS issues
- ✅ Snel te testen
- ✅ Geen deployment nodig
- ❌ **NIET veilig voor productie**

### **Optie B: Edge Function (Backend)** ⭐ AANBEVOLEN
- ✅ **Production ready** - API keys op server
- ✅ Veilig en secure
- ✅ Best practice
- ⚠️ Vereist Edge Function deployment
- ✅ Geen CORS problemen meer

---

## 🚀 Quick Start

### 1. **Kies je Email Provider**

Open `.env` en pas `VITE_EMAIL_PROVIDER` aan:

```bash
# Voor snelle test (Optie A - Frontend):
VITE_EMAIL_PROVIDER=mailjet-direct

# Voor productie (Optie B - Edge Function):
VITE_EMAIL_PROVIDER=edge-function
```

### 2. **Start Development Server**

```bash
npm run dev
```

### 3. **Test de Factuurverzending**

1. Navigeer naar een goedgekeurde work order
2. Klik op "Factuur Versturen"
3. Vul email adres in: `jouw-email@example.com`
4. Gebruik verificatiecode: `1234`
5. Klik "Factuur Versturen"

**Let op de kleur van de alert box:**
- 🟡 **Geel/Amber** = Direct Mailjet (development mode)
- 🔵 **Blauw** = Edge Function (production mode)

---

## 📁 Bestandsoverzicht

### **Core Files**

```
📦 Mailjet Implementation
├── 📄 sendMailjetEmail.js                    # Node.js standalone test script
├── 📁 src/
│   ├── 📁 config/
│   │   └── 📄 email.config.ts                # Email provider configuratie
│   ├── 📁 lib/
│   │   ├── 📄 mailjet-client.ts              # Frontend Mailjet client
│   │   └── 📄 invoice-send-mailjet.ts        # Frontend invoice handler
│   └── 📁 pages/
│       └── 📄 InvoiceSend.tsx                # ✅ UPDATED - Beide oplossingen
└── 📁 supabase/
    └── 📁 functions/
        ├── 📁 send-invoice-mailjet/          # Edge Function (nieuwe)
        │   └── 📄 index.ts
        └── 📄 deploy-mailjet.bat             # Deploy script
```

### **Configuration Files**

```
├── 📄 .env                                   # ✅ UPDATED - Email provider setting
└── 📄 MAILJET_IMPLEMENTATION.md             # Deze guide
```

---

## 🔧 Gedetailleerde Setup

### **Optie A: Direct Mailjet Setup** (Development)

#### Stap 1: Verificatie

Check of `.env` de juiste variabelen heeft:

```bash
# Deze moeten aanwezig zijn:
VITE_MAILJET_API_KEY=529fdc69bff98099fa3d4f50cf3501d4
VITE_MAILJET_SECRET_KEY=37b3f89a8cd31f16815961b90aab63b7
VITE_MAILJET_FROM_EMAIL=martienstrik@hotmail.com
VITE_MAILJET_FROM_NAME=Martien Strik
VITE_EMAIL_PROVIDER=mailjet-direct
```

#### Stap 2: Test Standalone Script (Optioneel)

```bash
# Test of Mailjet werkt voordat je de UI gebruikt
node sendMailjetEmail.js
```

Open het bestand en uncomment de test functie onderaan, pas het email adres aan.

#### Stap 3: Test in Browser

```bash
npm run dev
```

Navigeer naar invoice send pagina en verstuur een test factuur.

---

### **Optie B: Edge Function Setup** (Production) ⭐

#### Stap 1: Deploy Edge Function

```bash
cd supabase/functions
.\deploy-mailjet.bat
```

Dit script doet het volgende:
1. Set Mailjet secrets in Supabase
2. Deploy de `send-invoice-mailjet` functie
3. Toont de function URL

**Verwachte output:**
```
========================================
Deploying send-invoice-mailjet function
========================================

Setting Mailjet secrets...
✓ Secrets set successfully

Deploying function...
✓ Function deployed successfully

Function URL: https://hongpvcebredljrxtjsi.supabase.co/functions/v1/send-invoice-mailjet
```

#### Stap 2: Update .env

```bash
VITE_EMAIL_PROVIDER=edge-function
```

#### Stap 3: Herstart Dev Server

```bash
npm run dev
```

#### Stap 4: Test in Browser

De UI zal nu aangeven dat je Edge Function gebruikt (blauwe alert box).

---

## 🔄 Switchen Tussen Modes

### Van Direct naar Edge Function:

```bash
# 1. Update .env
VITE_EMAIL_PROVIDER=edge-function

# 2. Herstart dev server
npm run dev
```

### Van Edge Function naar Direct:

```bash
# 1. Update .env
VITE_EMAIL_PROVIDER=mailjet-direct

# 2. Herstart dev server
npm run dev
```

**Let op:** Je hoeft GEEN code te veranderen! Alleen de `.env` variabele.

---

## 🧪 Testing & Debugging

### **Console Logging**

Beide implementaties hebben uitgebreide logging. Open browser console (F12):

```javascript
// Bij opstarten zie je:
📧 Email Configuration: {
  provider: 'mailjet-direct',
  providerName: 'Mailjet Direct (Frontend)',
  edgeFunctionName: 'send-invoice-mailjet',
  isDirect: true,
  isEdgeFunction: false
}

// Bij versturen:
[InvoiceSend] Starting invoice send process...
[InvoiceSend] Using direct Mailjet (frontend)...
📧 Sending email via Mailjet...
To: customer@example.com
Subject: Factuur FACT-2025-0012 - Project Name
✅ Email sent successfully: { ... }
```

### **Visual Indicators**

De UI toont duidelijk welke mode actief is:

| Mode | Alert Kleur | Text |
|------|------------|------|
| Direct Mailjet | 🟡 Geel/Amber | "⚠️ Direct Mailjet mode (development only)" |
| Edge Function | 🔵 Blauw | "✅ Using secure Edge Function: send-invoice-mailjet" |

### **Test Email Adressen**

Voor development testing gebruik:
- Jouw eigen email adres
- Gmail: `jouw.naam+test@gmail.com` (plus addressing)
- Temp email services: `temp-mail.org`, `guerrillamail.com`

---

## 🐛 Troubleshooting

### **Probleem: "Mailjet credentials not configured"**

**Oorzaak:** `.env` variabelen niet geladen

**Oplossing:**
1. Check of `.env` de `VITE_MAILJET_*` variabelen heeft
2. Herstart dev server: `npm run dev`
3. Hard refresh browser: `Ctrl+Shift+R`

---

### **Probleem: CORS error bij Edge Function**

**Oorzaak:** Edge Function niet goed gedeployed of oude functie nog actief

**Oplossing:**
```bash
# Deploy opnieuw
cd supabase/functions
.\deploy-mailjet.bat

# Check of functie actief is in Supabase Dashboard:
# https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/functions
```

---

### **Probleem: Email komt niet aan**

**Check:**
1. **Spam folder** - Mailjet emails kunnen in spam terechtkomen
2. **Mailjet Dashboard** - Check `https://app.mailjet.com/stats`
3. **Email adres correct?** - Typ fout in email adres
4. **Console errors** - Check browser console (F12)

**Mailjet Status Check:**
```bash
# Test direct via Mailjet API
node sendMailjetEmail.js
```

---

### **Probleem: "Failed to send email" in Edge Function**

**Check:**
1. Secrets correct gezet in Supabase?
2. Supabase Edge Function logs bekijken:
   - Dashboard → Functions → send-invoice-mailjet → Logs

**Secrets opnieuw zetten:**
```bash
supabase secrets set MAILJET_API_KEY=529fdc69bff98099fa3d4f50cf3501d4
supabase secrets set MAILJET_SECRET_KEY=37b3f89a8cd31f16815961b90aab63b7
```

---

## 📊 Feature Comparison

| Feature | Direct Mailjet | Edge Function |
|---------|---------------|---------------|
| **Security** | ❌ Keys in browser | ✅ Keys op server |
| **CORS Issues** | ✅ Geen | ✅ Opgelost |
| **Performance** | ⚠️ Browser request | ✅ Server-side |
| **Setup Time** | ✅ 0 minuten | ⚠️ 5 minuten |
| **Deployment** | ✅ Niet nodig | ⚠️ Supabase CLI |
| **Production Ready** | ❌ Nee | ✅ Ja |
| **Cost** | Gratis | Gratis (within limits) |
| **Monitoring** | ⚠️ Browser only | ✅ Supabase logs |
| **Rate Limiting** | ⚠️ Per client | ✅ Server-side |

---

## 🔐 Security Considerations

### **Direct Mailjet (Development)**

⚠️ **WAARSCHUWING:**
- API keys zijn zichtbaar in browser
- Iedereen met DevTools kan keys zien
- Gebruik ALLEEN voor development/testing
- **NOOIT** in productie gebruiken

### **Edge Function (Production)**

✅ **Veilig:**
- API keys blijven op server
- Niet toegankelijk via browser
- Supabase authenticatie required
- Rate limiting mogelijk
- Logging en monitoring

---

## 🚀 Production Deployment Checklist

Wanneer je naar productie gaat:

- [ ] Edge Function gedeployed naar Supabase
- [ ] `.env` ingesteld op `VITE_EMAIL_PROVIDER=edge-function`
- [ ] Secrets correct gezet in Supabase Dashboard
- [ ] Edge Function getest met test email
- [ ] `VITE_MAILJET_*` variabelen verwijderd uit `.env` (optioneel, voor extra veiligheid)
- [ ] Monitoring ingesteld in Supabase Dashboard
- [ ] Alert notifications geconfigureerd

---

## 📖 API Documentation

### **sendInvoiceViaMailjet()** (Frontend)

```typescript
import { sendInvoiceViaMailjet } from '@/lib/invoice-send-mailjet';

interface InvoiceSendParams {
  workOrderId: string;
  customerEmail: string;
  invoiceNumber: string;
  customMessage?: string;
}

const result = await sendInvoiceViaMailjet({
  workOrderId: 'uuid-here',
  customerEmail: 'customer@example.com',
  invoiceNumber: 'FACT-2025-0001',
  customMessage: 'Optioneel bericht'
});

// Returns:
interface InvoiceSendResult {
  success: boolean;
  message?: string;
  error?: string;
  emailId?: string;
}
```

### **Edge Function** (Backend)

```bash
# Endpoint
POST https://hongpvcebredljrxtjsi.supabase.co/functions/v1/send-invoice-mailjet

# Headers
Authorization: Bearer YOUR_ANON_KEY
Content-Type: application/json

# Body
{
  "workOrderId": "uuid-here",
  "customerEmail": "customer@example.com",
  "invoiceNumber": "FACT-2025-0001",
  "customMessage": "Optional custom message",
  "pdfBase64": "base64-encoded-pdf-data" // Optional
}

# Response (Success)
{
  "success": true,
  "message": "Invoice sent successfully via Mailjet",
  "emailId": "message-id-from-mailjet"
}

# Response (Error)
{
  "success": false,
  "error": "Error message here"
}
```

---

## 🆘 Support & Contact

### **Mailjet Support**
- Dashboard: https://app.mailjet.com
- API Docs: https://dev.mailjet.com
- Status: https://status.mailjet.com

### **Supabase Support**
- Dashboard: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi
- Docs: https://supabase.com/docs/guides/functions
- CLI: https://supabase.com/docs/reference/cli

---

## ✅ Checklist: Implementatie Voltooid

- [x] `sendMailjetEmail.js` standalone script gemaakt
- [x] `src/config/email.config.ts` configuratie gemaakt
- [x] `src/lib/mailjet-client.ts` frontend client gemaakt
- [x] `src/lib/invoice-send-mailjet.ts` frontend handler gemaakt
- [x] `supabase/functions/send-invoice-mailjet/index.ts` Edge Function gemaakt
- [x] `supabase/functions/deploy-mailjet.bat` deploy script gemaakt
- [x] `src/pages/InvoiceSend.tsx` updated met beide oplossingen
- [x] `.env` updated met provider configuratie
- [x] Visual indicators toegevoegd aan UI
- [x] Console logging toegevoegd
- [x] Deze documentatie gemaakt

---

## 📝 Notes & Tips

1. **Default is Direct Mailjet** voor snelle testing
2. **Switch naar Edge Function** voor productie deployment
3. **Browser console** is je vriend voor debugging
4. **Mailjet Dashboard** toont alle verzonden emails
5. **Supabase Function Logs** tonen server-side errors
6. **Test eerst lokaal** voordat je deployed naar productie

---

**🎉 Implementatie compleet! Beide oplossingen zijn nu werkend en makkelijk te switchen.**
