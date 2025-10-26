-- Create user in auth.users and assign role for martienstrik@hotmail.com
-- User ID from console: b75997db-313d-45a3-87c5-ded74307c1e5

-- First, create the user in auth.users table
INSERT INTO "auth"."users" (
    "id", 
    "email", 
    "email_confirmed_at", 
    "created_at", 
    "updated_at",
    "raw_app_meta_data",
    "raw_user_meta_data"
) VALUES (
    'b75997db-313d-45a3-87c5-ded74307c1e5',
    'martienstrik@hotmail.com',
    NOW(),
    NOW(),
    NOW(),
    '{"provider": "email", "providers": ["email"]}',
    '{"name": "Martien Strik"}'
) ON CONFLICT (id) DO UPDATE SET 
    email = EXCLUDED.email,
    updated_at = NOW();

-- Then insert user role
INSERT INTO "public"."user_roles" ("id", "user_id", "role", "created_at")
VALUES (gen_random_uuid(), 'b75997db-313d-45a3-87c5-ded74307c1e5', 'ADMIN', NOW())
ON CONFLICT (user_id, role) DO UPDATE SET created_at = NOW();
