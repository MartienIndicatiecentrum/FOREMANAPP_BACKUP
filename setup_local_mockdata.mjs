/**
 * COMPLETE LOKALE MOCK DATA SETUP
 * Voor lokale Supabase database testing
 *
 * Aangepast aan correcte database schema uit 20251020200000_clean_voormanapp_migration.sql
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

console.log('\n🚀 LOKALE MOCK DATA SETUP')
console.log('=' .repeat(60))
console.log(`📡 Database: ${supabaseUrl}`)
console.log('='.repeat(60) + '\n')

async function setupCompleteMockData() {
  try {
    // ============================================
    // 1. CLIENTS
    // ============================================
    console.log('📋 1. Adding Clients...')

    const clients = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Gemeente Amsterdam',
        address: 'Amstel 1, 1011 PN Amsterdam',
        kvk: '34366966',
        billing_email: 'facturen@amsterdam.nl',
        contact_phone: '020-5551000',
        is_active: true
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        name: 'BAM Utiliteitsbouw',
        address: 'Runnenburg 9, 3981 AZ Bunnik',
        kvk: '56420358',
        billing_email: 'projecten@bam.nl',
        contact_phone: '030-6593939',
        is_active: true
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        name: 'Schiphol Group',
        address: 'Evert v/d Beekstraat 202, 1118 CP Schiphol',
        kvk: '14083817',
        billing_email: 'aanbestedingen@schiphol.nl',
        contact_phone: '020-6015555',
        is_active: true
      }
    ]

    const { error: clientsError } = await supabase
      .from('clients')
      .upsert(clients, { onConflict: 'id' })

    if (clientsError) {
      console.error('   ❌ Error:', clientsError.message)
    } else {
      console.log(`   ✅ ${clients.length} clients added\n`)
    }

    // ============================================
    // 2. PROJECTS
    // ============================================
    console.log('📋 2. Adding Projects...')

    const projects = [
      {
        id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        client_id: '11111111-1111-1111-1111-111111111111',
        name: 'Amsterdam Centrum Renovatie',
        description: 'Renovatie stadskantoor centrum',
        is_active: true
      },
      {
        id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        client_id: '22222222-2222-2222-2222-222222222222',
        name: 'Nieuwbouw IJburg',
        description: '120 sociale huurwoningen IJburg',
        is_active: true
      },
      {
        id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        client_id: '33333333-3333-3333-3333-333333333333',
        name: 'Schiphol Terminal Uitbreiding',
        description: 'Terminal C uitbreiding',
        is_active: true
      }
    ]

    const { error: projectsError } = await supabase
      .from('projects')
      .upsert(projects, { onConflict: 'id' })

    if (projectsError) {
      console.error('   ❌ Error:', projectsError.message)
    } else {
      console.log(`   ✅ ${projects.length} projects added\n`)
    }

    // ============================================
    // 3. LOCATIONS
    // ============================================
    console.log('📋 3. Adding Locations...')

    const locations = [
      {
        id: 'a0000000-0000-0000-0000-000000000001',
        project_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        name: 'Hoofdgebouw Amstel',
        address: 'Amstel 1, 1011 PN Amsterdam',
        is_active: true
      },
      {
        id: 'b0000000-0000-0000-0000-000000000002',
        project_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        name: 'IJburg Blok A',
        address: 'IJburglaan 1, 1087 AA Amsterdam',
        is_active: true
      },
      {
        id: 'c0000000-0000-0000-0000-000000000003',
        project_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        name: 'Terminal C - Hal 3',
        address: 'Evert v/d Beekstraat 202, Schiphol',
        is_active: true
      }
    ]

    const { error: locationsError } = await supabase
      .from('locations')
      .upsert(locations, { onConflict: 'id' })

    if (locationsError) {
      console.error('   ❌ Error:', locationsError.message)
    } else {
      console.log(`   ✅ ${locations.length} locations added\n`)
    }

    // ============================================
    // 4. FUNCTIONS
    // ============================================
    console.log('📋 4. Adding Functions...')

    const functions = [
      { code: 'TIMMERMAN', name: 'Timmerman', label: 'Timmerman', description: 'Vakman houtbewerking', is_active: true },
      { code: 'METSELAAR', name: 'Metselaar', label: 'Metselaar', description: 'Vakman metselwerk', is_active: true },
      { code: 'LOODGIETER', name: 'Loodgieter', label: 'Loodgieter', description: 'Vakman loodgieterswerk', is_active: true },
      { code: 'ELEKTRICIEN', name: 'Elektricien', label: 'Elektricien', description: 'Vakman elektrotechniek', is_active: true },
      { code: 'SCHILDER', name: 'Schilder', label: 'Schilder', description: 'Vakman schilderwerk', is_active: true },
      { code: 'TEGELZETTER', name: 'Tegelzetter', label: 'Tegelzetter', description: 'Vakman tegelwerk', is_active: true },
      { code: 'ZZP', name: 'ZZP\'er', label: 'ZZP\'er', description: 'Zelfstandige zonder personeel', is_active: true },
      { code: 'VOORMAN', name: 'Voorman', label: 'Voorman', description: 'Projectleider op locatie', is_active: true }
    ]

    const { data: insertedFunctions, error: functionsError } = await supabase
      .from('functions')
      .upsert(functions, { onConflict: 'code' })
      .select()

    if (functionsError) {
      console.error('   ❌ Error:', functionsError.message)
    } else {
      console.log(`   ✅ ${functions.length} functions added\n`)
    }

    // ============================================
    // 5. STAFF
    // ============================================
    console.log('📋 5. Adding Staff...')

    const staff = [
      {
        name: 'Jan de Vries',
        full_name: 'Jan de Vries',
        email: 'jan.devries@example.nl',
        hourly_rate: 55.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Kees Bakker',
        full_name: 'Kees Bakker',
        email: 'kees.bakker@example.nl',
        hourly_rate: 60.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Piet Smit',
        full_name: 'Piet Smit',
        email: 'piet.smit@example.nl',
        hourly_rate: 65.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Henk de Jong',
        full_name: 'Henk de Jong',
        email: 'henk.dejong@example.nl',
        hourly_rate: 70.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Dirk Peters',
        full_name: 'Dirk Peters',
        email: 'dirk.peters@example.nl',
        hourly_rate: 50.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Anna Jansen',
        full_name: 'Anna Jansen',
        email: 'anna.jansen@example.nl',
        hourly_rate: 55.00,
        zzp: false,
        is_active: true,
        active: true
      },
      {
        name: 'Mark de Wit (ZZP)',
        full_name: 'Mark de Wit (ZZP)',
        email: 'mark@zzp-dewit.nl',
        hourly_rate: 45.00,
        zzp: true,
        is_active: true,
        active: true
      },
      {
        name: 'Erik Jansen',
        full_name: 'Erik Jansen',
        email: 'voorman@example.nl',
        hourly_rate: 75.00,
        zzp: false,
        is_active: true,
        active: true
      }
    ]

    const { data: insertedStaff, error: staffError } = await supabase
      .from('staff')
      .upsert(staff, { onConflict: 'email' })
      .select()

    if (staffError) {
      console.error('   ❌ Error:', staffError.message)
    } else {
      console.log(`   ✅ ${staff.length} staff members added\n`)
    }

    // ============================================
    // 6. MACHINES
    // ============================================
    console.log('📋 6. Adding Machines...')

    const machines = [
      {
        name: 'Torenkraan Liebherr',
        description: 'Grote torenkraan voor hoog bouwwerk',
        unit: 'HOUR',
        is_active: true
      },
      {
        name: 'Mobiele Kraan 20T',
        description: 'Mobiele kraan 20 ton hefvermogen',
        unit: 'HOUR',
        is_active: true
      },
      {
        name: 'Hoogwerker 15m',
        description: 'Hoogwerker maximaal 15 meter werkhoogte',
        unit: 'DAY',
        is_active: true
      },
      {
        name: 'Minigraver Kubota',
        description: 'Compacte minigraver voor grondwerk',
        unit: 'HOUR',
        is_active: true
      }
    ]

    const { data: insertedMachines, error: machinesError } = await supabase
      .from('machines')
      .insert(machines)
      .select()

    if (machinesError) {
      console.error('   ❌ Error:', machinesError.message)
    } else {
      console.log(`   ✅ ${machines.length} machines added\n`)
    }

    // ============================================
    // 7. RATE CARDS
    // ============================================
    console.log('📋 7. Adding Rate Cards...')

    if (!insertedFunctions || !insertedMachines) {
      console.error('   ❌ Cannot create rate cards without functions and machines')
      return
    }

    const rateCardsData = [
      // Function rates
      ...insertedFunctions.map((fn, idx) => ({
        function_id: fn.id,
        scope: 'GLOBAL',
        rate: [55, 60, 65, 70, 50, 55, 45, 75][idx] || 50,
        valid_from: '2024-01-01',
        valid_until: '2024-12-31',
        is_active: true
      })),
      // Machine rates
      ...insertedMachines.map((machine, idx) => ({
        machine_id: machine.id,
        scope: 'GLOBAL',
        rate: [150, 120, 250, 85][idx] || 100,
        valid_from: '2024-01-01',
        valid_until: '2024-12-31',
        is_active: true
      }))
    ]

    const { error: rateCardsError } = await supabase
      .from('rate_cards')
      .insert(rateCardsData)

    if (rateCardsError) {
      console.error('   ❌ Error:', rateCardsError.message)
    } else {
      console.log(`   ✅ ${rateCardsData.length} rate cards added\n`)
    }

    // ============================================
    // 8. TEST USERS & ROLES
    // ============================================
    console.log('📋 8. Creating Test Users...')

    // Find the voorman staff member
    const voormanStaff = insertedStaff?.find(s => s.email === 'voorman@example.nl')

    const testUsers = [
      {
        email: 'admin@test.nl',
        password: 'Test123!',
        role: 'ADMIN',
        full_name: 'Admin Gebruiker'
      },
      {
        email: 'office@test.nl',
        password: 'Test123!',
        role: 'OFFICE',
        full_name: 'Kantoor Gebruiker'
      },
      {
        email: 'voorman@test.nl',
        password: 'Test123!',
        role: 'FOREMAN',
        full_name: 'Erik Jansen',
        staff_id: voormanStaff?.id
      },
      {
        email: 'client@test.nl',
        password: 'Test123!',
        role: 'CLIENT',
        full_name: 'Client Gebruiker',
        client_id: '11111111-1111-1111-1111-111111111111'
      }
    ]

    for (const user of testUsers) {
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          full_name: user.full_name
        }
      })

      if (authError) {
        console.log(`   ⚠️  User ${user.email} might already exist`)
      } else {
        console.log(`   ✅ Created user: ${user.email} (${user.role})`)

        // Add profile
        await supabase.from('profiles').upsert({
          id: authData.user.id,
          email: user.email,
          full_name: user.full_name
        })

        // Add role
        await supabase.from('user_roles').upsert({
          user_id: authData.user.id,
          role: user.role
        }, { onConflict: 'user_id,role' })

        // Link to staff
        if (user.staff_id) {
          await supabase
            .from('staff')
            .update({ user_id: authData.user.id })
            .eq('id', user.staff_id)
        }

        // Create client portal user
        if (user.client_id) {
          await supabase.from('client_portal_users').upsert({
            id: authData.user.id,
            email: user.email,
            full_name: user.full_name,
            is_active: true
          })

          await supabase.from('user_client_access').upsert({
            user_id: authData.user.id,
            client_id: user.client_id,
            can_approve: true,
            can_reject: true,
            can_view_history: true
          })
        }
      }
    }

    console.log('')

    // ============================================
    // SUMMARY
    // ============================================
    console.log('📊 Verification...\n')

    const verifications = [
      { table: 'clients', expected: clients.length },
      { table: 'projects', expected: projects.length },
      { table: 'locations', expected: locations.length },
      { table: 'functions', expected: functions.length },
      { table: 'staff', expected: staff.length },
      { table: 'machines', expected: machines.length },
      { table: 'rate_cards', expected: rateCardsData?.length || 0 }
    ]

    for (const { table, expected } of verifications) {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })

      if (error) {
        console.log(`   ❌ ${table}: Error - ${error.message}`)
      } else {
        console.log(`   ✅ ${table}: ${count} records (expected ${expected})`)
      }
    }

    console.log('\n' + '='.repeat(60))
    console.log('✅ MOCK DATA SETUP VOLTOOID!')
    console.log('='.repeat(60))
    console.log('\n📝 Test accounts:')
    console.log('   • admin@test.nl / Test123!')
    console.log('   • office@test.nl / Test123!')
    console.log('   • voorman@test.nl / Test123!')
    console.log('   • client@test.nl / Test123!\n')

  } catch (error) {
    console.error('\n❌ Error:', error.message)
    if (error.stack) {
      console.error('Stack:', error.stack)
    }
    process.exit(1)
  }
}

setupCompleteMockData()
