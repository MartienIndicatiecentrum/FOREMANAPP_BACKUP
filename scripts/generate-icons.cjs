/**
 * Icon Generator Script
 * Generates all required PWA icons from the master SVG
 *
 * Usage: node scripts/generate-icons.js
 */

const fs = require('fs');
const path = require('path');

// Required icon sizes for PWA
const sizes = [16, 32, 72, 96, 128, 144, 152, 192, 384, 512];

const iconDir = path.join(__dirname, '../public/icons');
const svgPath = path.join(iconDir, 'icon.svg');

console.log('🎨 BouwApp Icon Generator');
console.log('========================\n');

// Check if SVG exists
if (!fs.existsSync(svgPath)) {
  console.error('❌ Error: icon.svg not found in public/icons/');
  console.log('Please create the master icon.svg file first.');
  process.exit(1);
}

console.log('📋 Required icon sizes:');
sizes.forEach(size => console.log(`   - ${size}x${size}.png`));

console.log('\n⚠️  Manual Step Required:');
console.log('This script requires image conversion capabilities.');
console.log('\nOption 1: Use Online Converter (Recommended)');
console.log('1. Open: https://cloudconvert.com/svg-to-png');
console.log('2. Upload: public/icons/icon.svg');
console.log('3. Convert to PNG (512x512)');
console.log('4. Then use: https://progressier.com/pwa-icon-generator');
console.log('5. Upload the 512x512 PNG');
console.log('6. Download all generated sizes');
console.log('7. Place in: public/icons/');

console.log('\nOption 2: Use ImageMagick (Command Line)');
console.log('If you have ImageMagick installed:');
console.log('\ncd public/icons');
sizes.forEach(size => {
  console.log(`convert icon.svg -resize ${size}x${size} icon-${size}x${size}.png`);
});

console.log('\nOption 3: Use Sharp (npm package)');
console.log('npm install --save-dev sharp');
console.log('Then uncomment the sharp code in this file and run again.');

console.log('\n📝 Current status:');
const existingIcons = sizes.filter(size =>
  fs.existsSync(path.join(iconDir, `icon-${size}x${size}.png`))
);

if (existingIcons.length > 0) {
  console.log(`✅ Found ${existingIcons.length}/${sizes.length} icons:`);
  existingIcons.forEach(size => console.log(`   ✓ icon-${size}x${size}.png`));
} else {
  console.log('❌ No PNG icons found yet');
}

const missingIcons = sizes.filter(size =>
  !fs.existsSync(path.join(iconDir, `icon-${size}x${size}.png`))
);

if (missingIcons.length > 0) {
  console.log(`\n⚠️  Missing ${missingIcons.length} icons:`);
  missingIcons.forEach(size => console.log(`   ✗ icon-${size}x${size}.png`));
}

console.log('\n💡 Tip: For quick testing, use placeholder PNGs:');
console.log('Create simple colored squares with any image editor.');

// Sharp is installed - generate icons
const sharp = require('sharp');

async function generateIcons() {
  console.log('\n🚀 Generating icons with Sharp...\n');

  for (const size of sizes) {
    const outputPath = path.join(iconDir, `icon-${size}x${size}.png`);

    try {
      await sharp(svgPath)
        .resize(size, size)
        .png()
        .toFile(outputPath);

      console.log(`✅ Generated: icon-${size}x${size}.png`);
    } catch (error) {
      console.error(`❌ Error generating ${size}x${size}:`, error.message);
    }
  }

  console.log('\n✨ Icon generation complete!');
  console.log(`\n📦 Generated ${sizes.length} icons in public/icons/`);
}

generateIcons();
