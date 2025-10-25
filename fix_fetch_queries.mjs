import { readFileSync, writeFileSync } from 'fs';

const filePath = 'src/components/foreman/TimesheetForm.tsx';
let content = readFileSync(filePath, 'utf8');

// Replace the fetch() calls with Supabase client queries
const oldCode = `      // Fetch critical data using direct API calls for better performance
      const [locationsRes, functionsRes, machinesRes, projectsRes, clientsRes] = await Promise.all([
        // Use direct fetch for faster response
        fetch(\`\${import.meta.env.VITE_SUPABASE_URL}/rest/v1/locations?select=id,name,project:projects(name,client:clients(name))\`, {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': \`Bearer \${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}\`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.ok ? res.json() : []).catch(() => []),

        fetch(\`\${import.meta.env.VITE_SUPABASE_URL}/rest/v1/functions?select=id,code,name\`, {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': \`Bearer \${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}\`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.ok ? res.json() : []).catch(() => []),

        fetch(\`\${import.meta.env.VITE_SUPABASE_URL}/rest/v1/machines?select=id,name,unit\`, {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': \`Bearer \${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}\`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.ok ? res.json() : []).catch(() => []),

        fetch(\`\${import.meta.env.VITE_SUPABASE_URL}/rest/v1/projects?select=id,name,client:clients(name)\`, {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': \`Bearer \${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}\`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.ok ? res.json() : []).catch(() => []),

        fetch(\`\${import.meta.env.VITE_SUPABASE_URL}/rest/v1/clients?select=id,name\`, {
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            'Authorization': \`Bearer \${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}\`,
            'Content-Type': 'application/json'
          }
        }).then(res => res.ok ? res.json() : [])
      ]);`;

const newCode = `      // Fetch critical data using Supabase client for proper error handling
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
      ]);`;

// Replace the code
if (content.includes('fetch(`${import.meta.env.VITE_SUPABASE_URL}/rest/v1/locations')) {
  content = content.replace(oldCode, newCode);
  console.log('✅ Replaced fetch() calls with Supabase client queries');
} else {
  console.log('⚠️ Could not find exact match, trying alternative approach...');

  // Alternative: find and replace just the Promise.all section
  const regex = /\/\/ Fetch critical data using direct API calls for better performance[\s\S]*?\.then\(res => res\.ok \? res\.json\(\) : \[\]\)\n      \]\);/;

  if (regex.test(content)) {
    content = content.replace(regex, newCode.trim() + ');');
    console.log('✅ Replaced using regex pattern');
  } else {
    console.log('❌ Could not find pattern to replace');
    process.exit(1);
  }
}

// Now update the console.log and error handling sections
const oldConsoleLog = `      console.log('📍 Locations Query Result:', {
        data: locationsRes,
        count: locationsRes?.length
      });
      console.log('🔧 Functions Query Result:', {
        data: functionsRes,
        count: functionsRes?.length
      });
      console.log('🚜 Machines Query Result:', {
        data: machinesRes,
        count: machinesRes?.length
      });
      console.log('🏢 Clients Query Result:', {
        data: clientsRes,
        count: clientsRes?.length
      });`;

const newConsoleLog = `      console.log('📍 Locations Query Result:', {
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
      });`;

content = content.replace(oldConsoleLog, newConsoleLog);
console.log('✅ Updated console.log statements');

// Replace error checking section
const oldErrorCheck = `      // Check for empty results (direct fetch returns empty array on error)
      if (!locationsRes || locationsRes.length === 0) {
        console.warn('⚠️ No locations found - may indicate connection issue');
      }

      if (!functionsRes || functionsRes.length === 0) {
        console.warn('⚠️ No functions found - may indicate connection issue');
      }

      if (!machinesRes || machinesRes.length === 0) {
        console.warn('⚠️ No machines found - may indicate connection issue');
      }

      if (!projectsRes || projectsRes.length === 0) {
        console.warn('⚠️ No projects found - may indicate connection issue');
      }

      if (!clientsRes || clientsRes.length === 0) {
        console.warn('⚠️ No clients found - may indicate connection issue');
      }

      // Set the data (direct fetch returns data directly, not in .data property)
      if (locationsRes && locationsRes.length > 0) {
        setLocations(locationsRes as any);
        console.log('✅ SET LOCATIONS STATE:', locationsRes.length, 'locations');
      }`;

const newErrorCheck = `      // Check for errors and show toast notifications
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
      }`;

content = content.replace(oldErrorCheck, newErrorCheck);
console.log('✅ Updated error handling');

// Update remaining data setting logic
content = content.replace(
  /if \(functionsRes && functionsRes\.length > 0\) \{\s+setFunctions\(functionsRes\);/g,
  `if (functionsRes.data && functionsRes.data.length > 0) {
        setFunctions(functionsRes.data);`
);

content = content.replace(
  /if \(machinesRes && machinesRes\.length > 0\) \{\s+setMachines\(machinesRes\);/g,
  `if (machinesRes.data && machinesRes.data.length > 0) {
        setMachines(machinesRes.data);`
);

content = content.replace(
  /if \(projectsRes && projectsRes\.length > 0\) \{\s+setProjects\(projectsRes as any\);/g,
  `if (projectsRes.data && projectsRes.data.length > 0) {
        setProjects(projectsRes.data as any);`
);

content = content.replace(
  /if \(clientsRes && clientsRes\.length > 0\) \{\s+setClients\(clientsRes as any\);/g,
  `if (clientsRes.data && clientsRes.data.length > 0) {
        setClients(clientsRes.data as any);`
);

content = content.replace(
  'console.log(\'✅ SET FUNCTIONS STATE:\', functionsRes.length, \'functions\');',
  'console.log(\'✅ SET FUNCTIONS STATE:\', functionsRes.data.length, \'functions\');'
);

content = content.replace(
  'console.log(\'✅ SET MACHINES STATE:\', machinesRes.length, \'machines\');',
  'console.log(\'✅ SET MACHINES STATE:\', machinesRes.data.length, \'machines\');'
);

content = content.replace(
  'console.log(\'✅ SET PROJECTS STATE:\', projectsRes.length, \'projects\');',
  'console.log(\'✅ SET PROJECTS STATE:\', projectsRes.data.length, \'projects\');'
);

content = content.replace(
  'console.log(\'✅ SET CLIENTS STATE:\', clientsRes.length, \'clients\');',
  'console.log(\'✅ SET CLIENTS STATE:\', clientsRes.data.length, \'clients\');'
);

console.log('✅ Updated data setting statements');

// Write the updated content
writeFileSync(filePath, content, 'utf8');
console.log('\n✅ File updated successfully!');
console.log('\n📝 Changes made:');
console.log('  1. Replaced fetch() API calls with Supabase client queries');
console.log('  2. Added proper error handling with toast notifications');
console.log('  3. Updated all data access to use .data property');
console.log('  4. Added .error checks for all queries');
