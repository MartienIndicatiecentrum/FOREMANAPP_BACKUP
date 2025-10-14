// ========================================
// DEBUG SCRIPT: Weekly Statement Creation
// Open browser console (F12) en plak dit script
// Dit toont stap voor stap wat er gebeurt bij het aanmaken
// ========================================

// Voeg dit toe aan WeeklyStatementGenerator.tsx in de handleGenerate functie
// Direct na regel 224 (na supabase.insert())

console.group('📊 Weekly Statement Debug Info');
console.log('1️⃣ Selected Values:');
console.log('   Project ID:', projectId);
console.log('   Year:', yearNum);
console.log('   Week:', weekNum);
console.log('   Week Start:', weekStart);
console.log('   Week End:', weekEnd);

console.log('\n2️⃣ Calculated Totals:');
console.log('   Total Hours:', totalHours);
console.log('   Total Staff Costs:', totalStaffCosts);
console.log('   Total Machine Costs:', totalMachineCosts);
console.log('   Total Costs:', totalCosts);

console.log('\n3️⃣ Timesheets Found:');
console.log('   Number of locked timesheets:', timesheets?.length || 0);
console.log('   Timesheets:', timesheets);

console.log('\n4️⃣ Insert Data:');
console.log('   Data being inserted:', {
  project_id: projectId,
  week_number: weekNum,
  year: yearNum,
  week_start: weekStart,
  week_end: weekEnd,
  status: 'DRAFT',
  total_hours: totalHours,
  total_staff_costs: totalStaffCosts,
  total_machine_costs: totalMachineCosts,
  total_costs: totalCosts,
  btw_percentage: 21.0,
});

if (statement) {
  console.log('\n5️⃣ Created Statement:');
  console.log('   Statement ID:', statement.id);
  console.log('   Project ID in DB:', statement.project_id);
  console.log('   Full Statement:', statement);
} else {
  console.error('\n❌ Statement was not created!');
  console.error('   Error:', statementError);
}

console.groupEnd();

// ========================================
// VERIFICATIE IN SUPABASE
// ========================================
// Na het aanmaken, voer dit uit in Supabase SQL Editor:
/*
SELECT
    ws.id,
    ws.project_id,
    p.name as project_name,
    ws.week_number,
    ws.year,
    ws.status
FROM kantoor.weekly_statements ws
LEFT JOIN public.projects p ON ws.project_id = p.id
ORDER BY ws.created_at DESC
LIMIT 1;
*/

// Als project_name NULL is → project_id is incorrect
// Als project_id NULL is → INSERT faalt of frontend stuurt NULL
// Als geen resultaten → INSERT faalt compleet
