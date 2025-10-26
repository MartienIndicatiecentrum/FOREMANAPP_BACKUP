-- Fix client portal access for test user
-- This will give the test client portal user access to view/approve work orders

-- First, check current state
SELECT 'Current work orders:' as info;
SELECT id, work_order_number, status, client_id FROM public.work_orders;

SELECT 'Current user_client_access:' as info;
SELECT * FROM user_client_access;

-- Grant access to all clients for the test client portal user (admin@voormanapp.demo)
-- Get the auth user ID first
DO $$
DECLARE
    v_user_id UUID;
    v_client_id UUID;
    v_access_count INTEGER;
BEGIN
    -- Find the auth user for admin@voormanapp.demo
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = 'admin@voormanapp.demo';

    IF v_user_id IS NULL THEN
        RAISE NOTICE 'User admin@voormanapp.demo not found';
        RETURN;
    END IF;

    RAISE NOTICE 'Found user ID: %', v_user_id;

    -- Get all client IDs
    FOR v_client_id IN SELECT id FROM public.clients WHERE is_active = true
    LOOP
        -- Check if access already exists
        SELECT COUNT(*) INTO v_access_count
        FROM user_client_access
        WHERE user_id = v_user_id AND client_id = v_client_id;

        -- Insert only if access doesn't exist
        IF v_access_count = 0 THEN
            INSERT INTO user_client_access (
                user_id,
                client_id,
                can_approve,
                can_reject,
                can_view_history
            ) VALUES (
                v_user_id,
                v_client_id,
                true,
                true,
                true
            );
            RAISE NOTICE 'Granted access to client: %', v_client_id;
        ELSE
            RAISE NOTICE 'Access already exists for client: %', v_client_id;
        END IF;
    END LOOP;

    RAISE NOTICE '✅ Client portal access setup complete';
END $$;

-- Verify the changes
SELECT 'Final user_client_access:' as info;
SELECT 
    uca.*,
    c.name as client_name
FROM user_client_access uca
LEFT JOIN public.clients c ON uca.client_id = c.id;

