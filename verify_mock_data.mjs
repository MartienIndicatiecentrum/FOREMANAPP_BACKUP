// Verificatie script voor lokale mock data
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY

const supabase = createClient(supabaseUrl, supabaseServiceKey)

console.log('\n📊 LOKALE DATABASE OVERZICHT')
console.log('=' .repeat(60) + '\n')

async function showDatabaseOverview() {
  // Clients
  const { data: clients } = await supabase.from('clients').select('name, kvk')
  console.log('👥 Clients:', clients?.length || 0)
  clients?.forEach(c => console.log(`   - ${c.name} (KVK: ${c.kvk})`))

  // Projects
  const { data: projects } = await supabase.from('projects').select('name, description')
  console.log('\n🏗️  Projects:', projects?.length || 0)
  projects?.forEach(p => console.log(`   - ${p.name}`))

  // Locations
  const { data: locations } = await supabase.from('locations').select('name, address')
  console.log('\n📍 Locations:', locations?.length || 0)
  locations?.forEach(l => console.log(`   - ${l.name} (${l.address})`))

  // Staff
  const { data: staff } = await supabase.from('staff').select('name, email, zzp')
  console.log('\n👷 Staff:', staff?.length || 0)
  staff?.forEach(s => console.log(`   - ${s.name} (${s.zzp ? 'ZZP' : 'Vast'}) - ${s.email}` ))

  // Functions
  const { data: functions } = await supabase.from('functions').select('code, name')
  console.log('\n⚙️  Functions:', functions?.length || 0)
  functions?.forEach(f => console.log(`   - ${f.code}: ${f.name}`))

  // Machines
  const { data: machines } = await supabase.from('machines').select('name, unit')
  console.log('\n🚜 Machines:', machines?.length || 0)
  machines?.forEach(m => console.log(`   - ${m.name} (${m.unit})`))

  // Rate cards
  const { data: rateCards } = await supabase
    .from('rate_cards')
    .select('rate, functions(code), machines(name)')
  console.log('\n💰 Rate Cards:', rateCards?.length || 0)
  rateCards?.forEach(r => {
    if (r.functions) {
      console.log(`   - ${r.functions.code}: €${r.rate}/uur`)
    } else if (r.machines) {
      console.log(`   - ${r.machines.name}: €${r.rate}`)
    }
  })

  // Users
  const { data: { users } } = await supabase.auth.admin.listUsers()
  console.log('\n👤 Test Users:', users?.length || 0)
  users?.forEach(u => console.log(`   - ${u.email}`))

  console.log('\n' + '='.repeat(60))
  console.log('✅ Database is gereed voor testing!')
  console.log('='.repeat(60) + '\n')
}

showDatabaseOverview()
