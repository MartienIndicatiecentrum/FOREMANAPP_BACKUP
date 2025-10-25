import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkColumns() {
  console.log('\n📊 Checking weekly_statements table structure...\n');

  // Get one record to see all columns
  const { data, error } = await supabase
    .from('weekly_statements')
    .select('*')
    .limit(1)
    .single();

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log('Available columns:');
  console.log(Object.keys(data));
  console.log('\nSample data:');
  console.log(data);
}

checkColumns().catch(console.error);
