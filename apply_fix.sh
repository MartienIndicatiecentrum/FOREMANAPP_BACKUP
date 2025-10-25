#!/bin/bash

file="src/components/foreman/TimesheetForm.tsx"

echo "Applying fixes to $file..."

# Line 408: Update comment
sed -i '408s|// Fetch critical data using direct API calls for better performance|// Fetch critical data using Supabase client for proper error handling|' "$file"

# Lines 410-449: Replace fetch calls with Supabase client
sed -i '410,449d' "$file"
sed -i '409a\        supabase\n          .from('\''locations'\'')\n          .select('\''id, name, project:projects(name, client:clients(name))'\'')\n          .order('\''name'\''),\n\n        supabase\n          .from('\''functions'\'')\n          .select('\''id, code, name'\'')\n          .order('\''code'\''),\n\n        supabase\n          .from('\''machines'\'')\n          .select('\''id, name, unit'\'')\n          .order('\''name'\''),\n\n        supabase\n          .from('\''projects'\'')\n          .select('\''id, name, client:clients(name)'\'')\n          .order('\''name'\''),\n\n        supabase\n          .from('\''clients'\'')\n          .select('\''id, name'\'')\n          .order('\''name'\'')' "$file"

# Update console.log statements to use .data property
sed -i 's/data: locationsRes,/data: locationsRes.data,\n        error: locationsRes.error,/' "$file"
sed -i 's/count: locationsRes?.length/count: locationsRes.data?.length/' "$file"

sed -i 's/data: functionsRes,/data: functionsRes.data,\n        error: functionsRes.error,/' "$file"
sed -i 's/count: functionsRes?.length/count: functionsRes.data?.length/' "$file"

sed -i 's/data: machinesRes,/data: machinesRes.data,\n        error: machinesRes.error,/' "$file"
sed -i 's/count: machinesRes?.length/count: machinesRes.data?.length/' "$file"

sed -i 's/data: clientsRes,/data: clientsRes.data,\n        error: clientsRes.error,/' "$file"
sed -i 's/count: clientsRes?.length/count: clientsRes.data?.length/' "$file"

# Update data checks to use .data property
sed -i 's/if (!locationsRes || locationsRes\.length === 0)/if (locationsRes.error)/' "$file"
sed -i "s/console\.warn('⚠️ No locations found - may indicate connection issue');/console.error('❌ Locations Error:', locationsRes.error);\n        toast({\n          title: 'Locaties laden mislukt',\n          description: locationsRes.error.message,\n          variant: 'destructive',\n        });/" "$file"

echo "✅ Fixes applied!"
