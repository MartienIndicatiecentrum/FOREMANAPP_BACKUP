-- ========================================
-- Create Multi-Role User (Super User)
-- ========================================
-- Dit script maakt een gebruiker aan met ALLE rollen
-- zodat de PortalSwitcher werkt en je tussen alle portals kunt schakelen

-- ========================================
-- STAP 1: Maak de gebruiker aan in Supabase
-- ========================================
-- LET OP: Dit moet je eerst doen via Supabase Dashboard > Authentication > Add User
-- Of gebruik onderstaande credentials voor een bestaande user

-- TEST USER CREDENTIALS (maak deze aan via Supabase Dashboard):
-- Email: admin@voormanapp.test
-- Password: TestAdmin123!
-- (Of gebruik je eigen email/password)

-- ========================================
-- STAP 2: Voeg ALLE rollen toe aan deze gebruiker
-- ========================================

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'admin@voormanapp.test'; -- VERANDER DIT naar je email
    v_full_name TEXT := 'Super Admin'; -- VERANDER DIT naar je naam
    v_phone TEXT := '+31612345678'; -- Optioneel
BEGIN
    -- Zoek de user ID op basis van email
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = v_email;

    -- Als user niet gevonden, toon error
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION '❌ Gebruiker met email % niet gevonden! Maak deze eerst aan via Supabase Dashboard > Authentication', v_email;
    END IF;

    RAISE NOTICE '✅ Gevonden user: % (ID: %)', v_email, v_user_id;

    -- Update of insert profile
    INSERT INTO public.profiles (id, email, full_name, phone, active)
    VALUES (v_user_id, v_email, v_full_name, v_phone, true)
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        active = true,
        updated_at = NOW();

    RAISE NOTICE '✅ Profile bijgewerkt voor: %', v_email;

    -- Voeg ADMIN rol toe
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ ADMIN rol toegevoegd';

    -- Voeg OFFICE rol toe
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ OFFICE rol toegevoegd';

    -- Voeg FOREMAN rol toe
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ FOREMAN rol toegevoegd';

    -- Voeg CLIENT rol toe
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'CLIENT')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ CLIENT rol toegevoegd';

    RAISE NOTICE '====================================';
    RAISE NOTICE '🎉 SUCCES! Gebruiker heeft nu alle rollen!';
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Email: %', v_email;
    RAISE NOTICE 'Naam: %', v_full_name;
    RAISE NOTICE 'Rollen: ADMIN, OFFICE, FOREMAN, CLIENT';
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Je kunt nu inloggen en de PortalSwitcher gebruiken!';
    RAISE NOTICE '====================================';
END $$;

-- ========================================
-- STAP 3: Toon beschikbare portals voor deze gebruiker
-- ========================================

-- Vervang 'admin@voormanapp.test' met je eigen email
SELECT
    'Beschikbare Portals voor gebruiker:' as info,
    p.email,
    p.full_name
FROM auth.users u
JOIN profiles p ON p.id = u.id
WHERE u.email = 'admin@voormanapp.test'; -- VERANDER DIT

-- Toon alle portals
SELECT
    portal,
    display_name,
    route,
    icon
FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'admin@voormanapp.test') -- VERANDER DIT
)
ORDER BY
    CASE portal
        WHEN 'admin' THEN 1
        WHEN 'office' THEN 2
        WHEN 'foreman' THEN 3
        WHEN 'client' THEN 4
    END;

-- ========================================
-- VERIFICATIE: Toon alle gebruikers met hun rollen
-- ========================================

SELECT
    p.email,
    p.full_name,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as rollen,
    COUNT(DISTINCT ur.role) as aantal_rollen
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
GROUP BY p.email, p.full_name
ORDER BY aantal_rollen DESC, p.email;

-- ========================================
-- BONUS: Voeg client access toe (voor CLIENT portal)
-- ========================================
-- Als je ook toegang wilt tot specifieke clients in het CLIENT portal

-- Eerst: Bekijk beschikbare clients
SELECT id, name as client_naam FROM clients ORDER BY name;

-- Dan: Voeg toegang toe (vervang client_id en email)
-- UNCOMMENT onderstaande code en pas aan:

/*
DO $$
DECLARE
    v_user_id UUID;
    v_client_id UUID := 'VERVANG_MET_CLIENT_ID'; -- Gebruik ID van bovenstaande query
BEGIN
    -- Get user ID
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = 'admin@voormanapp.test'; -- VERANDER DIT

    -- Add client access
    INSERT INTO public.user_client_access (
        user_id,
        client_id,
        can_approve,
        can_reject,
        can_view_history
    )
    VALUES (
        v_user_id,
        v_client_id,
        true,
        true,
        true
    )
    ON CONFLICT (user_id, client_id) DO UPDATE SET
        can_approve = true,
        can_reject = true,
        can_view_history = true;

    RAISE NOTICE '✅ Client access toegevoegd!';
END $$;
*/
