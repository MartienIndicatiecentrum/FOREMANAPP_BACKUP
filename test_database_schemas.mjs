// Test voor verschillende schema's in lokale Supabase
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

console.log('\n🔍 Database Schema Test')
console.log('=' .repeat(50))

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  db: { schema: 'voorman' }, // Standaard schema instellen
})

// Test 1: Check voorman schema tabellen
console.log('\n📋 Test 1: Voorman Schema - Staff tabel')
try {
  const { data, error } = await supabase
    .from('staff')
    .select('staff_id, naam, functie')
    .limit(5)

  if (error) {
    console.log('❌ Error:', error.message)
    console.log('   Code:', error.code)
    console.log('   Details:', error.details)
  } else {
    console.log('✅ Staff tabel query succesvol')
    console.log(`   Aantal records: ${data?.length || 0}`)
    if (data && data.length > 0) {
      console.log('   Eerste record:', JSON.stringify(data[0], null, 2))
    }
  }
} catch (error) {
  console.error('❌ Exception:', error.message)
}

// Test 2: Check kantoor schema
console.log('\n📋 Test 2: Kantoor Schema - Clients tabel')
const supabaseKantoor = createClient(supabaseUrl, supabaseServiceKey, {
  db: { schema: 'kantoor' },
})

try {
  const { data, error } = await supabaseKantoor
    .from('clients')
    .select('client_id, naam, contactpersoon')
    .limit(5)

  if (error) {
    console.log('❌ Error:', error.message)
    console.log('   Code:', error.code)
  } else {
    console.log('✅ Clients tabel query succesvol')
    console.log(`   Aantal records: ${data?.length || 0}`)
    if (data && data.length > 0) {
      console.log('   Eerste record:', JSON.stringify(data[0], null, 2))
    }
  }
} catch (error) {
  console.error('❌ Exception:', error.message)
}

// Test 3: Check public schema views
console.log('\n📋 Test 3: Public Schema Views')
const supabasePublic = createClient(supabaseUrl, supabaseServiceKey)

const publicTables = [
  'timesheet_entries',
  'timesheets',
  'work_orders',
  'weekly_statements',
  'staff'
]

for (const table of publicTables) {
  try {
    const { data, error, count } = await supabasePublic
      .from(table)
      .select('*', { count: 'exact', head: true })

    if (error) {
      console.log(`   ❌ ${table}: ${error.message}`)
    } else {
      console.log(`   ✅ ${table}: ${count} records`)
    }
  } catch (error) {
    console.log(`   ❌ ${table}: ${error.message}`)
  }
}

// Test 4: Test RLS policies
console.log('\n📋 Test 4: RLS Policy Check (met Anon Key)')
const supabaseAnon = createClient(supabaseUrl, process.env.VITE_SUPABASE_ANON_KEY)

try {
  const { data, error } = await supabaseAnon
    .from('staff')
    .select('staff_id, naam')
    .limit(1)

  if (error) {
    console.log('⚠️  Anon key heeft geen toegang (RLS policies actief)')
    console.log('   Dit is normaal en veilig!')
  } else {
    console.log('✅ Anon key heeft toegang tot staff')
    console.log(`   Aantal records: ${data?.length || 0}`)
  }
} catch (error) {
  console.log('⚠️  RLS policies blokkeren toegang (verwacht gedrag)')
}

console.log('\n' + '='.repeat(50))
console.log('✅ Schema test voltooid!')
console.log('='.repeat(50) + '\n')
