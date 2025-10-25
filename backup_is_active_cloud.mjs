import { createClient } from '@supabase/supabase-js';
import { writeFileSync } from 'fs';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, serviceRoleKey);

console.log('💾 Creating backup of is_active values from CLOUD database...\n');

const backup = {
  timestamp: new Date().toISOString(),
  database: 'cloud (hongpvcebredljrxtjsi)',
  tables: {}
};

// Backup locations
console.log('Backing up locations...');
const { data: locations } = await supabase
  .from('locations')
  .select('id, name, is_active');

backup.tables.locations = {
  count: locations?.length || 0,
  records: locations || []
};
console.log(`✅ Backed up ${backup.tables.locations.count} location records`);

// Backup staff
console.log('Backing up staff...');
const { data: staff } = await supabase
  .from('staff')
  .select('id, name, is_active');

backup.tables.staff = {
  count: staff?.length || 0,
  records: staff || []
};
console.log(`✅ Backed up ${backup.tables.staff.count} staff records`);

// Backup functions
console.log('Backing up functions...');
const { data: functions } = await supabase
  .from('functions')
  .select('id, code, name, is_active');

backup.tables.functions = {
  count: functions?.length || 0,
  records: functions || []
};
console.log(`✅ Backed up ${backup.tables.functions.count} function records`);

// Backup machines
console.log('Backing up machines...');
const { data: machines } = await supabase
  .from('machines')
  .select('id, name, is_active');

backup.tables.machines = {
  count: machines?.length || 0,
  records: machines || []
};
console.log(`✅ Backed up ${backup.tables.machines.count} machine records`);

// Save to file
const filename = `backup_is_active_cloud_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(filename, JSON.stringify(backup, null, 2));

console.log('\n💾 Backup saved to:', filename);
console.log('\n=== BACKUP SUMMARY ===');
console.log('Locations:', backup.tables.locations.count);
console.log('Staff:', backup.tables.staff.count);
console.log('Functions:', backup.tables.functions.count);
console.log('Machines:', backup.tables.machines.count);
console.log('\nTotal records backed up:',
  backup.tables.locations.count +
  backup.tables.staff.count +
  backup.tables.functions.count +
  backup.tables.machines.count
);

// Show is_active status
console.log('\n=== IS_ACTIVE STATUS ===');
const locationsActive = locations?.filter(l => l.is_active === true).length || 0;
const staffActive = staff?.filter(s => s.is_active === true).length || 0;
const functionsActive = functions?.filter(f => f.is_active === true).length || 0;
const machinesActive = machines?.filter(m => m.is_active === true).length || 0;

console.log('Locations with is_active=true:', locationsActive, '/', backup.tables.locations.count);
console.log('Staff with is_active=true:', staffActive, '/', backup.tables.staff.count);
console.log('Functions with is_active=true:', functionsActive, '/', backup.tables.functions.count);
console.log('Machines with is_active=true:', machinesActive, '/', backup.tables.machines.count);

console.log('\n✅ Backup complete!');
