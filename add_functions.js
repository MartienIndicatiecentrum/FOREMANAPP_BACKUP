// Add new function codes and functions
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Functions to add (using only existing enum values for now)
const functionsToAdd = [
  { code: 'VOORMAN', label: 'Voorman', description: 'Projectleider en teamcoördinator' },
  { code: 'MACHINIST', label: 'Machinist', description: 'Machine operator' },
  { code: 'GRONDWERKER', label: 'Grondwerker', description: 'Grondwerk en funderingen' },
  { code: 'STRATENMAKER', label: 'Stratenmaker', description: 'Bestrating specialist' }
];

async function addFunctions() {
  console.log('Updating functions...\n');

  for (const func of functionsToAdd) {
    const { data, error } = await supabase
      .from('functions')
      .upsert(func, {
        onConflict: 'code',
        ignoreDuplicates: false
      })
      .select();

    if (error) {
      console.error(`Error upserting ${func.code}:`, error.message);
    } else {
      console.log(`✓ ${func.label} (${func.code})`);
    }
  }

  // Verify final count
  const { data: allFunctions, error: countError } = await supabase
    .from('functions')
    .select('*')
    .order('label');

  if (!countError) {
    console.log(`\n✓ Total functions in database: ${allFunctions.length}`);
    console.log('\nAvailable functions:');
    allFunctions.forEach(f => console.log(`  - ${f.label} (${f.code})`));
  }
}

console.log('NOTE: The functions table uses an enum type for the code column.');
console.log('Currently available enum values: VOORMAN, MACHINIST, GRONDWERKER, STRATENMAKER');
console.log('\nTo add more function types, you need to:');
console.log('1. Go to Supabase Dashboard > SQL Editor');
console.log('2. Run the SQL from: supabase/migrations/20251016141000_expand_function_codes.sql');
console.log('3. This will add more enum values and function records\n');

console.log('For now, updating the existing 4 functions...\n');
addFunctions();
