import { createClient } from '@supabase/supabase-js';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

const SUPABASE_URL = 'https://hongpvcebredljrxtjsi.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Tables to backup (in order to handle foreign keys)
const TABLES = [
  'profiles',
  'user_roles',
  'clients',
  'client_access',
  'projects',
  'timesheets',
  'timesheet_entries',
  'overtime_hours',
  'machine_usage',
  'weekly_statements',
  'work_orders',
  'invoices',
  'invoice_items',
];

async function createBackup() {
  const timestamp = new Date().toISOString().split('T')[0] + '_' +
                    new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
  const backupDir = `supabase/backups/full_backup_${timestamp}`;

  console.log('📦 Creating comprehensive database backup...\n');
  console.log(`📁 Backup directory: ${backupDir}\n`);

  // Create backup directory
  try {
    mkdirSync(backupDir, { recursive: true });
  } catch (err) {
    console.error('❌ Error creating backup directory:', err.message);
    return;
  }

  const backup = {
    metadata: {
      timestamp: new Date().toISOString(),
      supabase_url: SUPABASE_URL,
      tables: TABLES,
    },
    auth_users: [],
    tables: {},
  };

  // 1. Backup Auth Users
  console.log('👥 Backing up auth.users...');
  try {
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers();
    if (authError) throw authError;

    backup.auth_users = authData.users.map(u => ({
      id: u.id,
      email: u.email,
      created_at: u.created_at,
      email_confirmed_at: u.email_confirmed_at,
      last_sign_in_at: u.last_sign_in_at,
    }));

    console.log(`   ✅ Backed up ${backup.auth_users.length} auth users`);
  } catch (err) {
    console.error('   ❌ Error backing up auth users:', err.message);
  }

  // 2. Backup each table
  for (const table of TABLES) {
    console.log(`📋 Backing up table: ${table}...`);
    try {
      const { data, error, count } = await supabase
        .from(table)
        .select('*', { count: 'exact' });

      if (error) {
        console.error(`   ❌ Error: ${error.message}`);
        backup.tables[table] = { error: error.message, data: [] };
      } else {
        backup.tables[table] = {
          row_count: count || data?.length || 0,
          data: data || [],
        };
        console.log(`   ✅ Backed up ${data?.length || 0} rows`);
      }
    } catch (err) {
      console.error(`   ❌ Unexpected error: ${err.message}`);
      backup.tables[table] = { error: err.message, data: [] };
    }
  }

  // 3. Save JSON backup
  console.log('\n💾 Saving backup files...');

  try {
    // Save complete JSON backup
    const jsonPath = join(backupDir, 'complete_backup.json');
    writeFileSync(jsonPath, JSON.stringify(backup, null, 2));
    console.log(`   ✅ Saved: complete_backup.json`);

    // Save separate files for each table (easier to restore)
    for (const table of TABLES) {
      if (backup.tables[table]?.data?.length > 0) {
        const tablePath = join(backupDir, `${table}.json`);
        writeFileSync(tablePath, JSON.stringify(backup.tables[table].data, null, 2));
        console.log(`   ✅ Saved: ${table}.json (${backup.tables[table].data.length} rows)`);
      }
    }

    // Save auth users separately
    if (backup.auth_users.length > 0) {
      const authPath = join(backupDir, 'auth_users.json');
      writeFileSync(authPath, JSON.stringify(backup.auth_users, null, 2));
      console.log(`   ✅ Saved: auth_users.json (${backup.auth_users.length} users)`);
    }

    // Save metadata
    const metadataPath = join(backupDir, 'backup_metadata.json');
    writeFileSync(metadataPath, JSON.stringify(backup.metadata, null, 2));
    console.log(`   ✅ Saved: backup_metadata.json`);

  } catch (err) {
    console.error('   ❌ Error saving backup files:', err.message);
  }

  // 4. Generate SQL restore script
  console.log('\n📝 Generating SQL restore script...');
  try {
    let sqlScript = `-- Database Restore Script
-- Generated: ${backup.metadata.timestamp}
-- Supabase URL: ${SUPABASE_URL}

-- Disable triggers during restore
SET session_replication_role = replica;

`;

    // Generate INSERT statements for each table
    for (const table of TABLES) {
      if (!backup.tables[table]?.data?.length) continue;

      sqlScript += `\n-- Table: ${table}\n`;
      sqlScript += `-- Rows: ${backup.tables[table].data.length}\n\n`;

      for (const row of backup.tables[table].data) {
        const columns = Object.keys(row).join(', ');
        const values = Object.values(row)
          .map(v => {
            if (v === null) return 'NULL';
            if (typeof v === 'string') return `'${v.replace(/'/g, "''")}'`;
            if (typeof v === 'boolean') return v ? 'true' : 'false';
            if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'`;
            return v;
          })
          .join(', ');

        sqlScript += `INSERT INTO ${table} (${columns}) VALUES (${values});\n`;
      }
    }

    sqlScript += `\n-- Re-enable triggers\nSET session_replication_role = DEFAULT;\n`;

    const sqlPath = join(backupDir, 'restore_data.sql');
    writeFileSync(sqlPath, sqlScript);
    console.log(`   ✅ Saved: restore_data.sql`);

  } catch (err) {
    console.error('   ❌ Error generating SQL script:', err.message);
  }

  // 5. Summary
  console.log('\n' + '='.repeat(80));
  console.log('📊 BACKUP SUMMARY:\n');
  console.log(`   📁 Location: ${backupDir}`);
  console.log(`   👥 Auth users: ${backup.auth_users.length}`);

  let totalRows = 0;
  TABLES.forEach(table => {
    const count = backup.tables[table]?.data?.length || 0;
    if (count > 0) {
      console.log(`   📋 ${table}: ${count} rows`);
      totalRows += count;
    }
  });

  console.log(`\n   ✅ Total rows backed up: ${totalRows}`);
  console.log('='.repeat(80));
  console.log('\n✨ Backup complete!\n');
}

createBackup();
