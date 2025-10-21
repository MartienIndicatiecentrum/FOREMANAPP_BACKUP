-- Create new admin user with mock credentials
-- This script creates a complete admin user with full access

DO $$
DECLARE
    new_user_id UUID := gen_random_uuid();
    mock_email TEXT := 'admin.test@voormanapp.nl';
    mock_password TEXT := 'AdminTest123!';
    mock_full_name TEXT := 'Test Admin Gebruiker';
BEGIN
    -- 1. Create user in auth.users (Supabase authentication)
    INSERT INTO auth.users (
        id, 
        email, 
        encrypted_password, 
        email_confirmed_at,
        created_at, 
        updated_at,
        aud,
        role
    )
    VALUES (
        new_user_id,
        mock_email,
        crypt(mock_password, gen_salt('bf')),
        NOW(),
        NOW(),
        NOW(),
        'authenticated',
        'authenticated'
    )
    ON CONFLICT (email) DO NOTHING;

    -- 2. Create profile in public.profiles
    INSERT INTO public.profiles (
        id, 
        email, 
        full_name, 
        created_at, 
        updated_at
    )
    VALUES (
        new_user_id,
        mock_email,
        mock_full_name,
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO NOTHING;

    -- 3. Assign ADMIN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- 4. Output success message
    RAISE NOTICE '✅ Admin gebruiker succesvol aangemaakt!';
    RAISE NOTICE '📧 Email: %', mock_email;
    RAISE NOTICE '🔑 Wachtwoord: %', mock_password;
    RAISE NOTICE '👤 Naam: %', mock_full_name;
    RAISE NOTICE '🆔 User ID: %', new_user_id;
    RAISE NOTICE '🔐 Rol: ADMIN (volledige toegang)';

END $$;

-- Verify the created user
SELECT 
    u.id,
    u.email,
    u.email_confirmed_at,
    p.full_name,
    ur.role,
    'Gebruiker succesvol aangemaakt!' as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin.test@voormanapp.nl';
