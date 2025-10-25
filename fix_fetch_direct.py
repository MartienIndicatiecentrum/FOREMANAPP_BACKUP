#!/usr/bin/env python3
import re

# Read the file
with open('src/components/foreman/TimesheetForm.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the new code block (lines 408-450)
new_code = '''      // Fetch critical data using Supabase client for proper error handling
      const [locationsRes, functionsRes, machinesRes, projectsRes, clientsRes] = await Promise.all([
        supabase
          .from('locations')
          .select('id, name, project:projects(name, client:clients(name))')
          .order('name'),

        supabase
          .from('functions')
          .select('id, code, name')
          .order('code'),

        supabase
          .from('machines')
          .select('id, name, unit')
          .order('name'),

        supabase
          .from('projects')
          .select('id, name, client:clients(name)')
          .order('name'),

        supabase
          .from('clients')
          .select('id, name')
          .order('name')
      ]);

      console.log('📍 Locations Query Result:', {
        data: locationsRes.data,
        error: locationsRes.error,
        count: locationsRes.data?.length
      });
      console.log('🔧 Functions Query Result:', {
        data: functionsRes.data,
        error: functionsRes.error,
        count: functionsRes.data?.length
      });
      console.log('🚜 Machines Query Result:', {
        data: machinesRes.data,
        error: machinesRes.error,
        count: machinesRes.data?.length
      });
      console.log('🏢 Clients Query Result:', {
        data: clientsRes.data,
        error: clientsRes.error,
        count: clientsRes.data?.length
      });

      // Check for errors and show toast notifications
      if (locationsRes.error) {
        console.error('❌ Locations Error:', locationsRes.error);
        toast({
          title: 'Locaties laden mislukt',
          description: locationsRes.error.message,
          variant: 'destructive',
        });
      }

      if (functionsRes.error) {
        console.error('❌ Functions Error:', functionsRes.error);
        toast({
          title: 'Functies laden mislukt',
          description: functionsRes.error.message,
          variant: 'destructive',
        });
      }

      if (machinesRes.error) {
        console.error('❌ Machines Error:', machinesRes.error);
        toast({
          title: 'Machines laden mislukt',
          description: machinesRes.error.message,
          variant: 'destructive',
        });
      }

      if (projectsRes.error) {
        console.error('❌ Projects Error:', projectsRes.error);
        toast({
          title: 'Projecten laden mislukt',
          description: projectsRes.error.message,
          variant: 'destructive',
        });
      }

      if (clientsRes.error) {
        console.error('❌ Clients Error:', clientsRes.error);
        toast({
          title: 'Klanten laden mislukt',
          description: clientsRes.error.message,
          variant: 'destructive',
        });
      }

      // Set the data using .data property from Supabase response
      if (locationsRes.data && locationsRes.data.length > 0) {
        setLocations(locationsRes.data as any);
        console.log('✅ SET LOCATIONS STATE:', locationsRes.data.length, 'locations');
      }'''

# Pattern to match the entire fetch section
pattern = r'''      // Fetch critical data using direct API calls for better performance
      const \[locationsRes, functionsRes, machinesRes, projectsRes, clientsRes\] = await Promise\.all\(\[[\s\S]*?\.catch\(\(\) => \[\]\)\)
      \]\);

      console\.log\('📍 Locations Query Result:', \{[\s\S]*?      // Set the data \(direct fetch returns data directly, not in \.data property\)
      if \(locationsRes && locationsRes\.length > 0\) \{
        setLocations\(locationsRes as any\);
        console\.log\('✅ SET LOCATIONS STATE:', locationsRes\.length, 'locations'\);
      \}'''

# Replace
content = re.sub(pattern, new_code, content, flags=re.MULTILINE)

# Write back
with open('src/components/foreman/TimesheetForm.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print('✅ File updated successfully!')
