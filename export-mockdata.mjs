import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Tables to export (in order to respect foreign key constraints)
const TABLES = [
  'timesheets',
  'timesheet_entries',
  'machine_usage',
  'weekly_statements',
  'work_orders',
  'rate_cards'
];

function formatValue(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'string') return `'${value.replace(/'/g, "''")}'`;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (value instanceof Date) return `'${value.toISOString()}'`;
  return value;
}

function generateInsertStatement(tableName, rows) {
  if (!rows || rows.length === 0) return '';

  const columns = Object.keys(rows[0]);
  let sql = `-- ========================================\n`;
  sql += `-- ${tableName.toUpperCase()}\n`;
  sql += `-- ========================================\n\n`;
  sql += `INSERT INTO public.${tableName} (${columns.join(', ')}) VALUES\n`;

  const values = rows.map((row, index) => {
    const vals = columns.map(col => formatValue(row[col])).join(', ');
    const isLast = index === rows.length - 1;
    return `  (${vals})${isLast ? ';' : ','}`;
  }).join('\n');

  sql += values + '\n\n';
  return sql;
}

async function exportMockData() {
  try {
    console.log('🔐 Logging in as admin...');
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@voormanapp.demo',
      password: 'Demo123456!'
    });

    if (authError) throw authError;
    console.log('✅ Login successful\n');

    let allSql = '';
    let totalRecords = 0;

    for (const table of TABLES) {
      console.log(`📊 Exporting ${table}...`);
      const { data, error } = await supabase
        .from(table)
        .select('*');

      if (error) {
        console.log(`❌ Error exporting ${table}:`, error.message);
        continue;
      }

      if (data && data.length > 0) {
        console.log(`✅ ${table}: ${data.length} records`);
        allSql += generateInsertStatement(table, data);
        totalRecords += data.length;
      } else {
        console.log(`⚠️  ${table}: No data`);
      }
    }

    if (allSql) {
      const outputFile = 'mockdata_export.sql';
      fs.writeFileSync(outputFile, allSql);
      console.log(`\n🎉 Export complete!`);
      console.log(`📄 File: ${outputFile}`);
      console.log(`📊 Total records: ${totalRecords}`);
      console.log(`\n💡 You can now copy this content to supabase/seed.sql`);
    } else {
      console.log('\n⚠️  No mockdata found to export');
    }

  } catch (error) {
    console.error('\n❌ Export failed:', error.message);
    process.exit(1);
  }
}

exportMockData();
