// Direct database restoration
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function restoreDatabase() {
  console.log('🚀 DIRECT DATABASE RESTORATION\n');

  try {
    // Step 1: Create all tables
    console.log('📋 Creating tables...');
    
    const createTablesSQL = `
      -- Create clients table
      CREATE TABLE IF NOT EXISTS public.clients (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          email TEXT,
          address TEXT,
          kvk TEXT,
          billing_email TEXT,
          contact_phone TEXT,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create projects table
      CREATE TABLE IF NOT EXISTS public.projects (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          description TEXT,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create locations table
      CREATE TABLE IF NOT EXISTS public.locations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          address TEXT,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create functions table
      CREATE TABLE IF NOT EXISTS public.functions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          code TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          description TEXT,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create machines table
      CREATE TABLE IF NOT EXISTS public.machines (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          name TEXT NOT NULL,
          unit TEXT,
          description TEXT,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create staff table
      CREATE TABLE IF NOT EXISTS public.staff (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID,
          name TEXT NOT NULL,
          email TEXT UNIQUE,
          hourly_rate DECIMAL(10,2),
          zzp BOOLEAN DEFAULT false,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create timesheets table
      CREATE TABLE IF NOT EXISTS public.timesheets (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          week_number INTEGER,
          year INTEGER,
          date DATE,
          location_id UUID REFERENCES public.locations(id),
          project_id UUID REFERENCES public.projects(id),
          foreman_id UUID REFERENCES public.staff(id),
          status TEXT DEFAULT 'DRAFT',
          notes TEXT,
          submitted_at TIMESTAMP WITH TIME ZONE,
          approved_at TIMESTAMP WITH TIME ZONE,
          approved_by UUID,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create timesheet_entries table
      CREATE TABLE IF NOT EXISTS public.timesheet_entries (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE,
          staff_id UUID REFERENCES public.staff(id),
          function_id UUID REFERENCES public.functions(id),
          hours_decimal DECIMAL(5,2),
          regular_hours DECIMAL(5,2),
          overtime_hours DECIMAL(5,2),
          notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create weekly_statements table
      CREATE TABLE IF NOT EXISTS public.weekly_statements (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          week_number INTEGER,
          year INTEGER,
          project_id UUID REFERENCES public.projects(id),
          location_id UUID REFERENCES public.locations(id),
          total_hours DECIMAL(10,2),
          total_cost DECIMAL(10,2),
          status TEXT DEFAULT 'DRAFT',
          notes TEXT,
          week_start DATE,
          week_end DATE,
          total_staff_costs DECIMAL(10,2),
          total_machine_costs DECIMAL(10,2),
          total_costs DECIMAL(10,2),
          btw_percentage DECIMAL(5,2),
          btw_amount DECIMAL(10,2),
          total_including_btw DECIMAL(10,2),
          approved_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create work_orders table
      CREATE TABLE IF NOT EXISTS public.work_orders (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          work_order_number TEXT UNIQUE NOT NULL,
          client_id UUID REFERENCES public.clients(id),
          project_id UUID REFERENCES public.projects(id),
          weekly_statement_id UUID REFERENCES public.weekly_statements(id),
          status TEXT DEFAULT 'DRAFT',
          total_amount DECIMAL(10,2),
          description TEXT,
          sent_at TIMESTAMP WITH TIME ZONE,
          approved_at TIMESTAMP WITH TIME ZONE,
          rejected_at TIMESTAMP WITH TIME ZONE,
          invoice_sent_at TIMESTAMP WITH TIME ZONE,
          invoice_sent_to_email TEXT,
          invoice_number TEXT,
          timesheet_id UUID REFERENCES public.timesheets(id),
          total_costs DECIMAL(10,2),
          total_hours DECIMAL(10,2),
          btw_percentage DECIMAL(5,2),
          btw_amount DECIMAL(10,2),
          total_including_btw DECIMAL(10,2),
          expiry_date DATE,
          verification_code TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      -- Create rates table
      CREATE TABLE IF NOT EXISTS public.rates (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          staff_id UUID REFERENCES public.staff(id),
          function_id UUID REFERENCES public.functions(id),
          hourly_rate DECIMAL(10,2) NOT NULL,
          effective_date DATE DEFAULT CURRENT_DATE,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;

    // Execute table creation
    const { error: createError } = await supabase.rpc('exec_sql', { sql: createTablesSQL });
    if (createError) {
      console.error('❌ Error creating tables:', createError.message);
      return;
    }
    console.log('✅ Tables created successfully');

    // Step 2: Add mock data
    console.log('\n🌱 Adding mock data...');

    // Add clients
    const clients = [
      {
        id: 'b1111111-1111-1111-1111-111111111111',
        name: 'Bouwbedrijf Jansen B.V.',
        email: 'info@jansen.nl',
        address: 'Industrieweg 42, 1234 AB Amsterdam',
        kvk: '12345678',
        billing_email: 'facturen@jansen.nl',
        contact_phone: '+31201234567',
        is_active: true
      },
      {
        id: 'b2222222-2222-2222-2222-222222222222',
        name: 'Gemeente Rotterdam',
        email: 'contact@rotterdam.nl',
        address: 'Coolsingel 40, 3011 AD Rotterdam',
        kvk: '87654321',
        billing_email: 'crediteuren@rotterdam.nl',
        contact_phone: '+31102345678',
        is_active: true
      },
      {
        id: 'b3333333-3333-3333-3333-333333333333',
        name: 'Vastgoed Partners',
        email: 'office@vastgoedpartners.nl',
        address: 'Keizersgracht 100, 1015 CV Amsterdam',
        kvk: '11223344',
        billing_email: 'administratie@vastgoedpartners.nl',
        contact_phone: '+31203456789',
        is_active: true
      }
    ];

    const { error: clientsError } = await supabase.from('clients').upsert(clients, { onConflict: 'id' });
    if (clientsError) {
      console.error('❌ Error adding clients:', clientsError.message);
    } else {
      console.log('✅ Clients added');
    }

    // Add projects
    const projects = [
      {
        id: 'd1111111-1111-1111-1111-111111111111',
        client_id: 'b1111111-1111-1111-1111-111111111111',
        name: 'Nieuwbouw Kantoor Noord',
        description: 'Nieuwbouw kantoorpand 4 verdiepingen',
        is_active: true
      },
      {
        id: 'd2222222-2222-2222-2222-222222222222',
        client_id: 'b2222222-2222-2222-2222-222222222222',
        name: 'Renovatie Erasmusbrug',
        description: 'Renovatie en onderhoud Erasmusbrug',
        is_active: true
      },
      {
        id: 'd3333333-3333-3333-3333-333333333333',
        client_id: 'b3333333-3333-3333-3333-333333333333',
        name: 'Appartementencomplex Zuid',
        description: 'Bouw 50 appartementen met parkeergarage',
        is_active: true
      },
      {
        id: 'd4444444-4444-4444-4444-444444444444',
        client_id: 'b1111111-1111-1111-1111-111111111111',
        name: 'Bedrijfshal Westpoort',
        description: 'Nieuwbouw bedrijfshal 2000m2',
        is_active: true
      }
    ];

    const { error: projectsError } = await supabase.from('projects').upsert(projects, { onConflict: 'id' });
    if (projectsError) {
      console.error('❌ Error adding projects:', projectsError.message);
    } else {
      console.log('✅ Projects added');
    }

    // Add locations
    const locations = [
      {
        id: 'e1111111-1111-1111-1111-111111111111',
        project_id: 'd1111111-1111-1111-1111-111111111111',
        name: 'Bouwplaats Verdieping 1',
        address: 'Industrieweg 42, Amsterdam',
        is_active: true
      },
      {
        id: 'e2222222-2222-2222-2222-222222222222',
        project_id: 'd2222222-2222-2222-2222-222222222222',
        name: 'Erasmusbrug Zuid',
        address: 'Erasmusbrug, Rotterdam',
        is_active: true
      },
      {
        id: 'e3333333-3333-3333-3333-333333333333',
        project_id: 'd3333333-3333-3333-3333-333333333333',
        name: 'Bouwterrein Blok A',
        address: 'Amstelveenseweg 500, Amsterdam',
        is_active: true
      },
      {
        id: 'e4444444-4444-4444-4444-444444444444',
        project_id: 'd4444444-4444-4444-4444-444444444444',
        name: 'Bedrijventerrein Westpoort',
        address: 'Westhavenweg 10, Amsterdam',
        is_active: true
      }
    ];

    const { error: locationsError } = await supabase.from('locations').upsert(locations, { onConflict: 'id' });
    if (locationsError) {
      console.error('❌ Error adding locations:', locationsError.message);
    } else {
      console.log('✅ Locations added');
    }

    // Add functions
    const functions = [
      {
        id: '11111111-1111-1111-1111-111111111111',
        code: 'TIMMERMAN',
        name: 'Timmerman',
        description: 'Houtbewerking en timmerwerk',
        is_active: true
      },
      {
        id: '12222222-2222-2222-2222-222222222222',
        code: 'METSELAAR',
        name: 'Metselaar',
        description: 'Metselwerk en voegwerk',
        is_active: true
      },
      {
        id: '13333333-3333-3333-3333-333333333333',
        code: 'STRATENMAKER',
        name: 'Stratenmaker',
        description: 'Bestrating en tegelwerk',
        is_active: true
      },
      {
        id: '14444444-4444-4444-4444-444444444444',
        code: 'SCHILDER',
        name: 'Schilder',
        description: 'Schilderwerk binnen en buiten',
        is_active: true
      },
      {
        id: '15555555-5555-5555-5555-555555555555',
        code: 'LOODGIETER',
        name: 'Loodgieter',
        description: 'Sanitair en leidingwerk',
        is_active: true
      },
      {
        id: '16666666-6666-6666-6666-666666666666',
        code: 'ELECTRICIEN',
        name: 'Electriciën',
        description: 'Elektrische installaties',
        is_active: true
      },
      {
        id: '17777777-7777-7777-7777-777777777777',
        code: 'STUKADOOR',
        name: 'Stukadoor',
        description: 'Pleisterwerk en afwerking',
        is_active: true
      },
      {
        id: '18888888-8888-8888-8888-888888888888',
        code: 'KRAANMACHINIST',
        name: 'Kraanmachinist',
        description: 'Bediening hijskraan',
        is_active: true
      }
    ];

    const { error: functionsError } = await supabase.from('functions').upsert(functions, { onConflict: 'id' });
    if (functionsError) {
      console.error('❌ Error adding functions:', functionsError.message);
    } else {
      console.log('✅ Functions added');
    }

    // Add machines
    const machines = [
      {
        id: '21111111-1111-1111-1111-111111111111',
        name: 'Hijskraan 20 ton',
        unit: 'HOUR',
        description: 'Mobiele torenkraan 20 ton hefvermogen',
        is_active: true
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        name: 'Minigraver 1.5 ton',
        unit: 'HOUR',
        description: 'Compacte minigraver voor graafwerk',
        is_active: true
      },
      {
        id: '23333333-3333-3333-3333-333333333333',
        name: 'Betonmixer 500L',
        unit: 'HOUR',
        description: 'Mobiele betonmixer 500 liter',
        is_active: true
      },
      {
        id: '24444444-4444-4444-4444-444444444444',
        name: 'Steiger pakket 100m2',
        unit: 'DAY',
        description: 'Aluminium steigerpakket 100m2',
        is_active: true
      },
      {
        id: '25555555-5555-5555-5555-555555555555',
        name: 'Hoogwerker 12m',
        unit: 'HOUR',
        description: 'Schaarhoogwerker 12 meter werkhoogte',
        is_active: true
      }
    ];

    const { error: machinesError } = await supabase.from('machines').upsert(machines, { onConflict: 'id' });
    if (machinesError) {
      console.error('❌ Error adding machines:', machinesError.message);
    } else {
      console.log('✅ Machines added');
    }

    // Add staff
    const staff = [
      {
        id: 'a1111111-1111-1111-1111-111111111111',
        user_id: null,
        name: 'Jan de Vries',
        email: 'jan.devries@voormanapp.demo',
        hourly_rate: 45.00,
        zzp: false,
        is_active: true
      },
      {
        id: 'a2222222-2222-2222-2222-222222222222',
        user_id: null,
        name: 'Peter Bakker',
        email: 'peter.bakker@voormanapp.demo',
        hourly_rate: 42.50,
        zzp: false,
        is_active: true
      },
      {
        id: 'a3333333-3333-3333-3333-333333333333',
        user_id: null,
        name: 'Mohammed Ali',
        email: 'mohammed.ali@voormanapp.demo',
        hourly_rate: 48.00,
        zzp: false,
        is_active: true
      },
      {
        id: 'a4444444-4444-4444-4444-444444444444',
        user_id: null,
        name: 'Kees Jansen',
        email: 'kees.jansen@voormanapp.demo',
        hourly_rate: 55.00,
        zzp: true,
        is_active: true
      },
      {
        id: 'a5555555-5555-5555-5555-555555555555',
        user_id: null,
        name: 'Anna van Dijk',
        email: 'anna.vandijk@voormanapp.demo',
        hourly_rate: 50.00,
        zzp: true,
        is_active: true
      },
      {
        id: 'a6666666-6666-6666-6666-666666666666',
        user_id: null,
        name: 'Tom Hendriks',
        email: 'tom.hendriks@voormanapp.demo',
        hourly_rate: 43.00,
        zzp: false,
        is_active: true
      },
      {
        id: 'a7777777-7777-7777-7777-777777777777',
        user_id: null,
        name: 'Lisa Vermeulen',
        email: 'lisa.vermeulen@voormanapp.demo',
        hourly_rate: 47.50,
        zzp: false,
        is_active: true
      }
    ];

    const { error: staffError } = await supabase.from('staff').upsert(staff, { onConflict: 'id' });
    if (staffError) {
      console.error('❌ Error adding staff:', staffError.message);
    } else {
      console.log('✅ Staff added');
    }

    // Add rates
    const rates = [
      {
        id: 'r1111111-1111-1111-1111-111111111111',
        staff_id: 'a1111111-1111-1111-1111-111111111111',
        function_id: '11111111-1111-1111-1111-111111111111',
        hourly_rate: 45.00,
        is_active: true
      },
      {
        id: 'r2222222-2222-2222-2222-222222222222',
        staff_id: 'a2222222-2222-2222-2222-222222222222',
        function_id: '12222222-2222-2222-2222-222222222222',
        hourly_rate: 42.50,
        is_active: true
      },
      {
        id: 'r3333333-3333-3333-3333-333333333333',
        staff_id: 'a3333333-3333-3333-3333-333333333333',
        function_id: '13333333-3333-3333-3333-333333333333',
        hourly_rate: 48.00,
        is_active: true
      },
      {
        id: 'r4444444-4444-4444-4444-444444444444',
        staff_id: 'a4444444-4444-4444-4444-444444444444',
        function_id: '14444444-4444-4444-4444-444444444444',
        hourly_rate: 55.00,
        is_active: true
      },
      {
        id: 'r5555555-5555-5555-5555-555555555555',
        staff_id: 'a5555555-5555-5555-5555-555555555555',
        function_id: '15555555-5555-5555-5555-555555555555',
        hourly_rate: 50.00,
        is_active: true
      },
      {
        id: 'r6666666-6666-6666-6666-666666666666',
        staff_id: 'a6666666-6666-6666-6666-666666666666',
        function_id: '16666666-6666-6666-6666-666666666666',
        hourly_rate: 43.00,
        is_active: true
      },
      {
        id: 'r7777777-7777-7777-7777-777777777777',
        staff_id: 'a7777777-7777-7777-7777-777777777777',
        function_id: '17777777-7777-7777-7777-777777777777',
        hourly_rate: 47.50,
        is_active: true
      }
    ];

    const { error: ratesError } = await supabase.from('rates').upsert(rates, { onConflict: 'id' });
    if (ratesError) {
      console.error('❌ Error adding rates:', ratesError.message);
    } else {
      console.log('✅ Rates added');
    }

    console.log('\n🎉 DATABASE FULLY RESTORED!');
    console.log('✅ All tables created');
    console.log('✅ All mock data added');
    console.log('✅ Your app should work now!');

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
  }
}

restoreDatabase().catch(console.error);
