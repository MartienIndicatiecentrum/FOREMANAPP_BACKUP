// Script to replace all staff.full_name references with staff.name
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const files = [
  'src/components/foreman/TimesheetForm.tsx',
  'src/components/foreman/TimesheetDetail.tsx',
  'src/components/foreman/TimesheetList.tsx',
  'src/components/office/StaffManagement.tsx',
  'src/components/office/ZzpInvoiceGenerator.tsx',
];

files.forEach(file => {
  const filePath = path.join(__dirname, file);

  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  File not found: ${file}`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // Replace all variations of full_name with name
  content = content.replace(/full_name/g, 'name');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✅ Fixed: ${file}`);
  } else {
    console.log(`ℹ️  No changes needed: ${file}`);
  }
});

console.log('\n✅ All files updated!');
