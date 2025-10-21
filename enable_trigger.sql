-- Enable the auth user creation trigger
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;

-- Verify it's enabled
SELECT
    t.tgname as trigger_name,
    CASE t.tgenabled
        WHEN 'O' THEN 'DISABLED'
        WHEN 'A' THEN 'ENABLED'
        ELSE t.tgenabled::text
    END as status,
    p.proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE t.tgname = 'on_auth_user_created';
