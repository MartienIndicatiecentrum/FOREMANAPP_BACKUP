-- ========================================
-- MIGRATION: Setup Auth Triggers and Functions
-- Created: 2025-10-10
-- Purpose: Add missing trigger for automatic user registration
-- ========================================

-- Note: update_updated_at_column, has_role, get_user_role functions already exist
-- Only creating the missing handle_new_user function and trigger

-- ========================================
-- 2. TRIGGERS FOR AUTO-PROFILE CREATION
-- ========================================

-- Function to auto-create profile and user_role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile from auth.users metadata
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );

  -- Create default user_role as FOREMAN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'FOREMAN');

  RETURN NEW;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Note: updated_at triggers likely already exist on all tables

-- ========================================
-- MIGRATION COMPLETE
-- ========================================

-- Verify trigger was created
SELECT
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
