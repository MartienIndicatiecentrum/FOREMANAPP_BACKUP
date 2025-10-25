-- Create admin user directly in auth.users table
-- This will create a user that can login

-- First, let's check if we need to create the profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    name TEXT,
    role TEXT DEFAULT 'USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_roles table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on these tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow all operations" ON public.profiles FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.user_roles FOR ALL USING (true);

-- Insert admin user directly into auth.users
-- Note: This is a simplified approach - in production you'd use the auth API
INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin@voormanapp.nl',
    crypt('admin123', gen_salt('bf')),
    NOW(),
    NULL,
    NULL,
    '{"provider": "email", "providers": ["email"]}',
    '{"name": "Admin User", "role": "ADMIN"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
) ON CONFLICT (email) DO NOTHING;

-- Get the admin user ID
DO $$
DECLARE
    admin_user_id UUID;
BEGIN
    -- Get the admin user ID
    SELECT id INTO admin_user_id FROM auth.users WHERE email = 'admin@voormanapp.nl';
    
    IF admin_user_id IS NOT NULL THEN
        -- Insert profile
        INSERT INTO public.profiles (id, email, name, role, created_at, updated_at)
        VALUES (admin_user_id, 'admin@voormanapp.nl', 'Admin User', 'ADMIN', NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
            email = EXCLUDED.email,
            name = EXCLUDED.name,
            role = EXCLUDED.role,
            updated_at = NOW();
        
        -- Insert user role
        INSERT INTO public.user_roles (user_id, role, created_at)
        VALUES (admin_user_id, 'ADMIN', NOW())
        ON CONFLICT (user_id) DO UPDATE SET
            role = EXCLUDED.role;
        
        RAISE NOTICE 'Admin user created/updated with ID: %', admin_user_id;
    ELSE
        RAISE NOTICE 'Admin user not found';
    END IF;
END $$;