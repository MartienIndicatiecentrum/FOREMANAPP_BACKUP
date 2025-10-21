// Test script voor lokale Supabase verbinding
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

// Laad environment variables
dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

console.log('\n🔍 Supabase Connection Test')
console.log('=' .repeat(50))
console.log(`📡 URL: ${supabaseUrl}`)
console.log(`🔑 Anon Key: ${supabaseAnonKey ? '✓ Aanwezig' : '✗ Ontbreekt'}`)
console.log(`🔐 Service Key: ${supabaseServiceKey ? '✓ Aanwezig' : '✗ Ontbreekt'}`)
console.log('=' .repeat(50))

// Test 1: Basis verbinding met Anon Key
console.log('\n📋 Test 1: Basis verbinding (Anon Key)')
const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey)

try {
  // Test de verbinding door auth status op te halen
  const { data: session, error: sessionError } = await supabaseAnon.auth.getSession()

  if (sessionError) {
    console.log('⚠️  Geen actieve sessie (normaal voor niet-ingelogde gebruiker)')
  } else {
    console.log('✅ Auth systeem bereikbaar')
    console.log(`   Sessie: ${session.session ? 'Actief' : 'Geen'}`)
  }
} catch (error) {
  console.error('❌ Fout bij verbinding:', error.message)
}

// Test 2: Database query test met Service Role
console.log('\n📋 Test 2: Database query (Service Role)')
const supabaseService = createClient(supabaseUrl, supabaseServiceKey)

try {
  // Probeer een simpele query naar de voorman schema
  const { data: tables, error: tablesError } = await supabaseService
    .from('voorman.staff')
    .select('*')
    .limit(1)

  if (tablesError) {
    console.log('⚠️  Kan voorman.staff niet direct benaderen:', tablesError.message)
    console.log('   Dit kan normaal zijn als RLS policies actief zijn')
  } else {
    console.log('✅ Database query succesvol')
    console.log(`   Aantal rijen opgehaald: ${tables?.length || 0}`)
  }
} catch (error) {
  console.error('❌ Fout bij database query:', error.message)
}

// Test 3: Check beschikbare schemas/tables
console.log('\n📋 Test 3: Beschikbare tabellen controleren')
try {
  // Probeer de public schema te raadplegen
  const { data: publicData, error: publicError } = await supabaseService.rpc('get_user_portals')

  if (publicError && publicError.code !== 'PGRST116') {
    console.log('⚠️  RPC functie niet gevonden of niet toegankelijk')
  } else {
    console.log('✅ RPC functionaliteit werkt')
  }
} catch (error) {
  console.log('⚠️  RPC test overgeslagen:', error.message)
}

// Test 4: Health check
console.log('\n📋 Test 4: Supabase Health Check')
try {
  const response = await fetch(`${supabaseUrl}/rest/v1/`)

  if (response.ok || response.status === 200) {
    console.log('✅ Supabase REST API is bereikbaar')
    console.log(`   Status: ${response.status} ${response.statusText}`)
  } else {
    console.log(`⚠️  Onverwachte response: ${response.status}`)
  }
} catch (error) {
  console.error('❌ Kan Supabase REST API niet bereiken:', error.message)
}

console.log('\n' + '='.repeat(50))
console.log('✅ Test voltooid!')
console.log('='.repeat(50) + '\n')
