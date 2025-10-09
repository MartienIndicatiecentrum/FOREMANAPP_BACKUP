# PWA Setup & Testing Guide - BouwApp

## ✅ Wat is geïmplementeerd

### 1. PWA Manifest (`/public/manifest.json`)
- ✅ Volledige app metadata (naam, beschrijving, kleuren)
- ✅ Icon configuratie (8 sizes: 16px tot 512px)
- ✅ Display mode: `standalone` (native app feel)
- ✅ Orientation: `portrait-primary` (optimaal voor mobiel)
- ✅ Shortcuts: Snelkoppelingen naar "Nieuwe Dagstaat" en "Overzicht"
- ✅ Screenshots placeholders (desktop & mobile)

### 2. Service Worker (via vite-plugin-pwa)
- ✅ Auto-update strategie (gebruiker krijgt updates automatisch)
- ✅ Asset caching (JS, CSS, HTML, fonts)
- ✅ Runtime caching:
  - Google Fonts: `CacheFirst` (1 jaar cache)
  - Supabase API: `NetworkFirst` (5 min cache, 10s timeout)
- ✅ Offline fallback support

### 3. HTML Meta Tags (`/index.html`)
- ✅ Manifest link
- ✅ Apple Touch Icons (152x152, 192x192)
- ✅ Favicons (16x16, 32x32)
- ✅ PWA meta tags (theme-color, apple-mobile-web-app-capable)

### 4. Vite Configuration (`/vite.config.ts`)
- ✅ vite-plugin-pwa geïnstalleerd en geconfigureerd
- ✅ Workbox runtime caching strategies
- ✅ Development mode disabled (snellere iteratie)

## 📋 Volgende Stappen

### STAP 1: Icons Genereren (VERPLICHT)

**Optie A: Online Generator (Makkelijkst)**
1. Ga naar: https://progressier.com/pwa-icon-generator
2. Upload een 512x512 PNG/SVG met het BouwApp logo
   - Aanbevolen design: ClipboardList icon op blue gradient (#0EA5E9)
3. Download de gegenereerde icons
4. Plaats in `/foremanapp/public/icons/`

**Optie B: Gebruik Lucide Icon**
1. Ga naar: https://lucide.dev/icons/clipboard-list
2. Export als SVG (512x512)
3. Converteer naar PNG met: https://cloudconvert.com/svg-to-png
4. Gebruik optie A om alle sizes te genereren

**Optie C: Tijdelijke Placeholders**
Download placeholder icons van:
```
https://via.placeholder.com/[SIZE]/0EA5E9/FFFFFF?text=B
```
Bijvoorbeeld:
- https://via.placeholder.com/192/0EA5E9/FFFFFF?text=B (voor icon-192x192.png)
- https://via.placeholder.com/512/0EA5E9/FFFFFF?text=B (voor icon-512x512.png)

Save elke URL als `icon-[SIZE]x[SIZE].png` in `/foremanapp/public/icons/`

### STAP 2: Build & Test

#### 2.1 Production Build
```bash
cd foremanapp
npm run build
```

#### 2.2 Preview Build (Test PWA lokaal)
```bash
npm run preview
```

#### 2.3 Chrome DevTools Verificatie
1. Open http://localhost:4173 (na `npm run preview`)
2. Open Chrome DevTools (F12)
3. Ga naar **Application** tab
4. Check:
   - **Manifest**: Zie je alle icons en metadata?
   - **Service Workers**: Is de SW geregistreerd en actief?
   - **Cache Storage**: Zie je workbox caches?

#### 2.4 Lighthouse PWA Audit
1. In Chrome DevTools → **Lighthouse** tab
2. Selecteer **Progressive Web App** category
3. Click **Generate report**
4. **Target**: 100% PWA score

✅ **Expected Results:**
- Installable (manifest + service worker)
- Fast and reliable (offline support)
- Works offline (cached assets)
- Optimized for mobile

### STAP 3: Test "Add to Home Screen"

#### Android (Chrome/Edge)
1. Open de app op mobiel
2. Klik op menu (⋮) → "Add to Home Screen"
3. Check:
   - ✅ Correct icon verschijnt
   - ✅ App naam correct
   - ✅ Opent in standalone mode (geen browser UI)

#### iOS (Safari)
1. Open de app in Safari
2. Klik op Share button → "Add to Home Screen"
3. Check:
   - ✅ Apple Touch Icon verschijnt
   - ✅ App naam correct
   - ✅ Opent als standalone app

### STAP 4: Offline Test

1. Open app in browser
2. Chrome DevTools → **Network** tab
3. Check **Offline** checkbox
4. Herlaad pagina (F5)
5. **Expected**: App laadt vanuit cache (geen netwerk errors)

## 🔧 Troubleshooting

### Icons niet zichtbaar in manifest
**Probleem**: Chrome DevTools toont error bij icons
**Oplossing**:
1. Check dat icons bestaan in `/public/icons/`
2. Rebuild: `npm run build`
3. Hard refresh: Ctrl+Shift+R

### Service Worker niet geregistreerd
**Probleem**: SW shows "not registered" in DevTools
**Oplossing**:
1. Check console voor errors
2. Rebuild: `npm run build && npm run preview`
3. Clear site data: DevTools → Application → Clear storage

### App niet installable
**Probleem**: "Add to Home Screen" optie verschijnt niet
**Oplossing**:
1. Check manifest is valid (DevTools → Application → Manifest)
2. Service Worker moet actief zijn
3. HTTPS vereist (of localhost)
4. Icons moeten 192x192 en 512x512 bevatten

### Offline mode werkt niet
**Probleem**: App werkt niet zonder internet
**Oplossing**:
1. Check Workbox cache in DevTools → Application → Cache Storage
2. Rebuild en hard refresh
3. Check service worker errors in console

## 📊 PWA Checklist

Voordat je live gaat, check:

- [ ] Icons gegenereerd (alle 10 sizes)
- [ ] Maskable icons getest op https://maskable.app/
- [ ] Manifest geldig (geen errors in DevTools)
- [ ] Service Worker geregistreerd en actief
- [ ] Lighthouse PWA score = 100%
- [ ] "Add to Home Screen" werkt op Android
- [ ] "Add to Home Screen" werkt op iOS
- [ ] Offline mode werkt (cached assets laden)
- [ ] App opent in standalone mode (geen browser UI)
- [ ] Shortcuts werken (indien ondersteund door OS)

## 🚀 Deployment Checklist

Bij deployment naar productie:

1. **HTTPS Verplicht**: PWA werkt alleen op HTTPS (of localhost)
2. **Cache Strategy**: Pas cache expiration aan indien nodig
3. **Version Control**: Update manifest version bij grote updates
4. **Analytics**: Track installaties met analytics events
5. **Update Strategy**: Informeer gebruikers bij nieuwe versies

## 📱 Progressive Enhancement

De PWA werkt nu als volgt:

### Met Internet (Online)
- ✅ Volledige functionaliteit
- ✅ Realtime Supabase sync
- ✅ Fresh content

### Zonder Internet (Offline)
- ✅ App shell laadt (cached)
- ✅ Static assets beschikbaar
- ⚠️ Supabase calls falen gracefully
- ℹ️ Toon offline indicator (optioneel toe te voegen)

## 🎯 Volgende Optimalisaties (Optioneel)

1. **Offline Indicator**
   ```tsx
   // Add to App.tsx
   const [isOnline, setIsOnline] = useState(navigator.onLine);

   useEffect(() => {
     const handleOnline = () => setIsOnline(true);
     const handleOffline = () => setIsOnline(false);

     window.addEventListener('online', handleOnline);
     window.addEventListener('offline', handleOffline);

     return () => {
       window.removeEventListener('online', handleOnline);
       window.removeEventListener('offline', handleOffline);
     };
   }, []);
   ```

2. **Update Notification**
   - Toon toast bij nieuwe service worker versie
   - "New version available - Reload to update"

3. **Offline Data Sync**
   - Queue API calls tijdens offline
   - Sync wanneer online komt (background sync API)

4. **Push Notifications** (indien gewenst)
   - Notifications bij goedgekeurde dagstaten
   - Herinneringen voor dagstaat invullen

## 📚 Documentatie

- **Vite PWA Plugin**: https://vite-pwa-org.netlify.app/
- **Workbox**: https://developer.chrome.com/docs/workbox/
- **PWA Best Practices**: https://web.dev/pwa-checklist/
- **Manifest Validator**: https://manifest-validator.appspot.com/

## 🎉 Success!

Na het voltooien van deze stappen heb je een volledig functionele PWA!

**Benefits:**
- 📱 Installable app (zoals native app)
- ⚡ Sneller laden (cached assets)
- 🔌 Offline support (basic functionality)
- 🎨 Native app feel (standalone mode)
- 🏠 Home screen icon
- 🚀 Better mobile UX
