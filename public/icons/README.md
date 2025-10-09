# PWA Icons Guide

Deze directory bevat alle icons die nodig zijn voor de BouwApp PWA.

## Vereiste Icon Sizes

### Basis Icons (Verplicht)
- `icon-16x16.png` - Favicon (browser tab)
- `icon-32x32.png` - Favicon (browser tab)
- `icon-72x72.png` - iOS Safari
- `icon-96x96.png` - Android Chrome
- `icon-128x128.png` - Android Chrome
- `icon-144x144.png` - Windows tiles
- `icon-152x152.png` - iOS Safari (iPad)
- `icon-192x192.png` - Android Chrome home screen (maskable)
- `icon-384x384.png` - Android Chrome
- `icon-512x512.png` - Android Chrome splash screen (maskable)

### Screenshots (Optioneel, voor app stores)
- `desktop-1.png` (1280x720) - Desktop screenshot
- `mobile-1.png` (750x1334) - Mobile screenshot

## Design Specificaties

### Kleurenschema
- **Primary Color**: `#0EA5E9` (Blue - constructie thema)
- **Accent Color**: `#F97316` (Orange - accent)
- **Background**: `#F5F8FB` (Light blue-grey)

### Icon Design Guidelines

1. **Maskable Icons** (192x192 en 512x512)
   - Safe zone: 80% van totale grootte (centered)
   - Padding: 10% aan alle kanten
   - Achtergrond moet opvullen tot edges
   - Test op: https://maskable.app/

2. **Regular Icons**
   - Transparante achtergrond OK
   - Center het logo/icoon
   - Gebruik consistent padding

3. **Aanbevolen Design**
   ```
   Logo: ClipboardList icon (hardhat/checklist symbool)
   Kleuren: White icon op blue gradient achtergrond
   Style: Modern, flat design met subtiele shadow
   ```

## Icon Generatie Tools

### Online Generators
1. **PWA Asset Generator**: https://progressier.com/pwa-icon-generator
   - Upload 512x512 SVG of PNG
   - Genereert alle sizes automatisch

2. **Favicon Generator**: https://realfavicongenerator.net/
   - Genereert favicons + Apple touch icons

3. **Maskable Icon Editor**: https://maskable.app/editor
   - Test en pas maskable icons aan

### Command Line (ImageMagick)
```bash
# Genereer alle sizes van een master icon (icon-master.png moet 1024x1024 zijn)
convert icon-master.png -resize 16x16 icon-16x16.png
convert icon-master.png -resize 32x32 icon-32x32.png
convert icon-master.png -resize 72x72 icon-72x72.png
convert icon-master.png -resize 96x96 icon-96x96.png
convert icon-master.png -resize 128x128 icon-128x128.png
convert icon-master.png -resize 144x144 icon-144x144.png
convert icon-master.png -resize 152x152 icon-152x152.png
convert icon-master.png -resize 192x192 icon-192x192.png
convert icon-master.png -resize 384x384 icon-384x384.png
convert icon-master.png -resize 512x512 icon-512x512.png
```

## Snelle Start - Placeholder Icons

Voor development kun je tijdelijk placeholder icons gebruiken:

```bash
# Navigeer naar foremanapp/public/icons/
cd foremanapp/public/icons/

# Gebruik een online tool zoals:
# https://via.placeholder.com/512x512/0EA5E9/FFFFFF?text=B

# Of download een gratis icon van:
# - https://lucide.dev/icons/clipboard-list (export als SVG)
# - https://heroicons.com/
```

## Verificatie

Na het toevoegen van icons, test:

1. **Chrome DevTools**
   - Open: Chrome DevTools > Application > Manifest
   - Controleer of alle icons correct laden

2. **Lighthouse PWA Audit**
   - Run: Lighthouse audit > Progressive Web App
   - Target: 100% PWA score

3. **Real Device Test**
   - Android: "Add to Home Screen" → Check icon
   - iOS: "Add to Home Screen" → Check icon

## Current Status

- [ ] Icons gegenereerd
- [ ] Maskable icons getest op https://maskable.app/
- [ ] Chrome DevTools verificatie passed
- [ ] Lighthouse PWA audit passed (100%)
- [ ] Real device test (Android)
- [ ] Real device test (iOS)

## Placeholder Icons (Tijdelijk)

Tot de echte icons zijn gegenereerd, kun je deze placeholders gebruiken:
- https://via.placeholder.com/[SIZE]/0EA5E9/FFFFFF?text=BouwApp

Bijvoorbeeld voor 192x192:
https://via.placeholder.com/192/0EA5E9/FFFFFF?text=BouwApp
