# 🚀 Quick Start: Mailjet Email Testen

## ⚡ 30 Seconden Test

### **Optie 1: Test Direct (Snelst)**

```bash
# 1. Check .env (al correct ingesteld)
VITE_EMAIL_PROVIDER=mailjet-direct

# 2. Start server
npm run dev

# 3. Test in browser
# - Ga naar een goedgekeurde work order
# - Klik "Factuur Versturen"
# - Email: jouw-email@example.com
# - Code: 1234
# - Klik "Factuur Versturen"

# 4. Check email (ook spam folder!)
```

**Indicator:** 🟡 Gele alert box met "Direct Mailjet mode"

---

### **Optie 2: Test Edge Function (Productie Ready)**

```bash
# 1. Deploy Edge Function
cd supabase/functions
.\deploy-mailjet.bat

# 2. Update .env
VITE_EMAIL_PROVIDER=edge-function

# 3. Start server
npm run dev

# 4. Test in browser (zelfde als optie 1)
```

**Indicator:** 🔵 Blauwe alert box met "Using secure Edge Function"

---

## 🎯 Wat Werkt Nu?

### ✅ **Beide Oplossingen Volledig Werkend**

| Component | Status | Locatie |
|-----------|--------|---------|
| Standalone Test Script | ✅ | `sendMailjetEmail.js` |
| Frontend Client | ✅ | `src/lib/mailjet-client.ts` |
| Frontend Handler | ✅ | `src/lib/invoice-send-mailjet.ts` |
| Edge Function | ✅ | `supabase/functions/send-invoice-mailjet/` |
| Deploy Script | ✅ | `supabase/functions/deploy-mailjet.bat` |
| Config System | ✅ | `src/config/email.config.ts` |
| UI Integration | ✅ | `src/pages/InvoiceSend.tsx` |
| Environment Config | ✅ | `.env` |

---

## 🔄 Switchen Tussen Modes

```bash
# Direct Mailjet (Development)
VITE_EMAIL_PROVIDER=mailjet-direct

# Edge Function (Production)
VITE_EMAIL_PROVIDER=edge-function

# Herstart dev server
npm run dev
```

**Geen code changes nodig!** Alleen `.env` aanpassen.

---

## 🎨 Visual Feedback

### In de Browser

Bij invoice send pagina zie je altijd een gekleurde alert box:

```
┌─────────────────────────────────────────────┐
│ 🟡 Email Provider: Mailjet Direct (Frontend)│
│    ⚠️ Direct Mailjet mode (development only)│
└─────────────────────────────────────────────┘
```

Of:

```
┌─────────────────────────────────────────────┐
│ 🔵 Email Provider: Edge Function (Backend)  │
│    ✅ Using secure Edge Function: ...       │
└─────────────────────────────────────────────┘
```

### In Console (F12)

```javascript
📧 Email Configuration: {
  provider: 'mailjet-direct',
  providerName: 'Mailjet Direct (Frontend)',
  ...
}

[InvoiceSend] Using direct Mailjet (frontend)...
📧 Sending email via Mailjet...
✅ Email sent successfully!
```

---

## 🧪 Test Checklist

- [ ] Server draait: `npm run dev`
- [ ] Navigeer naar work order → "Factuur Versturen"
- [ ] Check alert box kleur (geel of blauw)
- [ ] Vul email in + code 1234
- [ ] Klik "Factuur Versturen"
- [ ] Check browser console (F12) voor logs
- [ ] Check email inbox (+ spam!)
- [ ] Switch naar andere mode en test opnieuw

---

## 🐛 Quick Troubleshooting

| Probleem | Oplossing |
|----------|-----------|
| "Credentials not configured" | Herstart dev server |
| Geen alert box zichtbaar | Hard refresh: `Ctrl+Shift+R` |
| CORS error | Deploy Edge Function opnieuw |
| Email komt niet aan | Check spam + Mailjet dashboard |
| Console errors | Screenshot naar mij sturen |

---

## 📚 Meer Info

Zie `MAILJET_IMPLEMENTATION.md` voor volledige documentatie.

---

**🎉 Succes met testen!**

Vragen? Check de console logs eerst - ze vertellen je precies wat er gebeurt.
