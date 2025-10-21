-- Enable the trigger as supabase_admin
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;
