/**
 * Fix get_user_portals function
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://vqypzyhqgszgzbhwhitz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

console.log('🔧 Fixing get_user_portals function...\n');

const fixSQL = `
CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE (
    portal TEXT,
    display_name TEXT,
    route TEXT,
    icon TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT ON (ur.role)
        CASE ur.role
            WHEN 'ADMIN' THEN 'admin'
            WHEN 'OFFICE' THEN 'office'
            WHEN 'FOREMAN' THEN 'foreman'
            WHEN 'CLIENT' THEN 'client'
        END::TEXT as portal,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Admin Panel'
            WHEN 'OFFICE' THEN 'Kantoorportaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Klantportaal'
        END::TEXT as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/portal'
        END::TEXT as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Shield'
            WHEN 'OFFICE' THEN 'Building2'
            WHEN 'FOREMAN' THEN 'ClipboardList'
            WHEN 'CLIENT' THEN 'FileCheck'
        END::TEXT as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY ur.role,
        CASE ur.role
            WHEN 'ADMIN' THEN 1
            WHEN 'OFFICE' THEN 2
            WHEN 'FOREMAN' THEN 3
            WHEN 'CLIENT' THEN 4
        END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
`;

async function fixFunction() {
  try {
    const { error } = await supabase.rpc('exec', { sql: fixSQL });

    if (error) {
      console.error('❌ Error:', error);
      console.log('\n⚠️  Please run fix_get_user_portals.sql manually in Supabase Dashboard');
    } else {
      console.log('✅ Function fixed!\n');

      // Test it
      console.log('📋 Testing with admin@voormanapp.nl...');
      const { data: users } = await supabase.auth.admin.listUsers();
      const user = users.users.find(u => u.email === 'admin@voormanapp.nl');

      if (user) {
        const { data: portals, error: portalsError } = await supabase
          .rpc('get_user_portals', { p_user_id: user.id });

        if (portalsError) {
          console.error('❌ Still has error:', portalsError);
        } else {
          console.log('\n✅ Available Portals:');
          portals.forEach(portal => {
            console.log(`   ${portal.icon.padEnd(15)} ${portal.display_name.padEnd(20)} → ${portal.route}`);
          });
        }
      }
    }
  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

fixFunction();
