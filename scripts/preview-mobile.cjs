/**
 * Mobile Preview Helper
 * Generates QR code for easy mobile testing
 *
 * Usage: node scripts/preview-mobile.cjs
 */

const os = require('os');

function getLocalIP() {
  const interfaces = os.networkInterfaces();

  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }

  return 'localhost';
}

const ip = getLocalIP();
const port = 4173; // Vite preview default port
const url = `http://${ip}:${port}`;

console.log('\n📱 BouwApp Mobile Testing\n');
console.log('========================\n');
console.log('✅ Stap 1: Zorg dat je telefoon en laptop op HETZELFDE WiFi zitten\n');
console.log('✅ Stap 2: Start de preview server in een ander terminal venster:');
console.log('   cd foremanapp');
console.log('   npm run preview -- --host\n');
console.log('✅ Stap 3: Open op je telefoon:\n');
console.log(`   📍 URL: ${url}\n`);
console.log('🎯 Scan deze QR code met je telefoon camera:\n');
console.log('   Ga naar: https://qr.io/');
console.log(`   Type: ${url}`);
console.log('   Scan de gegenereerde QR code\n');
console.log('💡 Of type het IP adres direct in de browser van je telefoon:\n');
console.log(`   ${url}\n`);
console.log('🔍 Test Checklist:\n');
console.log('   [ ] App laadt correct');
console.log('   [ ] Menu (⋮) → "Toevoegen aan startscherm" zichtbaar (Android)');
console.log('   [ ] Share → "Zet op beginscherm" zichtbaar (iOS)');
console.log('   [ ] Install de app');
console.log('   [ ] Open geïnstalleerde app → standalone mode (geen browser UI)');
console.log('   [ ] Test offline: Zet WiFi uit, heropen app');
console.log('   [ ] Check icons zijn zichtbaar op home screen\n');
console.log('📊 Chrome DevTools Remote Debugging (Advanced):\n');
console.log('   Android: chrome://inspect');
console.log('   iOS: Safari → Develop → [Your Phone]\n');
console.log('========================\n');
console.log(`📡 Jouw netwerk IP: ${ip}`);
console.log(`🚀 Preview URL: ${url}\n`);
