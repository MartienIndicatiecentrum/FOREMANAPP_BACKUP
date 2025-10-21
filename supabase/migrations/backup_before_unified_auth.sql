


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "admin";


ALTER SCHEMA "admin" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "app";


ALTER SCHEMA "app" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "kantoor";


ALTER SCHEMA "kantoor" OWNER TO "postgres";


COMMENT ON SCHEMA "kantoor" IS 'Kantoor (office) specific tables - rates, statements, invoices';



CREATE SCHEMA IF NOT EXISTS "office";


ALTER SCHEMA "office" OWNER TO "postgres";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE SCHEMA IF NOT EXISTS "voorman";


ALTER SCHEMA "voorman" OWNER TO "postgres";


COMMENT ON SCHEMA "voorman" IS 'Voorman (foreman) specific tables - timesheets, entries, workers';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."app_role" AS ENUM (
    'ADMIN',
    'OFFICE',
    'FOREMAN',
    'CLIENT'
);


ALTER TYPE "public"."app_role" OWNER TO "postgres";


CREATE TYPE "public"."day_of_week" AS ENUM (
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY'
);


ALTER TYPE "public"."day_of_week" OWNER TO "postgres";


CREATE TYPE "public"."function_code" AS ENUM (
    'VOORMAN',
    'MACHINIST',
    'GRONDWERKER',
    'STRATENMAKER',
    'TIMMERMAN',
    'METSELAAR',
    'LOODGIETER',
    'ELECTRICIEN',
    'SCHILDER',
    'STUKADOOR',
    'TEGELZETTER',
    'MONTEUR',
    'HULPKRACHT',
    'KRAANMACHINIST',
    'HEFTRUCK_CHAUFFEUR',
    'CHAUFFEUR'
);


ALTER TYPE "public"."function_code" OWNER TO "postgres";


CREATE TYPE "public"."machine_unit" AS ENUM (
    'HOUR',
    'DAY'
);


ALTER TYPE "public"."machine_unit" OWNER TO "postgres";


CREATE TYPE "public"."overtime_type" AS ENUM (
    'weekdag',
    'zaterdag',
    'zondag',
    'feestdag'
);


ALTER TYPE "public"."overtime_type" OWNER TO "postgres";


CREATE TYPE "public"."rate_scope" AS ENUM (
    'GLOBAL',
    'CLIENT',
    'PROJECT'
);


ALTER TYPE "public"."rate_scope" OWNER TO "postgres";


CREATE TYPE "public"."timesheet_status" AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'LOCKED'
);


ALTER TYPE "public"."timesheet_status" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "admin"."office_impersonate"("_email" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE v_id uuid;
BEGIN
  SELECT id INTO v_id FROM auth.users WHERE email ILIKE _email LIMIT 1;
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_id, 'role', 'authenticated')::text,
    true
  );
END $$;


ALTER FUNCTION "admin"."office_impersonate"("_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."clear_test_user"() RETURNS "void"
    LANGUAGE "sql"
    AS $$
  select set_config('request.jwt.claims', '', true);
$$;


ALTER FUNCTION "app"."clear_test_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."current_user_id"() RETURNS "uuid"
    LANGUAGE "sql" STABLE
    AS $$
  select coalesce(
    auth.uid(),
    nullif(current_setting('request.jwt.claims', true)::json->>'sub','')::uuid
  );
$$;


ALTER FUNCTION "app"."current_user_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."grant_role"("p_user" "uuid", "p_role" "text") RETURNS "void"
    LANGUAGE "sql"
    AS $$
  insert into public.user_roles(user_id, role)
  values (p_user, upper(p_role)::app_role)
  on conflict (user_id, role) do nothing;
$$;


ALTER FUNCTION "app"."grant_role"("p_user" "uuid", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."has_role"("p_user" "uuid", "p_role" "text") RETURNS boolean
    LANGUAGE "sql" STABLE
    AS $$
  select exists (
    select 1
    from public.user_roles r
    where r.user_id = p_user
      and r.role = upper(p_role)::app_role
  );
$$;


ALTER FUNCTION "app"."has_role"("p_user" "uuid", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."revoke_role"("p_user" "uuid", "p_role" "text") RETURNS "void"
    LANGUAGE "sql"
    AS $$
  delete from public.user_roles
  where user_id = p_user
    and role = upper(p_role)::app_role;
$$;


ALTER FUNCTION "app"."revoke_role"("p_user" "uuid", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "app"."set_test_user"("p_user" "uuid", "p_role" "text" DEFAULT 'authenticated'::"text") RETURNS "void"
    LANGUAGE "sql"
    AS $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user, 'role', p_role)::text,
    true  -- sessiebreed
  );
$$;


ALTER FUNCTION "app"."set_test_user"("p_user" "uuid", "p_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "kantoor"."calculate_btw"("subtotal" numeric, "percentage" numeric) RETURNS numeric
    LANGUAGE "plpgsql" IMMUTABLE
    AS $$
BEGIN
    RETURN ROUND(subtotal * (percentage / 100), 2);
END;
$$;


ALTER FUNCTION "kantoor"."calculate_btw"("subtotal" numeric, "percentage" numeric) OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."calculate_btw"("subtotal" numeric, "percentage" numeric) IS 'Calculate BTW (VAT) amount from subtotal and percentage';



CREATE OR REPLACE FUNCTION "kantoor"."calculate_entry_cost"("p_entry_id" "uuid") RETURNS TABLE("entry_id" "uuid", "staff_name" "text", "function_name" "text", "is_zzp" boolean, "hours" numeric, "hourly_rate" numeric, "regular_cost" numeric, "overtime_hours" numeric, "overtime_cost" numeric, "total_cost" numeric)
    LANGUAGE "plpgsql" STABLE
    AS $$
DECLARE
    v_entry RECORD;
    v_rate NUMERIC;
    v_overtime_total NUMERIC;
    v_overtime_hours_total NUMERIC;
BEGIN
    -- Get entry details
    SELECT
        te.id,
        s.full_name as staff_name,
        f.label as function_name,
        te.zzp,
        te.hours_decimal,
        te.function_id,
        t.location_id
    INTO v_entry
    FROM voorman.timesheet_entries te
    JOIN public.staff s ON te.staff_id = s.id
    JOIN public.functions f ON te.function_id = f.id
    JOIN voorman.timesheets t ON te.timesheet_id = t.id
    WHERE te.id = p_entry_id;

    -- Get the applicable rate based on ZZP status
    v_rate := kantoor.get_hourly_rate(
        v_entry.function_id,
        v_entry.zzp,
        'GLOBAL',
        NULL
    );

    -- Calculate overtime if exists
    SELECT
        COALESCE(SUM(oh.hours + (oh.minutes / 60.0)), 0),
        COALESCE(SUM((oh.hours + (oh.minutes / 60.0)) * v_rate * 1.25), 0)
    INTO v_overtime_hours_total, v_overtime_total
    FROM voorman.overtime_hours oh
    WHERE oh.timesheet_entry_id = p_entry_id;

    -- Return calculated costs
    RETURN QUERY
    SELECT
        v_entry.id,
        v_entry.staff_name,
        v_entry.function_name,
        v_entry.zzp,
        v_entry.hours_decimal,
        v_rate,
        v_entry.hours_decimal * v_rate as regular_cost,
        v_overtime_hours_total,
        v_overtime_total,
        (v_entry.hours_decimal * v_rate) + v_overtime_total as total_cost;
END;
$$;


ALTER FUNCTION "kantoor"."calculate_entry_cost"("p_entry_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."calculate_entry_cost"("p_entry_id" "uuid") IS 'Calculate the total cost of a timesheet entry including regular hours, overtime, and ZZP rates';



CREATE OR REPLACE FUNCTION "kantoor"."calculate_invoice_btw"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.subtotal, NEW.btw_percentage);
    NEW.total := NEW.subtotal + NEW.btw_amount;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "kantoor"."calculate_invoice_btw"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "kantoor"."calculate_statement_btw"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.total_costs, NEW.btw_percentage);
    NEW.total_including_btw := NEW.total_costs + NEW.btw_amount;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "kantoor"."calculate_statement_btw"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "kantoor"."calculate_work_order_btw"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.btw_amount := kantoor.calculate_btw(NEW.total_costs, NEW.btw_percentage);
    NEW.total_including_btw := NEW.total_costs + NEW.btw_amount;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "kantoor"."calculate_work_order_btw"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "kantoor"."client_user_has_access"("p_client_portal_user_id" "uuid", "p_client_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM kantoor.client_access
        WHERE client_portal_user_id = p_client_portal_user_id
        AND client_id = p_client_id
    );
END;
$$;


ALTER FUNCTION "kantoor"."client_user_has_access"("p_client_portal_user_id" "uuid", "p_client_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."client_user_has_access"("p_client_portal_user_id" "uuid", "p_client_id" "uuid") IS 'Check if client portal user has access to a specific client';



CREATE OR REPLACE FUNCTION "kantoor"."generate_invoice_number"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $_$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    invoice_num TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get next sequence number for this year
    SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number FROM '\d+$') AS INTEGER)), 0) + 1
    INTO sequence_num
    FROM kantoor.zzp_invoices
    WHERE invoice_number LIKE 'ZZP-' || year_part || '-%';

    -- Format: ZZP-2025-0001
    invoice_num := 'ZZP-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');

    RETURN invoice_num;
END;
$_$;


ALTER FUNCTION "kantoor"."generate_invoice_number"() OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."generate_invoice_number"() IS 'Generate next invoice number in format ZZP-YYYY-0001';



CREATE OR REPLACE FUNCTION "kantoor"."generate_work_order_number"() RETURNS "text"
    LANGUAGE "plpgsql"
    AS $_$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    wo_num TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get next sequence number for this year
    SELECT COALESCE(MAX(CAST(SUBSTRING(work_order_number FROM '\d+$') AS INTEGER)), 0) + 1
    INTO sequence_num
    FROM kantoor.work_orders
    WHERE work_order_number LIKE 'WO-' || year_part || '-%';

    -- Format: WO-2025-0001
    wo_num := 'WO-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');

    RETURN wo_num;
END;
$_$;


ALTER FUNCTION "kantoor"."generate_work_order_number"() OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."generate_work_order_number"() IS 'Generate next work order number in format WO-YYYY-0001';



CREATE OR REPLACE FUNCTION "kantoor"."get_client_portal_user_id"() RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN (
        SELECT id
        FROM kantoor.client_portal_users
        WHERE auth_user_id = auth.uid()
        LIMIT 1
    );
END;
$$;


ALTER FUNCTION "kantoor"."get_client_portal_user_id"() OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."get_client_portal_user_id"() IS 'Get client portal user ID from authenticated user';



CREATE OR REPLACE FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text" DEFAULT 'GLOBAL'::"text", "p_scope_id" "uuid" DEFAULT NULL::"uuid") RETURNS numeric
    LANGUAGE "plpgsql" STABLE
    AS $$
DECLARE
    v_rate NUMERIC;
BEGIN
    -- Try to find rate with specific scope first (PROJECT > CLIENT > GLOBAL)
    IF p_scope_id IS NOT NULL THEN
        -- Try PROJECT scope
        SELECT rate_hour INTO v_rate
        FROM kantoor.rate_cards
        WHERE function_id = p_function_id
          AND is_zzp_rate = p_is_zzp
          AND scope = 'PROJECT'
          AND scope_id = p_scope_id
          AND (valid_from IS NULL OR valid_from <= CURRENT_DATE)
          AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
        ORDER BY valid_from DESC NULLS LAST
        LIMIT 1;

        IF v_rate IS NOT NULL THEN
            RETURN v_rate;
        END IF;

        -- Try CLIENT scope (get client_id from project)
        SELECT rate_hour INTO v_rate
        FROM kantoor.rate_cards rc
        JOIN public.projects p ON rc.scope_id = p.client_id
        WHERE rc.function_id = p_function_id
          AND rc.is_zzp_rate = p_is_zzp
          AND rc.scope = 'CLIENT'
          AND p.id = p_scope_id
          AND (rc.valid_from IS NULL OR rc.valid_from <= CURRENT_DATE)
          AND (rc.valid_until IS NULL OR rc.valid_until >= CURRENT_DATE)
        ORDER BY rc.valid_from DESC NULLS LAST
        LIMIT 1;

        IF v_rate IS NOT NULL THEN
            RETURN v_rate;
        END IF;
    END IF;

    -- Fall back to GLOBAL rate
    SELECT rate_hour INTO v_rate
    FROM kantoor.rate_cards
    WHERE function_id = p_function_id
      AND is_zzp_rate = p_is_zzp
      AND scope = 'GLOBAL'
      AND (valid_from IS NULL OR valid_from <= CURRENT_DATE)
      AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
    ORDER BY valid_from DESC NULLS LAST
    LIMIT 1;

    -- Return rate or 0 if not found
    RETURN COALESCE(v_rate, 0);
END;
$$;


ALTER FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") IS 'Get the applicable hourly rate for a function and ZZP status.
Follows hierarchy: PROJECT > CLIENT > GLOBAL.
Returns current valid rate or 0 if none found.';



CREATE OR REPLACE FUNCTION "kantoor"."get_project_costs"("p_project_id" "uuid", "p_start_date" "date", "p_end_date" "date") RETURNS TABLE("project_name" "text", "total_hours" numeric, "regular_hours" numeric, "zzp_hours" numeric, "regular_cost" numeric, "zzp_cost" numeric, "machine_cost" numeric, "total_cost" numeric)
    LANGUAGE "plpgsql" STABLE
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.name,
        SUM(te.hours_decimal),
        SUM(CASE WHEN te.zzp = false THEN te.hours_decimal ELSE 0 END),
        SUM(CASE WHEN te.zzp = true THEN te.hours_decimal ELSE 0 END),
        SUM(CASE
            WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
            ELSE 0
        END),
        SUM(CASE
            WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
            ELSE 0
        END),
        COALESCE(SUM(
            CASE
                WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
                WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
                ELSE 0
            END
        ), 0),
        SUM(CASE
            WHEN te.zzp = false THEN te.hours_decimal * rc.rate_hour
            WHEN te.zzp = true THEN te.hours_decimal * rc_zzp.rate_hour
            ELSE 0
        END) + COALESCE(SUM(
            CASE
                WHEN mu.qty_hours > 0 THEN mu.qty_hours * mc.rate_hour
                WHEN mu.qty_days > 0 THEN mu.qty_days * mc.rate_day
                ELSE 0
            END
        ), 0)
    FROM public.projects p
    JOIN public.locations l ON p.id = l.project_id
    JOIN voorman.timesheets t ON l.id = t.location_id
    JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
    LEFT JOIN kantoor.rate_cards rc ON te.function_id = rc.function_id
        AND rc.is_zzp_rate = false
        AND rc.scope = 'GLOBAL'
    LEFT JOIN kantoor.rate_cards rc_zzp ON te.function_id = rc_zzp.function_id
        AND rc_zzp.is_zzp_rate = true
        AND rc_zzp.scope = 'GLOBAL'
    LEFT JOIN voorman.machine_usage mu ON t.id = mu.timesheet_id
    LEFT JOIN kantoor.rate_cards mc ON mu.machine_id = mc.machine_id
        AND mc.scope = 'GLOBAL'
    WHERE p.id = p_project_id
        AND t.date BETWEEN p_start_date AND p_end_date
        AND t.status = 'SUBMITTED'
    GROUP BY p.name;
END;
$$;


ALTER FUNCTION "kantoor"."get_project_costs"("p_project_id" "uuid", "p_start_date" "date", "p_end_date" "date") OWNER TO "postgres";


COMMENT ON FUNCTION "kantoor"."get_project_costs"("p_project_id" "uuid", "p_start_date" "date", "p_end_date" "date") IS 'Get total costs for a project in a date range with ZZP breakdown';



CREATE OR REPLACE FUNCTION "kantoor"."set_work_order_expiry"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- When status changes to SENT, set expiry_date to 14 days from sent_at
    IF NEW.status = 'SENT' AND (OLD.status IS NULL OR OLD.status != 'SENT') THEN
        NEW.sent_at := NOW();
        IF NEW.expiry_date IS NULL THEN
            NEW.expiry_date := (NOW() + INTERVAL '14 days')::DATE;
        END IF;
    END IF;

    -- When approved, set approved_at
    IF NEW.status = 'APPROVED' AND (OLD.status IS NULL OR OLD.status != 'APPROVED') THEN
        NEW.approved_at := NOW();
    END IF;

    -- When rejected, set rejected_at
    IF NEW.status = 'REJECTED' AND (OLD.status IS NULL OR OLD.status != 'REJECTED') THEN
        NEW.rejected_at := NOW();
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "kantoor"."set_work_order_expiry"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_access_schema"("schema_name" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    CASE schema_name
        WHEN 'voorman' THEN
            -- All authenticated users can access voorman schema
            RETURN auth.uid() IS NOT NULL;
        WHEN 'kantoor' THEN
            -- Only OFFICE and ADMIN can access kantoor schema
            RETURN public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN');
        WHEN 'public' THEN
            -- Everyone can access public (master data)
            RETURN true;
        ELSE
            RETURN false;
    END CASE;
END;
$$;


ALTER FUNCTION "public"."can_access_schema"("schema_name" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."can_access_schema"("schema_name" "text") IS 'Check if current user has access to specified schema';



CREATE OR REPLACE FUNCTION "public"."drop_table_or_view"("schema_name" "text", "object_name" "text") RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Drop table if exists
    EXECUTE format('DROP TABLE IF EXISTS %I.%I CASCADE', schema_name, object_name);
    -- Drop view if exists
    EXECUTE format('DROP VIEW IF EXISTS %I.%I CASCADE', schema_name, object_name);
END;
$$;


ALTER FUNCTION "public"."drop_table_or_view"("schema_name" "text", "object_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_work_order_number"() RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'kantoor'
    AS $$
BEGIN
    -- Call the actual function in kantoor schema
    RETURN kantoor.generate_work_order_number();
END;
$$;


ALTER FUNCTION "public"."generate_work_order_number"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."generate_work_order_number"() IS 'Public wrapper for kantoor.generate_work_order_number() - allows RPC calls from frontend';



CREATE OR REPLACE FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text" DEFAULT 'GLOBAL'::"text", "p_scope_id" "uuid" DEFAULT NULL::"uuid") RETURNS numeric
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    AS $$
BEGIN
    -- Call the kantoor schema function
    RETURN kantoor.get_hourly_rate(p_function_id, p_is_zzp, p_scope, p_scope_id);
END;
$$;


ALTER FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") IS 'Public wrapper for kantoor.get_hourly_rate.
Get the applicable hourly rate for a function and ZZP status.
Follows hierarchy: PROJECT > CLIENT > GLOBAL.
Returns current valid rate or 0 if none found.';



CREATE OR REPLACE FUNCTION "public"."get_my_staff_id"() RETURNS "uuid"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    AS $$
DECLARE
    staff_uuid UUID;
BEGIN
    -- Get staff_id for current user
    SELECT id INTO staff_uuid
    FROM public.staff
    WHERE user_id = auth.uid()
    AND active = true
    LIMIT 1;

    -- Return NULL if not found (don't raise exception)
    RETURN staff_uuid;
END;
$$;


ALTER FUNCTION "public"."get_my_staff_id"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_my_staff_id"() IS 'Returns staff ID for current authenticated user, NULL if not found';



CREATE OR REPLACE FUNCTION "public"."get_user_roles"("_user_id" "uuid") RETURNS SETOF "public"."app_role"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id;
$$;


ALTER FUNCTION "public"."get_user_roles"("_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth'
    AS $$
DECLARE
  v_staff_id uuid;
BEGIN
  -- Log the attempt
  RAISE NOTICE 'Creating profile for user: % (%)', NEW.id, NEW.email;

  -- Step 1: Create profile
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', profiles.full_name),
    email = NEW.email,
    phone = COALESCE(NEW.raw_user_meta_data->>'phone', profiles.phone);

  RAISE NOTICE 'Profile created/updated for user: %', NEW.id;

  -- Step 2: Create default user_role as FOREMAN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'FOREMAN')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE 'User role created for user: %', NEW.id;

  -- Step 3: Try to auto-link to staff record if email matches
  UPDATE public.staff
  SET user_id = NEW.id
  WHERE LOWER(email) = LOWER(NEW.email)
    AND user_id IS NULL
    AND active = TRUE
  RETURNING id INTO v_staff_id;

  IF v_staff_id IS NOT NULL THEN
    RAISE NOTICE 'Auto-linked staff record % to user %', v_staff_id, NEW.id;
  ELSE
    RAISE NOTICE 'No staff record found for email: %', NEW.email;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the registration
  RAISE WARNING 'Error in handle_new_user for %: %', NEW.email, SQLERRM;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."handle_new_user"() IS 'Auto-creates profile, user_role, and links staff record when new user registers';



CREATE OR REPLACE FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email ILIKE _email LIMIT 1;
  RETURN public.has_role(v_user_id, _role);
END;
$$;


ALTER FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = _user_id
      AND ur.role    = _role
  );
END;
$$;


ALTER FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") IS 'Check if user has specific role';



CREATE OR REPLACE FUNCTION "public"."is_admin_or_office"("uid" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = uid
      AND ur.role IN ('ADMIN','OFFICE')
  );
$$;


ALTER FUNCTION "public"."is_admin_or_office"("uid" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."link_staff_to_user"("staff_email" "text", "auth_user_email" "text") RETURNS TABLE("success" boolean, "message" "text", "staff_id" "uuid", "user_id" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_staff_id UUID;
  v_user_id UUID;
BEGIN
  -- Find staff record
  SELECT id INTO v_staff_id
  FROM staff
  WHERE LOWER(email) = LOWER(staff_email)
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Staff record not found', NULL::UUID, NULL::UUID;
    RETURN;
  END IF;

  -- Find auth user
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(auth_user_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Auth user not found', v_staff_id, NULL::UUID;
    RETURN;
  END IF;

  -- Link them
  UPDATE staff
  SET user_id = v_user_id
  WHERE id = v_staff_id;

  RETURN QUERY SELECT TRUE, 'Successfully linked', v_staff_id, v_user_id;
END;
$$;


ALTER FUNCTION "public"."link_staff_to_user"("staff_email" "text", "auth_user_email" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."lock_timesheet"("_timesheet_id" "uuid", "_locked" boolean) RETURNS TABLE("id" "uuid", "status" "public"."timesheet_status", "updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_target public.timesheet_status;
BEGIN
  IF NOT (public.has_role(auth.uid(),'ADMIN') OR public.has_role(auth.uid(),'OFFICE')) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;

  v_target := CASE WHEN _locked THEN 'LOCKED' ELSE 'SUBMITTED' END;

  UPDATE public.timesheets
  SET status = v_target, updated_at = now()
  WHERE id = _timesheet_id
  RETURNING id, status, updated_at
  INTO id, status, updated_at;

  IF id IS NULL THEN
    RAISE EXCEPTION 'timesheet not found';
  END IF;

  RETURN NEXT;
END;
$$;


ALTER FUNCTION "public"."lock_timesheet"("_timesheet_id" "uuid", "_locked" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_timestamp_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."set_timestamp_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_timesheet"("_timesheet_id" "uuid") RETURNS TABLE("id" "uuid", "status" "public"."timesheet_status", "updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_staff UUID;
  v_status public.timesheet_status;
BEGIN
  -- vereiste rol
  IF NOT public.has_role(auth.uid(), 'FOREMAN') THEN
    RAISE EXCEPTION 'not allowed';
  END IF;

  -- bepaal eigen staff-id
  SELECT public.get_my_staff_id() INTO v_staff;
  IF v_staff IS NULL THEN
    RAISE EXCEPTION 'no staff linked to user';
  END IF;

  -- controle: eigenaar en status niet LOCKED
  SELECT status INTO v_status
  FROM public.timesheets
  WHERE id = _timesheet_id AND foreman_id = v_staff;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'timesheet not found or not owned by user';
  END IF;

  IF v_status = 'LOCKED' THEN
    RAISE EXCEPTION 'locked timesheet cannot be submitted';
  END IF;

  -- update -> SUBMITTED
  UPDATE public.timesheets
  SET status = 'SUBMITTED', updated_at = now()
  WHERE id = _timesheet_id
  RETURNING id, status, updated_at
  INTO id, status, updated_at;

  RETURN NEXT;
END;
$$;


ALTER FUNCTION "public"."submit_timesheet"("_timesheet_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."timesheet_entries_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    DELETE FROM voorman.timesheet_entries
    WHERE id = OLD.id;

    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."timesheet_entries_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."timesheet_entries_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    v_result record;
BEGIN
    INSERT INTO voorman.timesheet_entries (
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp
    ) VALUES (
        COALESCE(NEW.id, gen_random_uuid()),
        NEW.timesheet_id,
        NEW.staff_id,
        NEW.function_id,
        NEW.hours_decimal,
        COALESCE(NEW.break_minutes, 0),
        COALESCE(NEW.overtime_enabled, false),
        NEW.overtime_day,
        NEW.overtime_hours,
        NEW.notes,
        COALESCE(NEW.zzp, false)
    )
    RETURNING
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp,
        created_at,
        updated_at
    INTO v_result;

    -- Map result to NEW record matching view structure
    NEW.id := v_result.id;
    NEW.timesheet_id := v_result.timesheet_id;
    NEW.staff_id := v_result.staff_id;
    NEW.function_id := v_result.function_id;
    NEW.hours_decimal := v_result.hours_decimal;
    NEW.break_minutes := v_result.break_minutes;
    NEW.overtime_enabled := v_result.overtime_enabled;
    NEW.overtime_day := v_result.overtime_day;
    NEW.overtime_hours := v_result.overtime_hours;
    NEW.notes := v_result.notes;
    NEW.zzp := v_result.zzp;
    NEW.created_at := v_result.created_at;
    NEW.updated_at := v_result.updated_at;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."timesheet_entries_insert"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."timesheet_entries_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    v_result record;
BEGIN
    UPDATE voorman.timesheet_entries
    SET
        timesheet_id = NEW.timesheet_id,
        staff_id = NEW.staff_id,
        function_id = NEW.function_id,
        hours_decimal = NEW.hours_decimal,
        break_minutes = NEW.break_minutes,
        overtime_enabled = NEW.overtime_enabled,
        overtime_day = NEW.overtime_day,
        overtime_hours = NEW.overtime_hours,
        notes = NEW.notes,
        zzp = NEW.zzp,
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp,
        created_at,
        updated_at
    INTO v_result;

    -- Map result to NEW record matching view structure
    NEW.id := v_result.id;
    NEW.timesheet_id := v_result.timesheet_id;
    NEW.staff_id := v_result.staff_id;
    NEW.function_id := v_result.function_id;
    NEW.hours_decimal := v_result.hours_decimal;
    NEW.break_minutes := v_result.break_minutes;
    NEW.overtime_enabled := v_result.overtime_enabled;
    NEW.overtime_day := v_result.overtime_day;
    NEW.overtime_hours := v_result.overtime_hours;
    NEW.notes := v_result.notes;
    NEW.zzp := v_result.zzp;
    NEW.created_at := v_result.created_at;
    NEW.updated_at := v_result.updated_at;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."timesheet_entries_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."timesheets_set_foreman"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NEW.foreman_id IS NULL THEN
    NEW.foreman_id := public.get_my_staff_id();
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."timesheets_set_foreman"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_pdf_configuration_timestamp"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    NEW.updated_at = NOW();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_pdf_configuration_timestamp"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_saved_emails_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_saved_emails_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_timesheets_view"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Update the underlying voorman.timesheets table
    UPDATE voorman.timesheets
    SET
        date = NEW.date,
        foreman_id = NEW.foreman_id,
        location_id = NEW.location_id,
        status = NEW.status,
        notes = NEW.notes,
        submitted_at = NEW.submitted_at,
        updated_at = NOW()
    WHERE id = NEW.id;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_timesheets_view"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."update_timesheets_view"() IS 'Trigger function to make public.timesheets view updatable by office users';



CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END; $$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."v_zzp_invoices_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    DELETE FROM kantoor.zzp_invoices
    WHERE id = OLD.id;

    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."v_zzp_invoices_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."v_zzp_invoices_insert"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    INSERT INTO kantoor.zzp_invoices (
        staff_id,
        invoice_number,
        invoice_date,
        due_date,
        period_start,
        period_end,
        subtotal,
        btw_percentage,
        btw_amount,
        total,
        status,
        payment_date,
        payment_method,
        payment_reference,
        line_items,
        notes,
        internal_notes,
        attachments,
        staff_snapshot,
        created_by,
        approved_by,
        approved_at,
        sent_at
    ) VALUES (
        NEW.staff_id,
        NEW.invoice_number,
        NEW.invoice_date,
        NEW.due_date,
        NEW.period_start,
        NEW.period_end,
        NEW.subtotal,
        NEW.btw_percentage,
        NEW.btw_amount,
        NEW.total,
        NEW.status,
        NEW.payment_date,
        NEW.payment_method,
        NEW.payment_reference,
        NEW.line_items,
        NEW.notes,
        NEW.internal_notes,
        NEW.attachments,
        NEW.staff_snapshot,
        NEW.created_by,
        NEW.approved_by,
        NEW.approved_at,
        NEW.sent_at
    )
    RETURNING * INTO NEW;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."v_zzp_invoices_insert"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."v_zzp_invoices_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    UPDATE kantoor.zzp_invoices
    SET
        staff_id = NEW.staff_id,
        invoice_number = NEW.invoice_number,
        invoice_date = NEW.invoice_date,
        due_date = NEW.due_date,
        period_start = NEW.period_start,
        period_end = NEW.period_end,
        subtotal = NEW.subtotal,
        btw_percentage = NEW.btw_percentage,
        btw_amount = NEW.btw_amount,
        total = NEW.total,
        status = NEW.status,
        payment_date = NEW.payment_date,
        payment_method = NEW.payment_method,
        payment_reference = NEW.payment_reference,
        line_items = NEW.line_items,
        notes = NEW.notes,
        internal_notes = NEW.internal_notes,
        attachments = NEW.attachments,
        staff_snapshot = NEW.staff_snapshot,
        approved_by = NEW.approved_by,
        approved_at = NEW.approved_at,
        sent_at = NEW.sent_at,
        updated_at = NOW()
    WHERE id = OLD.id;

    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."v_zzp_invoices_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."weekly_statement_lines_delete_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    DELETE FROM kantoor.weekly_statement_lines WHERE id = OLD.id;
    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."weekly_statement_lines_delete_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."weekly_statement_lines_insert_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    INSERT INTO kantoor.weekly_statement_lines (
        statement_id, timesheet_id, description, date,
        staff_name, function_name, hours, overtime_hours,
        hourly_rate, staff_cost, machine_cost, overtime_cost, line_total
    )
    VALUES (
        NEW.statement_id, NEW.timesheet_id, NEW.description, NEW.date,
        NEW.staff_name, NEW.function_name, NEW.hours, NEW.overtime_hours,
        NEW.hourly_rate, NEW.staff_cost, NEW.machine_cost, NEW.overtime_cost, NEW.line_total
    )
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."weekly_statement_lines_insert_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."weekly_statements_delete_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    DELETE FROM kantoor.weekly_statements WHERE id = OLD.id;
    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."weekly_statements_delete_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."weekly_statements_insert_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    INSERT INTO kantoor.weekly_statements (
        project_id, week_number, year, week_start, week_end,
        status, total_hours, total_staff_costs, total_machine_costs,
        total_overtime_costs, total_costs, btw_percentage,
        payment_date, payment_reference, notes, internal_notes,
        attachments, created_by, approved_by, approved_at
    )
    VALUES (
        NEW.project_id, NEW.week_number, NEW.year, NEW.week_start, NEW.week_end,
        NEW.status, NEW.total_hours, NEW.total_staff_costs, NEW.total_machine_costs,
        NEW.total_overtime_costs, NEW.total_costs, NEW.btw_percentage,
        NEW.payment_date, NEW.payment_reference, NEW.notes, NEW.internal_notes,
        NEW.attachments, NEW.created_by, NEW.approved_by, NEW.approved_at
    )
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."weekly_statements_insert_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."weekly_statements_update_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    UPDATE kantoor.weekly_statements
    SET
        project_id = NEW.project_id,
        week_number = NEW.week_number,
        year = NEW.year,
        week_start = NEW.week_start,
        week_end = NEW.week_end,
        status = NEW.status,
        total_hours = NEW.total_hours,
        total_staff_costs = NEW.total_staff_costs,
        total_machine_costs = NEW.total_machine_costs,
        total_overtime_costs = NEW.total_overtime_costs,
        total_costs = NEW.total_costs,
        btw_percentage = NEW.btw_percentage,
        payment_date = NEW.payment_date,
        payment_reference = NEW.payment_reference,
        notes = NEW.notes,
        internal_notes = NEW.internal_notes,
        attachments = NEW.attachments,
        approved_by = NEW.approved_by,
        approved_at = NEW.approved_at,
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING * INTO NEW;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."weekly_statements_update_trigger"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."work_orders_insert_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  inserted_id UUID;
BEGIN
  INSERT INTO kantoor.work_orders (
    weekly_statement_id,
    work_order_number,
    project_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    status,
    created_by
  )
  VALUES (
    NEW.weekly_statement_id,
    NEW.work_order_number,
    NEW.project_id,
    NEW.client_id,
    NEW.total_costs,
    NEW.btw_percentage,
    NEW.btw_amount,
    NEW.total_including_btw,
    COALESCE(NEW.status, 'DRAFT'),
    auth.uid()
  )
  RETURNING id INTO inserted_id;

  -- Return the inserted row with ONLY the columns that exist in the view
  SELECT
    id,
    work_order_number,
    status,
    weekly_statement_id,
    project_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    sent_at,
    expiry_date,
    approved_at,
    rejected_at,
    rejection_reason,
    signature_url,
    signature_metadata,
    approved_by_client_user_id,
    created_at,
    updated_at,
    created_by
  INTO NEW
  FROM kantoor.work_orders
  WHERE id = inserted_id;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."work_orders_insert_trigger"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."work_orders_insert_trigger"() IS 'INSTEAD OF INSERT trigger for public.work_orders view - returns only view columns';



CREATE OR REPLACE FUNCTION "public"."work_orders_update_trigger"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  -- Update the underlying table
  UPDATE kantoor.work_orders
  SET
    status = NEW.status,
    sent_at = NEW.sent_at,
    expiry_date = NEW.expiry_date,
    approved_at = NEW.approved_at,
    rejected_at = NEW.rejected_at,
    rejection_reason = NEW.rejection_reason,
    signature_url = NEW.signature_url,
    signature_metadata = NEW.signature_metadata,
    approved_by_client_user_id = NEW.approved_by_client_user_id,
    updated_at = NOW()
  WHERE id = OLD.id;

  -- Return the updated row with ONLY the columns that exist in the view
  SELECT
    id,
    work_order_number,
    status,
    weekly_statement_id,
    project_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    sent_at,
    expiry_date,
    approved_at,
    rejected_at,
    rejection_reason,
    signature_url,
    signature_metadata,
    approved_by_client_user_id,
    created_at,
    updated_at,
    created_by
  INTO NEW
  FROM kantoor.work_orders
  WHERE id = OLD.id;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."work_orders_update_trigger"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."work_orders_update_trigger"() IS 'INSTEAD OF UPDATE trigger for public.work_orders view - returns only view columns';



CREATE OR REPLACE VIEW "admin"."v_rls" AS
 SELECT "schemaname",
    "tablename",
    "policyname",
    "cmd",
    "roles",
    "qual",
    "with_check"
   FROM "pg_policies"
  WHERE ("schemaname" <> ALL (ARRAY['pg_catalog'::"name", 'information_schema'::"name"]));


ALTER VIEW "admin"."v_rls" OWNER TO "postgres";


CREATE OR REPLACE VIEW "admin"."v_tables" AS
 SELECT "n"."nspname" AS "schema",
    "c"."relname" AS "table",
    "c"."relrowsecurity" AS "rls_enabled",
    "c"."relforcerowsecurity" AS "rls_force"
   FROM ("pg_class" "c"
     JOIN "pg_namespace" "n" ON (("n"."oid" = "c"."relnamespace")))
  WHERE (("c"."relkind" = 'r'::"char") AND ("n"."nspname" <> ALL (ARRAY['pg_catalog'::"name", 'information_schema'::"name"])));


ALTER VIEW "admin"."v_tables" OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "kantoor"."client_access" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "client_portal_user_id" "uuid" NOT NULL,
    "client_id" "uuid" NOT NULL,
    "can_approve" boolean DEFAULT true,
    "can_reject" boolean DEFAULT true,
    "can_view_history" boolean DEFAULT true,
    "granted_at" timestamp with time zone DEFAULT "now"(),
    "granted_by" "uuid"
);


ALTER TABLE "kantoor"."client_access" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."client_access" IS 'Links client portal users to the clients they can access';



CREATE TABLE IF NOT EXISTS "kantoor"."client_approvals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "work_order_id" "uuid" NOT NULL,
    "client_portal_user_id" "uuid" NOT NULL,
    "action" "text" NOT NULL,
    "notes" "text",
    "signature_url" "text",
    "ip_address" "inet",
    "user_agent" "text",
    "browser_info" "jsonb",
    "device_info" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "client_approvals_action_check" CHECK (("action" = ANY (ARRAY['APPROVED'::"text", 'REJECTED'::"text", 'VIEWED'::"text", 'DOWNLOADED'::"text"])))
);


ALTER TABLE "kantoor"."client_approvals" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."client_approvals" IS 'Audit trail of all client approval actions';



COMMENT ON COLUMN "kantoor"."client_approvals"."action" IS 'APPROVED: client approved work order, REJECTED: client rejected, VIEWED: client viewed work order, DOWNLOADED: client downloaded PDF';



CREATE TABLE IF NOT EXISTS "kantoor"."client_portal_users" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "auth_user_id" "uuid",
    "email" "text" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "job_title" "text",
    "active" boolean DEFAULT true,
    "email_verified" boolean DEFAULT false,
    "last_login_at" timestamp with time zone,
    "password_reset_token" "text",
    "password_reset_expires_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "client_portal_users_email_format" CHECK (("email" ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::"text"))
);


ALTER TABLE "kantoor"."client_portal_users" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."client_portal_users" IS 'Client portal users for work order approval';



COMMENT ON COLUMN "kantoor"."client_portal_users"."auth_user_id" IS 'Links to Supabase auth.users table';



CREATE TABLE IF NOT EXISTS "kantoor"."rate_cards" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "scope" "text" DEFAULT 'GLOBAL'::"text",
    "scope_id" "uuid",
    "function_id" "uuid",
    "machine_id" "uuid",
    "rate_hour" numeric(10,2),
    "rate_day" numeric(10,2),
    "currency" "text" DEFAULT 'EUR'::"text",
    "valid_from" "date",
    "valid_until" "date",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "is_zzp_rate" boolean DEFAULT false,
    CONSTRAINT "rate_cards_scope_check" CHECK (("scope" = ANY (ARRAY['GLOBAL'::"text", 'CLIENT'::"text", 'PROJECT'::"text"])))
);


ALTER TABLE "kantoor"."rate_cards" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."rate_cards" IS 'Tariefkaarten - Hourly and daily rates for functions and machines';



COMMENT ON COLUMN "kantoor"."rate_cards"."scope" IS 'GLOBAL: applies to all, CLIENT: specific client, PROJECT: specific project';



COMMENT ON COLUMN "kantoor"."rate_cards"."is_zzp_rate" IS 'Indicates whether this is a ZZP (freelancer) rate (true) or regular employee rate (false). ZZP rates are typically higher.';



CREATE TABLE IF NOT EXISTS "kantoor"."saved_emails" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "email" "text" NOT NULL,
    "label" "text",
    "usage_count" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "saved_emails_email_format" CHECK (("email" ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::"text"))
);


ALTER TABLE "kantoor"."saved_emails" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."saved_emails" IS 'Saved email addresses for quick selection';



CREATE TABLE IF NOT EXISTS "public"."clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "kvk" "text",
    "billing_email" "text",
    "contact_phone" "text",
    "address" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "company_name" "text",
    "kvk_number" "text",
    "btw_number" "text",
    "website" "text",
    "street" "text",
    "house_number" "text",
    "postal_code" "text",
    "city" "text",
    "country" "text" DEFAULT 'Nederland'::"text",
    "payment_terms_days" integer DEFAULT 30,
    "default_btw_percentage" numeric(5,2) DEFAULT 21.00,
    "notes" "text",
    "contact_person" "text"
);


ALTER TABLE "public"."clients" OWNER TO "postgres";


COMMENT ON TABLE "public"."clients" IS 'Klanten - Client companies and organizations';



COMMENT ON COLUMN "public"."clients"."kvk_number" IS 'KVK (Chamber of Commerce) registration number';



COMMENT ON COLUMN "public"."clients"."btw_number" IS 'BTW (VAT) number for invoicing';



CREATE TABLE IF NOT EXISTS "public"."functions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "public"."function_code" NOT NULL,
    "label" "text" NOT NULL,
    "description" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "code_temp" "text",
    "is_active" boolean DEFAULT true,
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."functions" OWNER TO "postgres";


COMMENT ON TABLE "public"."functions" IS 'Lijst van functies/rollen voor personeel en tarieven';



COMMENT ON COLUMN "public"."functions"."code" IS 'Unieke code voor functie (bijv. TIMMERMAN, METSELAAR)';



COMMENT ON COLUMN "public"."functions"."label" IS 'Weergavenaam voor functie';



COMMENT ON COLUMN "public"."functions"."is_active" IS 'Geeft aan of functie nog actief gebruikt wordt';



CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "client_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "code" "text" NOT NULL,
    "description" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


COMMENT ON TABLE "public"."projects" IS 'RLS: SELECT=all authenticated, INSERT=all authenticated (for testing), UPDATE=OFFICE/ADMIN, DELETE=ADMIN';



CREATE OR REPLACE VIEW "kantoor"."v_current_rates" AS
 SELECT "rc"."id",
    "rc"."scope",
    "rc"."scope_id",
    "f"."label" AS "function_name",
    "f"."id" AS "function_id",
    "rc"."is_zzp_rate",
    "rc"."rate_hour",
    "rc"."rate_day",
    "rc"."currency",
    "rc"."valid_from",
    "rc"."valid_until",
        CASE
            WHEN ("rc"."scope" = 'GLOBAL'::"text") THEN 'Global Rate'::"text"
            WHEN ("rc"."scope" = 'CLIENT'::"text") THEN "c"."name"
            WHEN ("rc"."scope" = 'PROJECT'::"text") THEN "p"."name"
            ELSE NULL::"text"
        END AS "scope_name"
   FROM ((("kantoor"."rate_cards" "rc"
     JOIN "public"."functions" "f" ON (("rc"."function_id" = "f"."id")))
     LEFT JOIN "public"."clients" "c" ON ((("rc"."scope" = 'CLIENT'::"text") AND ("rc"."scope_id" = "c"."id"))))
     LEFT JOIN "public"."projects" "p" ON ((("rc"."scope" = 'PROJECT'::"text") AND ("rc"."scope_id" = "p"."id"))))
  WHERE ((("rc"."valid_from" IS NULL) OR ("rc"."valid_from" <= CURRENT_DATE)) AND (("rc"."valid_until" IS NULL) OR ("rc"."valid_until" >= CURRENT_DATE)))
  ORDER BY "f"."label", "rc"."is_zzp_rate",
        CASE "rc"."scope"
            WHEN 'PROJECT'::"text" THEN 1
            WHEN 'CLIENT'::"text" THEN 2
            WHEN 'GLOBAL'::"text" THEN 3
            ELSE NULL::integer
        END;


ALTER VIEW "kantoor"."v_current_rates" OWNER TO "postgres";


COMMENT ON VIEW "kantoor"."v_current_rates" IS 'Shows all currently valid rates with function names and scope information';



CREATE TABLE IF NOT EXISTS "public"."locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "address" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."locations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "voorman"."machine_usage" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "timesheet_entry_id" "uuid",
    "machine_id" "uuid" NOT NULL,
    "qty_hours" numeric(5,2) DEFAULT 0,
    "qty_days" numeric(5,2) DEFAULT 0,
    "notes" "text",
    "confirmed" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "machine_usage_qty_days_check" CHECK (("qty_days" >= (0)::numeric)),
    CONSTRAINT "machine_usage_qty_hours_check" CHECK (("qty_hours" >= (0)::numeric))
);


ALTER TABLE "voorman"."machine_usage" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."machine_usage" IS 'Machine and equipment usage per timesheet';



COMMENT ON COLUMN "voorman"."machine_usage"."timesheet_entry_id" IS 'Optional link to specific worker entry (timesheet_entry). If NULL, applies to entire timesheet.';



COMMENT ON COLUMN "voorman"."machine_usage"."confirmed" IS 'Confirmation status for billing and administration';



CREATE TABLE IF NOT EXISTS "voorman"."timesheet_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "function_id" "uuid" NOT NULL,
    "hours_decimal" numeric(5,2),
    "break_minutes" integer DEFAULT 0,
    "overtime_enabled" boolean DEFAULT false,
    "overtime_day" "text",
    "overtime_hours" numeric(5,2),
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "zzp" boolean DEFAULT false,
    CONSTRAINT "timesheet_entries_break_minutes_check" CHECK (("break_minutes" >= 0)),
    CONSTRAINT "timesheet_entries_hours_decimal_check" CHECK ((("hours_decimal" >= (0)::numeric) AND ("hours_decimal" <= (24)::numeric))),
    CONSTRAINT "timesheet_entries_overtime_day_check" CHECK (("overtime_day" = ANY (ARRAY['MONDAY'::"text", 'TUESDAY'::"text", 'WEDNESDAY'::"text", 'THURSDAY'::"text", 'FRIDAY'::"text", 'SATURDAY'::"text", 'SUNDAY'::"text"]))),
    CONSTRAINT "timesheet_entries_overtime_hours_check" CHECK (("overtime_hours" >= (0)::numeric))
);


ALTER TABLE "voorman"."timesheet_entries" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."timesheet_entries" IS 'Individual worker hours per timesheet';



COMMENT ON COLUMN "voorman"."timesheet_entries"."zzp" IS 'Snapshot of staff ZZP status at time of entry creation. Used for rate calculation and invoicing.';



CREATE TABLE IF NOT EXISTS "voorman"."timesheets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "date" "date" NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "notes" "text",
    "status" "text" DEFAULT 'DRAFT'::"text",
    "submitted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "timesheets_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SUBMITTED'::"text", 'LOCKED'::"text", 'APPROVED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "voorman"."timesheets" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."timesheets" IS 'Dagstaten - Daily timesheets submitted by foremen';



COMMENT ON COLUMN "voorman"."timesheets"."status" IS 'DRAFT: being edited, SUBMITTED: ready for office review, LOCKED: finalized by foreman, APPROVED: approved by office, REJECTED: rejected by office';



CREATE OR REPLACE VIEW "kantoor"."v_timesheet_costs" AS
 SELECT "t"."id" AS "timesheet_id",
    "t"."date",
    "t"."status",
    "l"."name" AS "location_name",
    "p"."name" AS "project_name",
    "c"."name" AS "client_name",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN ("te"."hours_decimal" * "rc"."rate_hour")
            ELSE (0)::numeric
        END) AS "regular_staff_cost",
    "sum"(
        CASE
            WHEN ("te"."zzp" = true) THEN ("te"."hours_decimal" * "rc_zzp"."rate_hour")
            ELSE (0)::numeric
        END) AS "zzp_staff_cost",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN ("te"."hours_decimal" * "rc"."rate_hour")
            WHEN ("te"."zzp" = true) THEN ("te"."hours_decimal" * "rc_zzp"."rate_hour")
            ELSE (0)::numeric
        END) AS "total_staff_cost",
    COALESCE("sum"(
        CASE
            WHEN ("mu"."qty_hours" > (0)::numeric) THEN ("mu"."qty_hours" * "mc"."rate_hour")
            WHEN ("mu"."qty_days" > (0)::numeric) THEN ("mu"."qty_days" * "mc"."rate_day")
            ELSE (0)::numeric
        END), (0)::numeric) AS "machine_cost",
    ("sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN ("te"."hours_decimal" * "rc"."rate_hour")
            WHEN ("te"."zzp" = true) THEN ("te"."hours_decimal" * "rc_zzp"."rate_hour")
            ELSE (0)::numeric
        END) + COALESCE("sum"(
        CASE
            WHEN ("mu"."qty_hours" > (0)::numeric) THEN ("mu"."qty_hours" * "mc"."rate_hour")
            WHEN ("mu"."qty_days" > (0)::numeric) THEN ("mu"."qty_days" * "mc"."rate_day")
            ELSE (0)::numeric
        END), (0)::numeric)) AS "total_cost"
   FROM (((((((("voorman"."timesheets" "t"
     JOIN "public"."locations" "l" ON (("t"."location_id" = "l"."id")))
     JOIN "public"."projects" "p" ON (("l"."project_id" = "p"."id")))
     JOIN "public"."clients" "c" ON (("p"."client_id" = "c"."id")))
     JOIN "voorman"."timesheet_entries" "te" ON (("t"."id" = "te"."timesheet_id")))
     LEFT JOIN "kantoor"."rate_cards" "rc" ON ((("te"."function_id" = "rc"."function_id") AND ("rc"."is_zzp_rate" = false) AND ("rc"."scope" = 'GLOBAL'::"text") AND (("rc"."valid_from" IS NULL) OR ("rc"."valid_from" <= "t"."date")) AND (("rc"."valid_until" IS NULL) OR ("rc"."valid_until" >= "t"."date")))))
     LEFT JOIN "kantoor"."rate_cards" "rc_zzp" ON ((("te"."function_id" = "rc_zzp"."function_id") AND ("rc_zzp"."is_zzp_rate" = true) AND ("rc_zzp"."scope" = 'GLOBAL'::"text") AND (("rc_zzp"."valid_from" IS NULL) OR ("rc_zzp"."valid_from" <= "t"."date")) AND (("rc_zzp"."valid_until" IS NULL) OR ("rc_zzp"."valid_until" >= "t"."date")))))
     LEFT JOIN "voorman"."machine_usage" "mu" ON (("t"."id" = "mu"."timesheet_id")))
     LEFT JOIN "kantoor"."rate_cards" "mc" ON ((("mu"."machine_id" = "mc"."machine_id") AND ("mc"."scope" = 'GLOBAL'::"text") AND (("mc"."valid_from" IS NULL) OR ("mc"."valid_from" <= "t"."date")) AND (("mc"."valid_until" IS NULL) OR ("mc"."valid_until" >= "t"."date")))))
  GROUP BY "t"."id", "t"."date", "t"."status", "l"."name", "p"."name", "c"."name"
  ORDER BY "t"."date" DESC;


ALTER VIEW "kantoor"."v_timesheet_costs" OWNER TO "postgres";


COMMENT ON VIEW "kantoor"."v_timesheet_costs" IS 'Cost breakdown per timesheet with separate ZZP and regular staff costs';



CREATE OR REPLACE VIEW "kantoor"."v_weekly_cost_summary" AS
 SELECT EXTRACT(year FROM "t"."date") AS "year",
    EXTRACT(week FROM "t"."date") AS "week_number",
    ("date_trunc"('week'::"text", ("t"."date")::timestamp with time zone))::"date" AS "week_start",
    "p"."id" AS "project_id",
    "p"."name" AS "project_name",
    "c"."name" AS "client_name",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN "te"."hours_decimal"
            ELSE (0)::numeric
        END) AS "regular_hours",
    "sum"(
        CASE
            WHEN ("te"."zzp" = true) THEN "te"."hours_decimal"
            ELSE (0)::numeric
        END) AS "zzp_hours",
    "sum"("te"."hours_decimal") AS "total_hours",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN ("te"."hours_decimal" * "rc"."rate_hour")
            ELSE (0)::numeric
        END) AS "regular_cost",
    "sum"(
        CASE
            WHEN ("te"."zzp" = true) THEN ("te"."hours_decimal" * "rc_zzp"."rate_hour")
            ELSE (0)::numeric
        END) AS "zzp_cost",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN ("te"."hours_decimal" * "rc"."rate_hour")
            WHEN ("te"."zzp" = true) THEN ("te"."hours_decimal" * "rc_zzp"."rate_hour")
            ELSE (0)::numeric
        END) AS "total_staff_cost"
   FROM (((((("voorman"."timesheets" "t"
     JOIN "public"."locations" "l" ON (("t"."location_id" = "l"."id")))
     JOIN "public"."projects" "p" ON (("l"."project_id" = "p"."id")))
     JOIN "public"."clients" "c" ON (("p"."client_id" = "c"."id")))
     JOIN "voorman"."timesheet_entries" "te" ON (("t"."id" = "te"."timesheet_id")))
     LEFT JOIN "kantoor"."rate_cards" "rc" ON ((("te"."function_id" = "rc"."function_id") AND ("rc"."is_zzp_rate" = false) AND ("rc"."scope" = 'GLOBAL'::"text"))))
     LEFT JOIN "kantoor"."rate_cards" "rc_zzp" ON ((("te"."function_id" = "rc_zzp"."function_id") AND ("rc_zzp"."is_zzp_rate" = true) AND ("rc_zzp"."scope" = 'GLOBAL'::"text"))))
  WHERE ("t"."status" = 'SUBMITTED'::"text")
  GROUP BY (EXTRACT(year FROM "t"."date")), (EXTRACT(week FROM "t"."date")), ("date_trunc"('week'::"text", ("t"."date")::timestamp with time zone)), "p"."id", "p"."name", "c"."name"
  ORDER BY (EXTRACT(year FROM "t"."date")) DESC, (EXTRACT(week FROM "t"."date")) DESC;


ALTER VIEW "kantoor"."v_weekly_cost_summary" OWNER TO "postgres";


COMMENT ON VIEW "kantoor"."v_weekly_cost_summary" IS 'Weekly cost summary grouped by project with ZZP vs regular breakdown';



CREATE OR REPLACE VIEW "kantoor"."v_zzp_hours_overview" AS
 SELECT "t"."id" AS "timesheet_id",
    "t"."date",
    EXTRACT(year FROM "t"."date") AS "year",
    EXTRACT(week FROM "t"."date") AS "week_number",
    "l"."name" AS "location_name",
    "p"."name" AS "project_name",
    "c"."name" AS "client_name",
    "count"(DISTINCT "te"."staff_id") AS "total_staff",
    "count"(DISTINCT
        CASE
            WHEN ("te"."zzp" = true) THEN "te"."staff_id"
            ELSE NULL::"uuid"
        END) AS "zzp_staff_count",
    "count"(DISTINCT
        CASE
            WHEN ("te"."zzp" = false) THEN "te"."staff_id"
            ELSE NULL::"uuid"
        END) AS "regular_staff_count",
    "sum"(
        CASE
            WHEN ("te"."zzp" = true) THEN "te"."hours_decimal"
            ELSE (0)::numeric
        END) AS "zzp_hours",
    "sum"(
        CASE
            WHEN ("te"."zzp" = false) THEN "te"."hours_decimal"
            ELSE (0)::numeric
        END) AS "regular_hours",
    "sum"("te"."hours_decimal") AS "total_hours",
    "round"((("sum"(
        CASE
            WHEN ("te"."zzp" = true) THEN "te"."hours_decimal"
            ELSE (0)::numeric
        END) / NULLIF("sum"("te"."hours_decimal"), (0)::numeric)) * (100)::numeric), 2) AS "zzp_percentage"
   FROM (((("voorman"."timesheets" "t"
     JOIN "public"."locations" "l" ON (("t"."location_id" = "l"."id")))
     JOIN "public"."projects" "p" ON (("l"."project_id" = "p"."id")))
     JOIN "public"."clients" "c" ON (("p"."client_id" = "c"."id")))
     JOIN "voorman"."timesheet_entries" "te" ON (("t"."id" = "te"."timesheet_id")))
  GROUP BY "t"."id", "t"."date", "l"."name", "p"."name", "c"."name"
  ORDER BY "t"."date" DESC;


ALTER VIEW "kantoor"."v_zzp_hours_overview" OWNER TO "postgres";


COMMENT ON VIEW "kantoor"."v_zzp_hours_overview" IS 'Overview of ZZP vs Regular hours per timesheet with breakdowns and percentages';



CREATE TABLE IF NOT EXISTS "kantoor"."weekly_statement_lines" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "statement_id" "uuid" NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "description" "text" NOT NULL,
    "date" "date" NOT NULL,
    "staff_name" "text",
    "function_name" "text",
    "hours" numeric(10,2) DEFAULT 0,
    "overtime_hours" numeric(10,2) DEFAULT 0,
    "hourly_rate" numeric(10,2),
    "staff_cost" numeric(12,2) DEFAULT 0,
    "machine_cost" numeric(12,2) DEFAULT 0,
    "overtime_cost" numeric(12,2) DEFAULT 0,
    "line_total" numeric(12,2) DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "kantoor"."weekly_statement_lines" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."weekly_statement_lines" IS 'Detail lines for weekly statements (breakdown per timesheet)';



CREATE TABLE IF NOT EXISTS "kantoor"."weekly_statements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid" NOT NULL,
    "week_number" integer NOT NULL,
    "year" integer NOT NULL,
    "week_start" "date" NOT NULL,
    "week_end" "date" NOT NULL,
    "status" "text" DEFAULT 'DRAFT'::"text",
    "total_hours" numeric(10,2) DEFAULT 0,
    "total_staff_costs" numeric(12,2) DEFAULT 0,
    "total_machine_costs" numeric(12,2) DEFAULT 0,
    "total_overtime_costs" numeric(12,2) DEFAULT 0,
    "total_costs" numeric(12,2) DEFAULT 0,
    "btw_percentage" numeric(5,2) DEFAULT 21.00,
    "btw_amount" numeric(12,2),
    "total_including_btw" numeric(12,2),
    "payment_date" "date",
    "payment_reference" "text",
    "notes" "text",
    "internal_notes" "text",
    "attachments" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    CONSTRAINT "valid_week_dates" CHECK (("week_end" > "week_start")),
    CONSTRAINT "weekly_statements_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'APPROVED'::"text", 'SENT'::"text", 'PAID'::"text"]))),
    CONSTRAINT "weekly_statements_week_number_check" CHECK ((("week_number" >= 1) AND ("week_number" <= 53))),
    CONSTRAINT "weekly_statements_year_check" CHECK ((("year" >= 2000) AND ("year" <= 2100)))
);


ALTER TABLE "kantoor"."weekly_statements" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."weekly_statements" IS 'Wekelijkse afrekenstaten per project';



COMMENT ON COLUMN "kantoor"."weekly_statements"."status" IS 'DRAFT: being prepared, APPROVED: ready to send, SENT: sent to client, PAID: payment received';



COMMENT ON COLUMN "kantoor"."weekly_statements"."total_costs" IS 'Total excluding BTW';



COMMENT ON COLUMN "kantoor"."weekly_statements"."total_including_btw" IS 'Total including BTW';



CREATE TABLE IF NOT EXISTS "kantoor"."work_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "weekly_statement_id" "uuid" NOT NULL,
    "work_order_number" "text" NOT NULL,
    "work_order_date" "date" DEFAULT CURRENT_DATE NOT NULL,
    "project_id" "uuid" NOT NULL,
    "client_id" "uuid",
    "status" "text" DEFAULT 'DRAFT'::"text",
    "total_hours" numeric(10,2) DEFAULT 0,
    "total_staff_costs" numeric(12,2) DEFAULT 0,
    "total_machine_costs" numeric(12,2) DEFAULT 0,
    "total_overtime_costs" numeric(12,2) DEFAULT 0,
    "total_costs" numeric(12,2) DEFAULT 0,
    "btw_percentage" numeric(5,2) DEFAULT 21.00,
    "btw_amount" numeric(12,2),
    "total_including_btw" numeric(12,2),
    "sent_at" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "rejected_at" timestamp with time zone,
    "expiry_date" "date",
    "approved_by_client_user_id" "uuid",
    "rejection_reason" "text",
    "rejection_notes" "text",
    "signature_url" "text",
    "signature_metadata" "jsonb",
    "notes" "text",
    "internal_notes" "text",
    "attachments" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "valid_expiry_date" CHECK ((("expiry_date" IS NULL) OR ("expiry_date" > "work_order_date"))),
    CONSTRAINT "work_orders_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SENT'::"text", 'APPROVED'::"text", 'REJECTED'::"text", 'EXPIRED'::"text"])))
);


ALTER TABLE "kantoor"."work_orders" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."work_orders" IS 'Opdrachtbonnen - Work orders sent to clients for approval before invoicing';



COMMENT ON COLUMN "kantoor"."work_orders"."status" IS 'DRAFT: being prepared, SENT: sent to client awaiting approval, APPROVED: client approved, REJECTED: client rejected, EXPIRED: approval deadline passed';



COMMENT ON COLUMN "kantoor"."work_orders"."expiry_date" IS 'Deadline for client approval (typically 14 days from sent_at)';



CREATE TABLE IF NOT EXISTS "kantoor"."zzp_invoices" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid" NOT NULL,
    "invoice_number" "text" NOT NULL,
    "invoice_date" "date" DEFAULT CURRENT_DATE NOT NULL,
    "due_date" "date",
    "period_start" "date" NOT NULL,
    "period_end" "date" NOT NULL,
    "subtotal" numeric(12,2) NOT NULL,
    "btw_percentage" numeric(5,2) DEFAULT 21.00,
    "btw_amount" numeric(12,2),
    "total" numeric(12,2) NOT NULL,
    "status" "text" DEFAULT 'DRAFT'::"text",
    "payment_date" "date",
    "payment_method" "text",
    "payment_reference" "text",
    "line_items" "jsonb" DEFAULT '[]'::"jsonb",
    "notes" "text",
    "internal_notes" "text",
    "attachments" "jsonb",
    "staff_snapshot" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    "approved_by" "uuid",
    "approved_at" timestamp with time zone,
    "sent_at" timestamp with time zone,
    CONSTRAINT "valid_due_date" CHECK ((("due_date" IS NULL) OR ("due_date" >= "invoice_date"))),
    CONSTRAINT "valid_payment_date" CHECK ((("payment_date" IS NULL) OR ("payment_date" >= "invoice_date"))),
    CONSTRAINT "valid_period" CHECK (("period_end" >= "period_start")),
    CONSTRAINT "zzp_invoices_btw_amount_check" CHECK (("btw_amount" >= (0)::numeric)),
    CONSTRAINT "zzp_invoices_btw_percentage_check" CHECK ((("btw_percentage" >= (0)::numeric) AND ("btw_percentage" <= (100)::numeric))),
    CONSTRAINT "zzp_invoices_payment_method_check" CHECK (("payment_method" = ANY (ARRAY['BANK_TRANSFER'::"text", 'CASH'::"text", 'CHECK'::"text", 'OTHER'::"text"]))),
    CONSTRAINT "zzp_invoices_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SENT'::"text", 'APPROVED'::"text", 'PAID'::"text", 'CANCELLED'::"text", 'DISPUTED'::"text"]))),
    CONSTRAINT "zzp_invoices_subtotal_check" CHECK (("subtotal" >= (0)::numeric)),
    CONSTRAINT "zzp_invoices_total_check" CHECK (("total" >= (0)::numeric))
);


ALTER TABLE "kantoor"."zzp_invoices" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."zzp_invoices" IS 'ZZP facturen - Invoices for self-employed workers';



COMMENT ON COLUMN "kantoor"."zzp_invoices"."status" IS 'DRAFT: being prepared, SENT: sent to worker, APPROVED: approved for payment, PAID: payment completed, CANCELLED: cancelled, DISPUTED: under dispute';



COMMENT ON COLUMN "kantoor"."zzp_invoices"."line_items" IS 'Array of invoice line items with description, quantity, rate, amount';



COMMENT ON COLUMN "kantoor"."zzp_invoices"."staff_snapshot" IS 'Snapshot of staff data (name, company, KVK, BTW, IBAN) at time of invoice creation';



CREATE TABLE IF NOT EXISTS "public"."Voorman" (
    "id" bigint NOT NULL,
    "Naam" "text",
    "Email" "text",
    "Wachtwoord" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."Voorman" OWNER TO "postgres";


ALTER TABLE "public"."Voorman" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."Voorman_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."client_access" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "client_portal_user_id" "uuid" NOT NULL,
    "client_id" "uuid" NOT NULL,
    "can_approve" boolean DEFAULT true,
    "can_reject" boolean DEFAULT true,
    "can_view_history" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."client_access" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."client_portal_users" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "auth_user_id" "uuid",
    "email" "text" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "job_title" "text",
    "active" boolean DEFAULT true,
    "email_verified" boolean DEFAULT false,
    "last_login_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "client_portal_users_email_format" CHECK (("email" ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::"text"))
);


ALTER TABLE "public"."client_portal_users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."foreman_locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "address" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."foreman_locations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."foreman_workers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."foreman_workers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."has_active_column" (
    "exists" boolean
);


ALTER TABLE "public"."has_active_column" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."machine_usage" WITH ("security_invoker"='false') AS
 SELECT "id",
    "timesheet_id",
    "timesheet_entry_id",
    "machine_id",
    "qty_hours",
    "qty_days",
    "notes",
    "confirmed",
    "created_at",
    "updated_at"
   FROM "voorman"."machine_usage" "mu";


ALTER VIEW "public"."machine_usage" OWNER TO "postgres";


COMMENT ON VIEW "public"."machine_usage" IS 'Public view of voorman.machine_usage with all columns including notes, timesheet_entry_id and confirmed';



CREATE TABLE IF NOT EXISTS "public"."machines" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "unit" "public"."machine_unit" DEFAULT 'HOUR'::"public"."machine_unit" NOT NULL,
    "license_plate" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."machines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "public"."app_role" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."me" AS
 SELECT "id",
    "full_name",
    "email",
    "phone",
    ARRAY( SELECT "ur"."role"
           FROM "public"."user_roles" "ur"
          WHERE ("ur"."user_id" = "p"."id")) AS "roles"
   FROM "public"."profiles" "p"
  WHERE ("id" = "auth"."uid"());


ALTER VIEW "public"."me" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."overtime_hours" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "overtime_type" "text" NOT NULL,
    "qty_hours" numeric(5,2) DEFAULT 0,
    "qty_days" numeric(5,2) DEFAULT 0,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "timesheet_entry_id" "uuid",
    "day" "text",
    "hours" integer DEFAULT 0,
    "minutes" integer DEFAULT 0,
    "confirmed" boolean DEFAULT false,
    CONSTRAINT "overtime_hours_day_check" CHECK (("day" = ANY (ARRAY['Ma'::"text", 'Di'::"text", 'Wo'::"text", 'Do'::"text", 'Vr'::"text", 'Za'::"text", 'Zo'::"text"]))),
    CONSTRAINT "overtime_hours_hours_check" CHECK ((("hours" >= 0) AND ("hours" <= 24))),
    CONSTRAINT "overtime_hours_minutes_check" CHECK ((("minutes" >= 0) AND ("minutes" <= 59))),
    CONSTRAINT "overtime_hours_overtime_type_check" CHECK (("overtime_type" = ANY (ARRAY['weekdag'::"text", 'zaterdag'::"text", 'zondag'::"text", 'feestdag'::"text"]))),
    CONSTRAINT "overtime_hours_qty_days_check" CHECK (("qty_days" >= (0)::numeric)),
    CONSTRAINT "overtime_hours_qty_hours_check" CHECK (("qty_hours" >= (0)::numeric))
);


ALTER TABLE "public"."overtime_hours" OWNER TO "postgres";


COMMENT ON TABLE "public"."overtime_hours" IS 'Stores overtime hours information for timesheets';



COMMENT ON COLUMN "public"."overtime_hours"."overtime_type" IS 'Type of overtime: weekdag (25%), zaterdag (50%), zondag (100%), feestdag (150%)';



COMMENT ON COLUMN "public"."overtime_hours"."qty_hours" IS 'Number of overtime hours';



COMMENT ON COLUMN "public"."overtime_hours"."qty_days" IS 'Number of overtime days (8 hours per day)';



COMMENT ON COLUMN "public"."overtime_hours"."timesheet_entry_id" IS 'Link to specific worker entry (optional). If NULL, overtime applies to entire timesheet.';



COMMENT ON COLUMN "public"."overtime_hours"."day" IS 'Day of the week: Ma, Di, Wo, Do, Vr, Za, Zo';



COMMENT ON COLUMN "public"."overtime_hours"."hours" IS 'Number of overtime hours (0-24)';



COMMENT ON COLUMN "public"."overtime_hours"."minutes" IS 'Number of overtime minutes (0-59)';



CREATE TABLE IF NOT EXISTS "public"."pdf_configuration" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "company_name" "text" DEFAULT 'ForemanApp'::"text" NOT NULL,
    "company_logo_url" "text",
    "company_address" "text",
    "company_phone" "text",
    "company_email" "text",
    "company_website" "text",
    "header_color" "text" DEFAULT '#2563eb'::"text" NOT NULL,
    "accent_color" "text" DEFAULT '#3b82f6'::"text" NOT NULL,
    "text_color" "text" DEFAULT '#1f2937'::"text" NOT NULL,
    "title_font_size" integer DEFAULT 18 NOT NULL,
    "header_font_size" integer DEFAULT 14 NOT NULL,
    "body_font_size" integer DEFAULT 10 NOT NULL,
    "small_font_size" integer DEFAULT 8 NOT NULL,
    "regular_hourly_rate" numeric(10,2) DEFAULT 50.00 NOT NULL,
    "zzp_hourly_rate" numeric(10,2) DEFAULT 75.00 NOT NULL,
    "overtime_multiplier" numeric(3,2) DEFAULT 1.5 NOT NULL,
    "weekend_multiplier" numeric(3,2) DEFAULT 2.0 NOT NULL,
    "pdf_title" "text" DEFAULT 'Dagstaat'::"text" NOT NULL,
    "worker_section_title" "text" DEFAULT 'Medewerkers & Kosten'::"text" NOT NULL,
    "equipment_section_title" "text" DEFAULT 'Overig Materieel'::"text" NOT NULL,
    "total_section_title" "text" DEFAULT 'Totaal Overzicht'::"text" NOT NULL,
    "notes_section_title" "text" DEFAULT 'Opmerkingen'::"text" NOT NULL,
    "label_client" "text" DEFAULT 'Klant'::"text" NOT NULL,
    "label_project" "text" DEFAULT 'Project'::"text" NOT NULL,
    "label_location" "text" DEFAULT 'Locatie'::"text" NOT NULL,
    "label_status" "text" DEFAULT 'Status'::"text" NOT NULL,
    "label_function" "text" DEFAULT 'Functie'::"text" NOT NULL,
    "label_hours" "text" DEFAULT 'Uren'::"text" NOT NULL,
    "label_break" "text" DEFAULT 'Pauze'::"text" NOT NULL,
    "label_rate" "text" DEFAULT 'Tarief'::"text" NOT NULL,
    "label_cost" "text" DEFAULT 'Kosten'::"text" NOT NULL,
    "label_overtime" "text" DEFAULT 'Overuren'::"text" NOT NULL,
    "label_notes" "text" DEFAULT 'Bijzonderheden'::"text" NOT NULL,
    "label_total_hours" "text" DEFAULT 'Totaal Uren'::"text" NOT NULL,
    "label_total_cost" "text" DEFAULT 'Totale Kosten'::"text" NOT NULL,
    "status_draft" "text" DEFAULT 'Concept'::"text" NOT NULL,
    "status_submitted" "text" DEFAULT 'Opgeslagen'::"text" NOT NULL,
    "status_locked" "text" DEFAULT 'Vergrendeld'::"text" NOT NULL,
    "show_footer" boolean DEFAULT true NOT NULL,
    "footer_text" "text",
    "show_page_numbers" boolean DEFAULT true NOT NULL,
    "show_rates" boolean DEFAULT true NOT NULL,
    "show_costs" boolean DEFAULT true NOT NULL,
    "show_break_minutes" boolean DEFAULT true NOT NULL,
    "show_overtime" boolean DEFAULT true NOT NULL,
    "show_zzp_badge" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_by" "uuid"
);


ALTER TABLE "public"."pdf_configuration" OWNER TO "postgres";


COMMENT ON TABLE "public"."pdf_configuration" IS 'PDF generation configuration with customizable settings for company info, styling, rates, and text templates';



CREATE TABLE IF NOT EXISTS "public"."rate_cards" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "scope" "public"."rate_scope" DEFAULT 'GLOBAL'::"public"."rate_scope" NOT NULL,
    "scope_id" "uuid",
    "function_id" "uuid",
    "machine_id" "uuid",
    "rate_hour" numeric(10,2),
    "rate_day" numeric(10,2),
    "currency" "text" DEFAULT 'EUR'::"text",
    "valid_from" "date" DEFAULT CURRENT_DATE,
    "valid_until" "date",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "is_zzp_rate" boolean DEFAULT false,
    CONSTRAINT "rate_cards_resource_check" CHECK (((("function_id" IS NOT NULL) AND ("machine_id" IS NULL)) OR (("function_id" IS NULL) AND ("machine_id" IS NOT NULL)))),
    CONSTRAINT "rate_cards_scope_check" CHECK (((("scope" = 'GLOBAL'::"public"."rate_scope") AND ("scope_id" IS NULL)) OR (("scope" = ANY (ARRAY['CLIENT'::"public"."rate_scope", 'PROJECT'::"public"."rate_scope"])) AND ("scope_id" IS NOT NULL))))
);


ALTER TABLE "public"."rate_cards" OWNER TO "postgres";


COMMENT ON TABLE "public"."rate_cards" IS 'CONFIDENTIAL: Only accessible by OFFICE and ADMIN roles. Contains pricing information that should never be visible to FOREMAN users.';



CREATE TABLE IF NOT EXISTS "public"."saved_emails" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "email" character varying(255) NOT NULL,
    "label" character varying(255),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "user_id" "uuid",
    "usage_count" integer DEFAULT 1
);


ALTER TABLE "public"."saved_emails" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "external" boolean DEFAULT false,
    "full_name" "text" NOT NULL,
    "email" "text",
    "phone" "text",
    "employee_number" "text",
    "active" boolean DEFAULT true,
    "zzp" "text",
    "zzp_company_name" "text",
    "zzp_kvk" "text",
    "zzp_btw" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "functie" "text",
    CONSTRAINT "staff_functie_check" CHECK ((("functie" IS NULL) OR ("functie" = ANY (ARRAY['VOORMAN'::"text", 'MACHINIST'::"text", 'GRONDWERKER'::"text", 'STRATENMAKER'::"text"])))),
    CONSTRAINT "staff_zzp_check" CHECK (("zzp" = ANY (ARRAY['true'::"text", 'false'::"text"])))
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


COMMENT ON COLUMN "public"."staff"."zzp" IS 'Indicates whether this staff member is a ZZP worker (freelancer).
Values: ''true'' for ZZP workers, ''false'' for regular employees.
Used for rate calculation and invoice generation.';



COMMENT ON COLUMN "public"."staff"."functie" IS 'Functie van de medewerker: VOORMAN, MACHINIST, GRONDWERKER, STRATENMAKER';



CREATE OR REPLACE VIEW "public"."timesheet_entries" WITH ("security_invoker"='false') AS
 SELECT "id",
    "timesheet_id",
    "staff_id",
    "function_id",
    "hours_decimal",
    "break_minutes",
    "overtime_enabled",
    "overtime_day",
    "overtime_hours",
    "notes",
    "zzp",
    "created_at",
    "updated_at"
   FROM "voorman"."timesheet_entries" "te";


ALTER VIEW "public"."timesheet_entries" OWNER TO "postgres";


COMMENT ON VIEW "public"."timesheet_entries" IS 'Public view of voorman.timesheet_entries with all columns including zzp';



CREATE OR REPLACE VIEW "public"."timesheets" WITH ("security_invoker"='false', "security_barrier"='false') AS
 SELECT "id",
    "date",
    "foreman_id",
    "location_id",
    "status",
    "notes",
    "submitted_at",
    "created_at",
    "updated_at"
   FROM "voorman"."timesheets" "t"
  WHERE (EXISTS ( SELECT 1
           FROM "public"."profiles" "p"
          WHERE ("p"."id" = "auth"."uid"())));


ALTER VIEW "public"."timesheets" OWNER TO "postgres";


COMMENT ON VIEW "public"."timesheets" IS 'Public view of voorman.timesheets - accessible by office users and foremen';



CREATE TABLE IF NOT EXISTS "public"."timesheets_orphaned_backup" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "date" "date" NOT NULL,
    "location_id" "uuid" NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "notes" "text",
    "status" "public"."timesheet_status" DEFAULT 'DRAFT'::"public"."timesheet_status",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "submitted_at" timestamp with time zone,
    "archived_at" timestamp with time zone DEFAULT "now"(),
    "reason" "text"
);


ALTER TABLE "public"."timesheets_orphaned_backup" OWNER TO "postgres";


COMMENT ON COLUMN "public"."timesheets_orphaned_backup"."submitted_at" IS 'Timestamp when the timesheet was submitted (status changed to SUBMITTED)';



CREATE OR REPLACE VIEW "public"."v_current_rates" AS
 SELECT "rc"."id",
    "rc"."scope",
    "rc"."scope_id",
    "f"."label" AS "function_name",
    "f"."id" AS "function_id",
    "rc"."is_zzp_rate",
    "rc"."rate_hour",
    "rc"."rate_day",
    "rc"."currency",
    "rc"."valid_from",
    "rc"."valid_until",
        CASE
            WHEN ("rc"."scope" = 'GLOBAL'::"public"."rate_scope") THEN 'Global Rate'::"text"
            WHEN ("rc"."scope" = 'CLIENT'::"public"."rate_scope") THEN "c"."name"
            WHEN ("rc"."scope" = 'PROJECT'::"public"."rate_scope") THEN "p"."name"
            ELSE NULL::"text"
        END AS "scope_name"
   FROM ((("public"."rate_cards" "rc"
     LEFT JOIN "public"."functions" "f" ON (("rc"."function_id" = "f"."id")))
     LEFT JOIN "public"."clients" "c" ON ((("rc"."scope" = 'CLIENT'::"public"."rate_scope") AND ("rc"."scope_id" = "c"."id"))))
     LEFT JOIN "public"."projects" "p" ON ((("rc"."scope" = 'PROJECT'::"public"."rate_scope") AND ("rc"."scope_id" = "p"."id"))))
  WHERE ((("rc"."valid_from" IS NULL) OR ("rc"."valid_from" <= CURRENT_DATE)) AND (("rc"."valid_until" IS NULL) OR ("rc"."valid_until" >= CURRENT_DATE)))
  ORDER BY "f"."label", "rc"."is_zzp_rate",
        CASE "rc"."scope"
            WHEN 'PROJECT'::"public"."rate_scope" THEN 1
            WHEN 'CLIENT'::"public"."rate_scope" THEN 2
            WHEN 'GLOBAL'::"public"."rate_scope" THEN 3
            ELSE NULL::integer
        END;


ALTER VIEW "public"."v_current_rates" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_current_rates" IS 'Shows all currently valid rates with function names and scope information (public schema for API access)';



CREATE TABLE IF NOT EXISTS "voorman"."foreman_locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "address" "text",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "voorman"."foreman_locations" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."foreman_locations" IS 'Custom locations per foreman';



CREATE OR REPLACE VIEW "public"."v_foreman_locations" AS
 SELECT "id",
    "foreman_id",
    "name",
    "address",
    "created_at"
   FROM "voorman"."foreman_locations";


ALTER VIEW "public"."v_foreman_locations" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_foreman_locations" IS 'API access view for voorman.foreman_locations - RLS policies applied';



CREATE TABLE IF NOT EXISTS "voorman"."foreman_workers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "foreman_id" "uuid" NOT NULL,
    "full_name" "text" NOT NULL,
    "phone" "text",
    "active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "voorman"."foreman_workers" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."foreman_workers" IS 'Workers managed by foremen (quick add functionality)';



CREATE OR REPLACE VIEW "public"."v_foreman_workers" AS
 SELECT "id",
    "foreman_id",
    "full_name",
    "phone",
    "active",
    "created_at"
   FROM "voorman"."foreman_workers";


ALTER VIEW "public"."v_foreman_workers" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_foreman_workers" IS 'API access view for voorman.foreman_workers - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_functions" AS
 SELECT "id",
    "code",
    "label"
   FROM "public"."functions"
  ORDER BY "label";


ALTER VIEW "public"."v_functions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."v_machine_usage" AS
 SELECT "id",
    "timesheet_id",
    "timesheet_entry_id",
    "machine_id",
    "qty_hours",
    "qty_days",
    "notes",
    "confirmed",
    "created_at",
    "updated_at"
   FROM "voorman"."machine_usage";


ALTER VIEW "public"."v_machine_usage" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_machine_usage" IS 'API access view for voorman.machine_usage - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_machines" AS
 SELECT "id",
    "name",
    "unit",
    "active"
   FROM "public"."machines"
  WHERE ("active" IS TRUE)
  ORDER BY "name";


ALTER VIEW "public"."v_machines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "voorman"."overtime_hours" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "timesheet_entry_id" "uuid",
    "overtime_type" "text" NOT NULL,
    "day" "date",
    "hours" numeric(5,2),
    "minutes" integer,
    "qty_hours" numeric(5,2) DEFAULT 0,
    "qty_days" numeric(5,2) DEFAULT 0,
    "notes" "text",
    "confirmed" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "overtime_hours_hours_check" CHECK (("hours" >= (0)::numeric)),
    CONSTRAINT "overtime_hours_minutes_check" CHECK ((("minutes" >= 0) AND ("minutes" < 60))),
    CONSTRAINT "overtime_hours_overtime_type_check" CHECK (("overtime_type" = ANY (ARRAY['weekdag'::"text", 'zaterdag'::"text", 'zondag'::"text", 'feestdag'::"text"]))),
    CONSTRAINT "overtime_hours_qty_days_check" CHECK (("qty_days" >= (0)::numeric)),
    CONSTRAINT "overtime_hours_qty_hours_check" CHECK (("qty_hours" >= (0)::numeric))
);


ALTER TABLE "voorman"."overtime_hours" OWNER TO "postgres";


COMMENT ON TABLE "voorman"."overtime_hours" IS 'Overtime hours tracking';



COMMENT ON COLUMN "voorman"."overtime_hours"."timesheet_entry_id" IS 'Optional link to specific worker entry (timesheet_entry). If NULL, applies to entire timesheet.';



COMMENT ON COLUMN "voorman"."overtime_hours"."overtime_type" IS 'weekdag (25%), zaterdag (50%), zondag (100%), feestdag (150%)';



COMMENT ON COLUMN "voorman"."overtime_hours"."day" IS 'Day of the week: Ma, Di, Wo, Do, Vr, Za, Zo';



COMMENT ON COLUMN "voorman"."overtime_hours"."hours" IS 'Overtime hours (0-24)';



COMMENT ON COLUMN "voorman"."overtime_hours"."minutes" IS 'Overtime minutes (0-59)';



COMMENT ON COLUMN "voorman"."overtime_hours"."confirmed" IS 'Confirmation status for billing and administration';



CREATE OR REPLACE VIEW "public"."v_overtime_hours" AS
 SELECT "id",
    "timesheet_id",
    "timesheet_entry_id",
    "overtime_type",
    "day",
    "hours",
    "minutes",
    "qty_hours",
    "qty_days",
    "notes",
    "confirmed",
    "created_at",
    "updated_at"
   FROM "voorman"."overtime_hours";


ALTER VIEW "public"."v_overtime_hours" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_overtime_hours" IS 'API access view for voorman.overtime_hours - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_rate_cards" AS
 SELECT "id",
    "scope",
    "scope_id",
    "function_id",
    "machine_id",
    "rate_hour",
    "rate_day",
    "currency",
    "valid_from",
    "valid_until",
    "created_at",
    "updated_at"
   FROM "kantoor"."rate_cards";


ALTER VIEW "public"."v_rate_cards" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_rate_cards" IS 'API access view for kantoor.rate_cards - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_saved_emails" AS
 SELECT "id",
    "user_id",
    "email",
    "label",
    "usage_count",
    "created_at",
    "updated_at"
   FROM "kantoor"."saved_emails";


ALTER VIEW "public"."v_saved_emails" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_saved_emails" IS 'API access view for kantoor.saved_emails - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_staff" AS
 SELECT "id",
    "full_name",
    "email",
    "phone",
    "active",
    "zzp"
   FROM "public"."staff"
  WHERE ("active" IS TRUE)
  ORDER BY "full_name";


ALTER VIEW "public"."v_staff" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."v_timesheet_entries" AS
 SELECT "id",
    "timesheet_id",
    "staff_id",
    "function_id",
    "hours_decimal",
    "break_minutes",
    "overtime_enabled",
    "overtime_day",
    "overtime_hours",
    "notes",
    "zzp",
    "created_at",
    "updated_at"
   FROM "voorman"."timesheet_entries";


ALTER VIEW "public"."v_timesheet_entries" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_timesheet_entries" IS 'API access view for voorman.timesheet_entries with ZZP status - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_weekly_statement_lines" AS
 SELECT "id",
    "statement_id",
    "timesheet_id",
    "description",
    "date",
    "staff_name",
    "function_name",
    "hours",
    "overtime_hours",
    "hourly_rate",
    "staff_cost",
    "machine_cost",
    "overtime_cost",
    "line_total",
    "created_at"
   FROM "kantoor"."weekly_statement_lines";


ALTER VIEW "public"."v_weekly_statement_lines" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_weekly_statement_lines" IS 'API access view for kantoor.weekly_statement_lines - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_weekly_statements" AS
 SELECT "id",
    "project_id",
    "week_number",
    "year",
    "week_start",
    "week_end",
    "status",
    "total_hours",
    "total_staff_costs",
    "total_machine_costs",
    "total_overtime_costs",
    "total_costs",
    "btw_percentage",
    "btw_amount",
    "total_including_btw",
    "payment_date",
    "payment_reference",
    "notes",
    "internal_notes",
    "attachments",
    "created_at",
    "updated_at",
    "created_by",
    "approved_by",
    "approved_at"
   FROM "kantoor"."weekly_statements";


ALTER VIEW "public"."v_weekly_statements" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_weekly_statements" IS 'API access view for kantoor.weekly_statements - RLS policies applied';



CREATE OR REPLACE VIEW "public"."v_zzp_invoices" AS
 SELECT "id",
    "staff_id",
    "invoice_number",
    "invoice_date",
    "due_date",
    "period_start",
    "period_end",
    "subtotal",
    "btw_percentage",
    "btw_amount",
    "total",
    "status",
    "payment_date",
    "payment_method",
    "payment_reference",
    "line_items",
    "notes",
    "internal_notes",
    "attachments",
    "staff_snapshot",
    "created_at",
    "updated_at",
    "created_by",
    "approved_by",
    "approved_at",
    "sent_at"
   FROM "kantoor"."zzp_invoices";


ALTER VIEW "public"."v_zzp_invoices" OWNER TO "postgres";


COMMENT ON VIEW "public"."v_zzp_invoices" IS 'API access view for kantoor.zzp_invoices - RLS policies applied';



CREATE OR REPLACE VIEW "public"."weekly_statement_lines" AS
 SELECT "id",
    "statement_id",
    "timesheet_id",
    "description",
    "date",
    "staff_name",
    "function_name",
    "hours",
    "overtime_hours",
    "hourly_rate",
    "staff_cost",
    "machine_cost",
    "overtime_cost",
    "line_total",
    "created_at"
   FROM "kantoor"."weekly_statement_lines" "wsl";


ALTER VIEW "public"."weekly_statement_lines" OWNER TO "postgres";


COMMENT ON VIEW "public"."weekly_statement_lines" IS 'Public view for weekly statement lines - delegates to kantoor.weekly_statement_lines with RLS';



CREATE OR REPLACE VIEW "public"."weekly_statements" WITH ("security_barrier"='true') AS
 SELECT "id",
    "week_number",
    "year",
    "week_start",
    "week_end",
    "project_id",
    "status",
    "total_hours",
    "total_staff_costs",
    "total_machine_costs",
    "total_overtime_costs",
    "total_costs",
    "btw_percentage",
    "btw_amount",
    "total_including_btw",
    "notes",
    "internal_notes",
    "created_at",
    "updated_at",
    "created_by",
    "approved_at",
    "approved_by"
   FROM "kantoor"."weekly_statements" "ws"
  WHERE ("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR (EXISTS ( SELECT 1
           FROM (("kantoor"."client_portal_users" "cpu"
             JOIN "kantoor"."client_access" "ca" ON (("ca"."client_portal_user_id" = "cpu"."id")))
             JOIN "public"."projects" "proj" ON (("proj"."client_id" = "ca"."client_id")))
          WHERE (("cpu"."auth_user_id" = "auth"."uid"()) AND ("proj"."id" = "ws"."project_id")))));


ALTER VIEW "public"."weekly_statements" OWNER TO "postgres";


COMMENT ON VIEW "public"."weekly_statements" IS 'Public view of weekly statements with RLS';



CREATE OR REPLACE VIEW "public"."work_orders" WITH ("security_barrier"='true') AS
 SELECT "id",
    "work_order_number",
    "status",
    "weekly_statement_id",
    "project_id",
    "client_id",
    "total_costs",
    "btw_percentage",
    "btw_amount",
    "total_including_btw",
    "sent_at",
    "expiry_date",
    "approved_at",
    "rejected_at",
    "rejection_reason",
    "signature_url",
    "signature_metadata",
    "approved_by_client_user_id",
    "created_at",
    "updated_at",
    "created_by"
   FROM "kantoor"."work_orders" "wo"
  WHERE (("auth"."uid"() IS NOT NULL) AND ((EXISTS ( SELECT 1
           FROM "public"."user_roles" "ur"
          WHERE (("ur"."user_id" = "auth"."uid"()) AND ("ur"."role" = ANY (ARRAY['OFFICE'::"public"."app_role", 'ADMIN'::"public"."app_role"]))))) OR (EXISTS ( SELECT 1
           FROM ("kantoor"."client_portal_users" "cpu"
             JOIN "kantoor"."client_access" "ca" ON (("ca"."client_portal_user_id" = "cpu"."id")))
          WHERE (("cpu"."auth_user_id" = "auth"."uid"()) AND ("ca"."client_id" = "wo"."client_id"))))));


ALTER VIEW "public"."work_orders" OWNER TO "postgres";


COMMENT ON VIEW "public"."work_orders" IS 'Public view of work orders with improved RLS using EXISTS subqueries';



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_auth_user_id_key" UNIQUE ("auth_user_id");



ALTER TABLE ONLY "kantoor"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_email_key" UNIQUE ("email");



ALTER TABLE ONLY "kantoor"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."rate_cards"
    ADD CONSTRAINT "rate_cards_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."saved_emails"
    ADD CONSTRAINT "saved_emails_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "unique_project_week" UNIQUE ("project_id", "year", "week_number");



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "unique_user_client" UNIQUE ("client_portal_user_id", "client_id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "unique_work_order_per_statement" UNIQUE ("weekly_statement_id");



ALTER TABLE ONLY "kantoor"."weekly_statement_lines"
    ADD CONSTRAINT "weekly_statement_lines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_work_order_number_key" UNIQUE ("work_order_number");



ALTER TABLE ONLY "kantoor"."zzp_invoices"
    ADD CONSTRAINT "zzp_invoices_invoice_number_key" UNIQUE ("invoice_number");



ALTER TABLE ONLY "kantoor"."zzp_invoices"
    ADD CONSTRAINT "zzp_invoices_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."Voorman"
    ADD CONSTRAINT "Voorman_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."client_access"
    ADD CONSTRAINT "client_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_auth_user_id_key" UNIQUE ("auth_user_id");



ALTER TABLE ONLY "public"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."foreman_locations"
    ADD CONSTRAINT "foreman_locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."foreman_workers"
    ADD CONSTRAINT "foreman_workers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."functions"
    ADD CONSTRAINT "functions_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."functions"
    ADD CONSTRAINT "functions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."machines"
    ADD CONSTRAINT "machines_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."pdf_configuration"
    ADD CONSTRAINT "pdf_configuration_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."saved_emails"
    ADD CONSTRAINT "saved_emails_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."saved_emails"
    ADD CONSTRAINT "saved_emails_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_email_unique" UNIQUE ("email");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_employee_number_key" UNIQUE ("employee_number");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_user_unique" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."timesheets_orphaned_backup"
    ADD CONSTRAINT "timesheets_orphaned_backup_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."overtime_hours"
    ADD CONSTRAINT "unique_overtime_per_type" UNIQUE ("timesheet_id", "overtime_type");



ALTER TABLE ONLY "public"."client_access"
    ADD CONSTRAINT "unique_user_client" UNIQUE ("client_portal_user_id", "client_id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "uq_user_role" UNIQUE ("user_id", "role");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id", "role");



ALTER TABLE ONLY "voorman"."foreman_locations"
    ADD CONSTRAINT "foreman_locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."foreman_workers"
    ADD CONSTRAINT "foreman_workers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."machine_usage"
    ADD CONSTRAINT "machine_usage_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."timesheets"
    ADD CONSTRAINT "timesheets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "voorman"."timesheets"
    ADD CONSTRAINT "unique_foreman_date_location" UNIQUE ("foreman_id", "date", "location_id");



CREATE INDEX "idx_client_access_client" ON "kantoor"."client_access" USING "btree" ("client_id");



CREATE INDEX "idx_client_access_user" ON "kantoor"."client_access" USING "btree" ("client_portal_user_id");



CREATE INDEX "idx_client_approvals_action" ON "kantoor"."client_approvals" USING "btree" ("action");



CREATE INDEX "idx_client_approvals_created_at" ON "kantoor"."client_approvals" USING "btree" ("created_at");



CREATE INDEX "idx_client_approvals_user" ON "kantoor"."client_approvals" USING "btree" ("client_portal_user_id");



CREATE INDEX "idx_client_approvals_work_order" ON "kantoor"."client_approvals" USING "btree" ("work_order_id");



CREATE INDEX "idx_client_portal_users_active" ON "kantoor"."client_portal_users" USING "btree" ("active");



CREATE INDEX "idx_client_portal_users_auth_user" ON "kantoor"."client_portal_users" USING "btree" ("auth_user_id");



CREATE INDEX "idx_client_portal_users_email" ON "kantoor"."client_portal_users" USING "btree" ("email");



CREATE INDEX "idx_kantoor_rate_cards_dates" ON "kantoor"."rate_cards" USING "btree" ("valid_from", "valid_until");



CREATE INDEX "idx_kantoor_rate_cards_function" ON "kantoor"."rate_cards" USING "btree" ("function_id");



CREATE INDEX "idx_kantoor_rate_cards_machine" ON "kantoor"."rate_cards" USING "btree" ("machine_id");



CREATE INDEX "idx_kantoor_rate_cards_scope" ON "kantoor"."rate_cards" USING "btree" ("scope", "scope_id");



CREATE INDEX "idx_kantoor_rate_cards_zzp" ON "kantoor"."rate_cards" USING "btree" ("function_id", "is_zzp_rate", "scope") WHERE ("is_zzp_rate" = true);



CREATE INDEX "idx_kantoor_saved_emails_email" ON "kantoor"."saved_emails" USING "btree" ("email");



CREATE INDEX "idx_kantoor_saved_emails_user" ON "kantoor"."saved_emails" USING "btree" ("user_id");



CREATE INDEX "idx_kantoor_statement_lines_date" ON "kantoor"."weekly_statement_lines" USING "btree" ("date");



CREATE INDEX "idx_kantoor_statement_lines_statement" ON "kantoor"."weekly_statement_lines" USING "btree" ("statement_id");



CREATE INDEX "idx_kantoor_statement_lines_timesheet" ON "kantoor"."weekly_statement_lines" USING "btree" ("timesheet_id");



CREATE INDEX "idx_kantoor_statements_dates" ON "kantoor"."weekly_statements" USING "btree" ("week_start", "week_end");



CREATE INDEX "idx_kantoor_statements_project" ON "kantoor"."weekly_statements" USING "btree" ("project_id");



CREATE INDEX "idx_kantoor_statements_status" ON "kantoor"."weekly_statements" USING "btree" ("status");



CREATE INDEX "idx_kantoor_statements_week" ON "kantoor"."weekly_statements" USING "btree" ("year", "week_number");



CREATE INDEX "idx_kantoor_zzp_invoices_date" ON "kantoor"."zzp_invoices" USING "btree" ("invoice_date");



CREATE INDEX "idx_kantoor_zzp_invoices_number" ON "kantoor"."zzp_invoices" USING "btree" ("invoice_number");



CREATE INDEX "idx_kantoor_zzp_invoices_payment_date" ON "kantoor"."zzp_invoices" USING "btree" ("payment_date");



CREATE INDEX "idx_kantoor_zzp_invoices_period" ON "kantoor"."zzp_invoices" USING "btree" ("period_start", "period_end");



CREATE INDEX "idx_kantoor_zzp_invoices_staff" ON "kantoor"."zzp_invoices" USING "btree" ("staff_id");



CREATE INDEX "idx_kantoor_zzp_invoices_status" ON "kantoor"."zzp_invoices" USING "btree" ("status");



CREATE INDEX "idx_weekly_statements_composite" ON "kantoor"."weekly_statements" USING "btree" ("status", "year" DESC, "week_number" DESC, "project_id");



CREATE INDEX "idx_weekly_statements_project_id" ON "kantoor"."weekly_statements" USING "btree" ("project_id");



CREATE INDEX "idx_weekly_statements_status" ON "kantoor"."weekly_statements" USING "btree" ("status");



CREATE INDEX "idx_weekly_statements_year_week" ON "kantoor"."weekly_statements" USING "btree" ("year" DESC, "week_number" DESC);



CREATE INDEX "idx_work_orders_client" ON "kantoor"."work_orders" USING "btree" ("client_id");



CREATE INDEX "idx_work_orders_expiry" ON "kantoor"."work_orders" USING "btree" ("expiry_date");



CREATE INDEX "idx_work_orders_number" ON "kantoor"."work_orders" USING "btree" ("work_order_number");



CREATE INDEX "idx_work_orders_project" ON "kantoor"."work_orders" USING "btree" ("project_id");



CREATE INDEX "idx_work_orders_sent_at" ON "kantoor"."work_orders" USING "btree" ("sent_at");



CREATE INDEX "idx_work_orders_statement" ON "kantoor"."work_orders" USING "btree" ("weekly_statement_id");



CREATE INDEX "idx_work_orders_status" ON "kantoor"."work_orders" USING "btree" ("status");



CREATE INDEX "idx_client_access_client" ON "public"."client_access" USING "btree" ("client_id");



CREATE INDEX "idx_client_access_user" ON "public"."client_access" USING "btree" ("client_portal_user_id");



CREATE INDEX "idx_client_portal_users_active" ON "public"."client_portal_users" USING "btree" ("active");



CREATE INDEX "idx_client_portal_users_auth_user" ON "public"."client_portal_users" USING "btree" ("auth_user_id");



CREATE INDEX "idx_client_portal_users_email" ON "public"."client_portal_users" USING "btree" ("email");



CREATE INDEX "idx_clients_active" ON "public"."clients" USING "btree" ("active");



CREATE INDEX "idx_clients_company_name" ON "public"."clients" USING "btree" ("company_name");



CREATE INDEX "idx_clients_kvk" ON "public"."clients" USING "btree" ("kvk_number");



CREATE INDEX "idx_clients_name" ON "public"."clients" USING "btree" ("name");



CREATE INDEX "idx_foreman_locations_foreman" ON "public"."foreman_locations" USING "btree" ("foreman_id");



CREATE INDEX "idx_foreman_workers_foreman" ON "public"."foreman_workers" USING "btree" ("foreman_id");



CREATE INDEX "idx_functions_active" ON "public"."functions" USING "btree" ("is_active");



CREATE INDEX "idx_functions_code" ON "public"."functions" USING "btree" ("code");



CREATE INDEX "idx_overtime_hours_entry_id" ON "public"."overtime_hours" USING "btree" ("timesheet_entry_id");



CREATE INDEX "idx_overtime_hours_timesheet_id" ON "public"."overtime_hours" USING "btree" ("timesheet_id");



CREATE INDEX "idx_projects_client_id" ON "public"."projects" USING "btree" ("client_id");



CREATE INDEX "idx_rate_cards_func" ON "public"."rate_cards" USING "btree" ("function_id");



CREATE INDEX "idx_rate_cards_mach" ON "public"."rate_cards" USING "btree" ("machine_id");



CREATE INDEX "idx_rate_cards_scope" ON "public"."rate_cards" USING "btree" ("scope", "scope_id");



CREATE INDEX "idx_saved_emails_email" ON "public"."saved_emails" USING "btree" ("email");



CREATE INDEX "idx_saved_emails_user_id" ON "public"."saved_emails" USING "btree" ("user_id");



CREATE INDEX "idx_staff_email_ci" ON "public"."staff" USING "btree" ("lower"("email"));



CREATE INDEX "idx_staff_functie" ON "public"."staff" USING "btree" ("functie");



CREATE INDEX "idx_staff_zzp" ON "public"."staff" USING "btree" ("zzp") WHERE ("zzp" = 'true'::"text");



CREATE INDEX "idx_user_roles_user_id" ON "public"."user_roles" USING "btree" ("user_id");



CREATE INDEX "ix_locations_project_id" ON "public"."locations" USING "btree" ("project_id");



CREATE INDEX "ix_projects_client_id" ON "public"."projects" USING "btree" ("client_id");



CREATE UNIQUE INDEX "pdf_configuration_singleton" ON "public"."pdf_configuration" USING "btree" ((true));



CREATE UNIQUE INDEX "staff_email_uidx" ON "public"."staff" USING "btree" ("email");



CREATE INDEX "timesheets_orphaned_backup_foreman_id_date_idx" ON "public"."timesheets_orphaned_backup" USING "btree" ("foreman_id", "date");



CREATE INDEX "timesheets_orphaned_backup_submitted_at_idx" ON "public"."timesheets_orphaned_backup" USING "btree" ("submitted_at");



CREATE UNIQUE INDEX "ux_staff_email_ci" ON "public"."staff" USING "btree" ("lower"("email"));



CREATE INDEX "idx_timesheet_entries_timesheet_id" ON "voorman"."timesheet_entries" USING "btree" ("timesheet_id");



CREATE INDEX "idx_voorman_entries_function" ON "voorman"."timesheet_entries" USING "btree" ("function_id");



CREATE INDEX "idx_voorman_entries_staff" ON "voorman"."timesheet_entries" USING "btree" ("staff_id");



CREATE INDEX "idx_voorman_entries_timesheet" ON "voorman"."timesheet_entries" USING "btree" ("timesheet_id");



CREATE INDEX "idx_voorman_foreman_locations_foreman" ON "voorman"."foreman_locations" USING "btree" ("foreman_id");



CREATE INDEX "idx_voorman_foreman_workers_active" ON "voorman"."foreman_workers" USING "btree" ("active");



CREATE INDEX "idx_voorman_foreman_workers_foreman" ON "voorman"."foreman_workers" USING "btree" ("foreman_id");



CREATE INDEX "idx_voorman_machine_usage_entry" ON "voorman"."machine_usage" USING "btree" ("timesheet_entry_id");



CREATE INDEX "idx_voorman_machine_usage_entry_id" ON "voorman"."machine_usage" USING "btree" ("timesheet_entry_id") WHERE ("timesheet_entry_id" IS NOT NULL);



CREATE INDEX "idx_voorman_machine_usage_machine" ON "voorman"."machine_usage" USING "btree" ("machine_id");



CREATE INDEX "idx_voorman_machine_usage_timesheet" ON "voorman"."machine_usage" USING "btree" ("timesheet_id");



CREATE INDEX "idx_voorman_overtime_entry" ON "voorman"."overtime_hours" USING "btree" ("timesheet_entry_id");



CREATE INDEX "idx_voorman_overtime_hours_entry_id" ON "voorman"."overtime_hours" USING "btree" ("timesheet_entry_id") WHERE ("timesheet_entry_id" IS NOT NULL);



CREATE INDEX "idx_voorman_overtime_timesheet" ON "voorman"."overtime_hours" USING "btree" ("timesheet_id");



CREATE INDEX "idx_voorman_overtime_type" ON "voorman"."overtime_hours" USING "btree" ("overtime_type");



CREATE INDEX "idx_voorman_timesheet_entries_zzp" ON "voorman"."timesheet_entries" USING "btree" ("zzp") WHERE ("zzp" = true);



CREATE INDEX "idx_voorman_timesheets_date" ON "voorman"."timesheets" USING "btree" ("date");



CREATE INDEX "idx_voorman_timesheets_foreman" ON "voorman"."timesheets" USING "btree" ("foreman_id");



CREATE INDEX "idx_voorman_timesheets_location" ON "voorman"."timesheets" USING "btree" ("location_id");



CREATE INDEX "idx_voorman_timesheets_status" ON "voorman"."timesheets" USING "btree" ("status");



CREATE OR REPLACE TRIGGER "calculate_invoice_btw_trigger" BEFORE INSERT OR UPDATE OF "subtotal", "btw_percentage" ON "kantoor"."zzp_invoices" FOR EACH ROW EXECUTE FUNCTION "kantoor"."calculate_invoice_btw"();



CREATE OR REPLACE TRIGGER "calculate_statement_btw_trigger" BEFORE INSERT OR UPDATE OF "total_costs", "btw_percentage" ON "kantoor"."weekly_statements" FOR EACH ROW EXECUTE FUNCTION "kantoor"."calculate_statement_btw"();



CREATE OR REPLACE TRIGGER "calculate_work_order_btw_trigger" BEFORE INSERT OR UPDATE OF "total_costs", "btw_percentage" ON "kantoor"."work_orders" FOR EACH ROW EXECUTE FUNCTION "kantoor"."calculate_work_order_btw"();



CREATE OR REPLACE TRIGGER "set_work_order_dates_trigger" BEFORE INSERT OR UPDATE OF "status" ON "kantoor"."work_orders" FOR EACH ROW EXECUTE FUNCTION "kantoor"."set_work_order_expiry"();



CREATE OR REPLACE TRIGGER "update_client_portal_users_updated_at" BEFORE UPDATE ON "kantoor"."client_portal_users" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_kantoor_rate_cards_updated_at" BEFORE UPDATE ON "kantoor"."rate_cards" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_kantoor_saved_emails_updated_at" BEFORE UPDATE ON "kantoor"."saved_emails" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_kantoor_statements_updated_at" BEFORE UPDATE ON "kantoor"."weekly_statements" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_kantoor_zzp_invoices_updated_at" BEFORE UPDATE ON "kantoor"."zzp_invoices" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_work_orders_updated_at" BEFORE UPDATE ON "kantoor"."work_orders" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "instead_of_delete_timesheet_entries" INSTEAD OF DELETE ON "public"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."timesheet_entries_delete"();



CREATE OR REPLACE TRIGGER "instead_of_insert_timesheet_entries" INSTEAD OF INSERT ON "public"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."timesheet_entries_insert"();



CREATE OR REPLACE TRIGGER "instead_of_update_timesheet_entries" INSTEAD OF UPDATE ON "public"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."timesheet_entries_update"();



CREATE OR REPLACE TRIGGER "trg_overtime_hours_set_timestamp" BEFORE UPDATE ON "public"."overtime_hours" FOR EACH ROW EXECUTE FUNCTION "public"."set_timestamp_updated_at"();



CREATE OR REPLACE TRIGGER "update_clients_updated_at" BEFORE UPDATE ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_functions_updated_at" BEFORE UPDATE ON "public"."functions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_locations_updated_at" BEFORE UPDATE ON "public"."locations" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_machines_updated_at" BEFORE UPDATE ON "public"."machines" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_pdf_configuration_timestamp" BEFORE UPDATE ON "public"."pdf_configuration" FOR EACH ROW EXECUTE FUNCTION "public"."update_pdf_configuration_timestamp"();



CREATE OR REPLACE TRIGGER "update_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_projects_updated_at" BEFORE UPDATE ON "public"."projects" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_rate_cards_updated_at" BEFORE UPDATE ON "public"."rate_cards" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_saved_emails_timestamp" BEFORE UPDATE ON "public"."saved_emails" FOR EACH ROW EXECUTE FUNCTION "public"."update_saved_emails_updated_at"();



CREATE OR REPLACE TRIGGER "update_staff_updated_at" BEFORE UPDATE ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_timesheets_trigger" INSTEAD OF UPDATE ON "public"."timesheets" FOR EACH ROW EXECUTE FUNCTION "public"."update_timesheets_view"();



CREATE OR REPLACE TRIGGER "v_zzp_invoices_delete_trigger" INSTEAD OF DELETE ON "public"."v_zzp_invoices" FOR EACH ROW EXECUTE FUNCTION "public"."v_zzp_invoices_delete"();



COMMENT ON TRIGGER "v_zzp_invoices_delete_trigger" ON "public"."v_zzp_invoices" IS 'Allows DELETE through view by redirecting to kantoor.zzp_invoices table';



CREATE OR REPLACE TRIGGER "v_zzp_invoices_insert_trigger" INSTEAD OF INSERT ON "public"."v_zzp_invoices" FOR EACH ROW EXECUTE FUNCTION "public"."v_zzp_invoices_insert"();



COMMENT ON TRIGGER "v_zzp_invoices_insert_trigger" ON "public"."v_zzp_invoices" IS 'Allows INSERT through view by redirecting to kantoor.zzp_invoices table';



CREATE OR REPLACE TRIGGER "v_zzp_invoices_update_trigger" INSTEAD OF UPDATE ON "public"."v_zzp_invoices" FOR EACH ROW EXECUTE FUNCTION "public"."v_zzp_invoices_update"();



COMMENT ON TRIGGER "v_zzp_invoices_update_trigger" ON "public"."v_zzp_invoices" IS 'Allows UPDATE through view by redirecting to kantoor.zzp_invoices table';



CREATE OR REPLACE TRIGGER "weekly_statement_lines_delete" INSTEAD OF DELETE ON "public"."weekly_statement_lines" FOR EACH ROW EXECUTE FUNCTION "public"."weekly_statement_lines_delete_trigger"();



CREATE OR REPLACE TRIGGER "weekly_statement_lines_insert" INSTEAD OF INSERT ON "public"."weekly_statement_lines" FOR EACH ROW EXECUTE FUNCTION "public"."weekly_statement_lines_insert_trigger"();



CREATE OR REPLACE TRIGGER "work_orders_instead_of_insert" INSTEAD OF INSERT ON "public"."work_orders" FOR EACH ROW EXECUTE FUNCTION "public"."work_orders_insert_trigger"();



CREATE OR REPLACE TRIGGER "work_orders_instead_of_update" INSTEAD OF UPDATE ON "public"."work_orders" FOR EACH ROW EXECUTE FUNCTION "public"."work_orders_update_trigger"();



CREATE OR REPLACE TRIGGER "update_voorman_entries_updated_at" BEFORE UPDATE ON "voorman"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_voorman_machine_usage_updated_at" BEFORE UPDATE ON "voorman"."machine_usage" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_voorman_overtime_updated_at" BEFORE UPDATE ON "voorman"."overtime_hours" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_voorman_timesheets_updated_at" BEFORE UPDATE ON "voorman"."timesheets" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_client_portal_user_id_fkey" FOREIGN KEY ("client_portal_user_id") REFERENCES "kantoor"."client_portal_users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_client_portal_user_id_fkey" FOREIGN KEY ("client_portal_user_id") REFERENCES "kantoor"."client_portal_users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "kantoor"."work_orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."rate_cards"
    ADD CONSTRAINT "rate_cards_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."rate_cards"
    ADD CONSTRAINT "rate_cards_machine_id_fkey" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."saved_emails"
    ADD CONSTRAINT "saved_emails_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."weekly_statement_lines"
    ADD CONSTRAINT "weekly_statement_lines_statement_id_fkey" FOREIGN KEY ("statement_id") REFERENCES "kantoor"."weekly_statements"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."weekly_statement_lines"
    ADD CONSTRAINT "weekly_statement_lines_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "voorman"."timesheets"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_weekly_statement_id_fkey" FOREIGN KEY ("weekly_statement_id") REFERENCES "kantoor"."weekly_statements"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "kantoor"."zzp_invoices"
    ADD CONSTRAINT "zzp_invoices_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."zzp_invoices"
    ADD CONSTRAINT "zzp_invoices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."zzp_invoices"
    ADD CONSTRAINT "zzp_invoices_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."client_access"
    ADD CONSTRAINT "client_access_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."client_access"
    ADD CONSTRAINT "client_access_client_portal_user_id_fkey" FOREIGN KEY ("client_portal_user_id") REFERENCES "public"."client_portal_users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."client_portal_users"
    ADD CONSTRAINT "client_portal_users_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "fk_locations_project" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "fk_projects_client" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "fk_rate_cards_function" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "fk_rate_cards_machine" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "fk_staff_user" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "fk_user_roles_user" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."foreman_locations"
    ADD CONSTRAINT "foreman_locations_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."foreman_workers"
    ADD CONSTRAINT "foreman_workers_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_timesheet_entry_id_fkey" FOREIGN KEY ("timesheet_entry_id") REFERENCES "voorman"."timesheet_entries"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."pdf_configuration"
    ADD CONSTRAINT "pdf_configuration_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."saved_emails"
    ADD CONSTRAINT "saved_emails_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."foreman_locations"
    ADD CONSTRAINT "foreman_locations_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."foreman_workers"
    ADD CONSTRAINT "foreman_workers_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."machine_usage"
    ADD CONSTRAINT "machine_usage_machine_id_fkey" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "voorman"."machine_usage"
    ADD CONSTRAINT "machine_usage_timesheet_entry_id_fkey" FOREIGN KEY ("timesheet_entry_id") REFERENCES "voorman"."timesheet_entries"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "voorman"."machine_usage"
    ADD CONSTRAINT "machine_usage_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "voorman"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_timesheet_entry_id_fkey" FOREIGN KEY ("timesheet_entry_id") REFERENCES "voorman"."timesheet_entries"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "voorman"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "voorman"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "voorman"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "voorman"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."timesheets"
    ADD CONSTRAINT "timesheets_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "voorman"."timesheets"
    ADD CONSTRAINT "timesheets_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE RESTRICT;



CREATE POLICY "Allow authenticated to view client portal users for access chec" ON "kantoor"."client_portal_users" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read     
  rate_cards" ON "kantoor"."rate_cards" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read rate_cards" ON "kantoor"."rate_cards" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Client users can approve or reject work orders" ON "kantoor"."work_orders" FOR UPDATE USING ((("status" = 'SENT'::"text") AND (EXISTS ( SELECT 1
   FROM ("kantoor"."client_portal_users" "cpu"
     JOIN "kantoor"."client_access" "ca" ON (("ca"."client_portal_user_id" = "cpu"."id")))
  WHERE (("cpu"."auth_user_id" = "auth"."uid"()) AND ("ca"."client_id" = "work_orders"."client_id") AND ("ca"."can_approve" = true)))))) WITH CHECK (("status" = ANY (ARRAY['APPROVED'::"text", 'REJECTED'::"text"])));



CREATE POLICY "Client users can insert own approval actions" ON "kantoor"."client_approvals" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "kantoor"."client_portal_users" "cpu"
  WHERE (("cpu"."id" = "client_approvals"."client_portal_user_id") AND ("cpu"."auth_user_id" = "auth"."uid"())))));



CREATE POLICY "Client users can update own profile" ON "kantoor"."client_portal_users" FOR UPDATE USING (("auth_user_id" = "auth"."uid"())) WITH CHECK (("auth_user_id" = "auth"."uid"()));



CREATE POLICY "Client users can view own access" ON "kantoor"."client_access" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "kantoor"."client_portal_users" "cpu"
  WHERE (("cpu"."id" = "client_access"."client_portal_user_id") AND ("cpu"."auth_user_id" = "auth"."uid"())))));



CREATE POLICY "Client users can view own approval actions" ON "kantoor"."client_approvals" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "kantoor"."client_portal_users" "cpu"
  WHERE (("cpu"."id" = "client_approvals"."client_portal_user_id") AND ("cpu"."auth_user_id" = "auth"."uid"())))));



CREATE POLICY "Client users can view own profile" ON "kantoor"."client_portal_users" FOR SELECT USING (("auth_user_id" = "auth"."uid"()));



CREATE POLICY "Client users can view their work orders" ON "kantoor"."work_orders" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM ("kantoor"."client_portal_users" "cpu"
     JOIN "kantoor"."client_access" "ca" ON (("ca"."client_portal_user_id" = "cpu"."id")))
  WHERE (("cpu"."auth_user_id" = "auth"."uid"()) AND ("ca"."client_id" = "work_orders"."client_id")))));



CREATE POLICY "Office and admin can delete client access" ON "kantoor"."client_access" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can insert client access" ON "kantoor"."client_access" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can insert client portal users" ON "kantoor"."client_portal_users" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can insert work orders" ON "kantoor"."work_orders" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can update client access" ON "kantoor"."client_access" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can update client portal users" ON "kantoor"."client_portal_users" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can update work orders" ON "kantoor"."work_orders" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can view all work orders" ON "kantoor"."work_orders" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can view approval audit log" ON "kantoor"."client_approvals" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can view client access" ON "kantoor"."client_access" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can view client portal users" ON "kantoor"."client_portal_users" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only admin can delete client portal users" ON "kantoor"."client_portal_users" FOR DELETE USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "Only admin can delete work orders" ON "kantoor"."work_orders" FOR DELETE USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "Only office and admin can delete rate cards" ON "kantoor"."rate_cards" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can delete statement lines" ON "kantoor"."weekly_statement_lines" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can delete weekly statements" ON "kantoor"."weekly_statements" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can delete zzp invoices" ON "kantoor"."zzp_invoices" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can insert rate cards" ON "kantoor"."rate_cards" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can insert statement lines" ON "kantoor"."weekly_statement_lines" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can insert weekly statements" ON "kantoor"."weekly_statements" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can insert zzp invoices" ON "kantoor"."zzp_invoices" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can update rate cards" ON "kantoor"."rate_cards" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can update statement lines" ON "kantoor"."weekly_statement_lines" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can update weekly statements" ON "kantoor"."weekly_statements" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can update zzp invoices" ON "kantoor"."zzp_invoices" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can view rate cards" ON "kantoor"."rate_cards" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can view statement lines" ON "kantoor"."weekly_statement_lines" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can view weekly statements" ON "kantoor"."weekly_statements" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can view zzp invoices" ON "kantoor"."zzp_invoices" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can delete own saved emails" ON "kantoor"."saved_emails" FOR DELETE USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can insert own saved emails" ON "kantoor"."saved_emails" FOR INSERT WITH CHECK (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can update own saved emails" ON "kantoor"."saved_emails" FOR UPDATE USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can view own saved emails" ON "kantoor"."saved_emails" FOR SELECT USING ((("user_id" = "auth"."uid"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "kantoor"."client_access" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."client_approvals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."client_portal_users" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."rate_cards" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."saved_emails" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."weekly_statement_lines" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "weekly_statement_lines_delete_policy" ON "kantoor"."weekly_statement_lines" FOR DELETE TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "weekly_statement_lines_insert_policy" ON "kantoor"."weekly_statement_lines" FOR INSERT TO "authenticated" WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "weekly_statement_lines_select_policy" ON "kantoor"."weekly_statement_lines" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "kantoor"."weekly_statements" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "weekly_statements_delete_policy" ON "kantoor"."weekly_statements" FOR DELETE TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "weekly_statements_insert_policy" ON "kantoor"."weekly_statements" FOR INSERT TO "authenticated" WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "weekly_statements_select_policy" ON "kantoor"."weekly_statements" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "weekly_statements_update_policy" ON "kantoor"."weekly_statements" FOR UPDATE TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "kantoor"."work_orders" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."zzp_invoices" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Allow all authenticated users to manage rate_cards" ON "public"."rate_cards" TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "Allow authenticated to query client access" ON "public"."client_access" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated to query for access checks" ON "public"."client_portal_users" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated to view client portal users for access chec" ON "public"."client_portal_users" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to insert rate_cards" ON "public"."rate_cards" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow authenticated users to manage functions" ON "public"."functions" TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "Allow authenticated users to read functions" ON "public"."functions" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read rate_cards" ON "public"."rate_cards" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Anyone can view PDF configuration" ON "public"."pdf_configuration" FOR SELECT USING (true);



CREATE POLICY "Foreman can update ZZP status" ON "public"."staff" FOR UPDATE USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role")) WITH CHECK ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



COMMENT ON POLICY "Foreman can update ZZP status" ON "public"."staff" IS 'Allows FOREMAN users to update ZZP status when creating timesheets in the field.
The application layer ensures only the zzp column is modified.';



CREATE POLICY "OFFICE and ADMIN can update PDF configuration" ON "public"."pdf_configuration" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and Admin can update staff" ON "public"."staff" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



COMMENT ON POLICY "Office and Admin can update staff" ON "public"."staff" IS 'Allows OFFICE and ADMIN users to fully update staff records';



CREATE POLICY "Office and admin can insert clients" ON "public"."clients" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can update clients" ON "public"."clients" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Office and admin can view all clients" ON "public"."clients" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only admin can delete clients" ON "public"."clients" FOR DELETE USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "Only office and admin can delete rate cards" ON "public"."rate_cards" FOR DELETE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can insert rate cards" ON "public"."rate_cards" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can update rate cards" ON "public"."rate_cards" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Only office and admin can view rate cards" ON "public"."rate_cards" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can delete projects" ON "public"."projects" FOR DELETE USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "Users can delete saved emails" ON "public"."saved_emails" FOR DELETE USING ((("auth"."uid"() = "user_id") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can delete staff" ON "public"."staff" FOR DELETE USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "Users can insert projects" ON "public"."projects" FOR INSERT WITH CHECK (("auth"."uid"() IS NOT NULL));



CREATE POLICY "Users can insert saved emails" ON "public"."saved_emails" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert staff" ON "public"."staff" FOR INSERT WITH CHECK (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role")));



CREATE POLICY "Users can modify clients" ON "public"."clients" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can modify functions" ON "public"."functions" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can modify locations" ON "public"."locations" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can modify machines" ON "public"."machines" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can update own profile" ON "public"."client_portal_users" FOR UPDATE USING (("auth_user_id" = "auth"."uid"())) WITH CHECK (("auth_user_id" = "auth"."uid"()));



CREATE POLICY "Users can update projects" ON "public"."projects" FOR UPDATE USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can update saved emails" ON "public"."saved_emails" FOR UPDATE USING ((("auth"."uid"() = "user_id") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can view clients" ON "public"."clients" FOR SELECT USING (true);



CREATE POLICY "Users can view functions" ON "public"."functions" FOR SELECT USING (true);



CREATE POLICY "Users can view locations" ON "public"."locations" FOR SELECT USING (true);



CREATE POLICY "Users can view machines" ON "public"."machines" FOR SELECT USING (true);



CREATE POLICY "Users can view own client access" ON "public"."client_access" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."client_portal_users" "cpu"
  WHERE (("cpu"."id" = "client_access"."client_portal_user_id") AND ("cpu"."auth_user_id" = "auth"."uid"())))));



CREATE POLICY "Users can view own profile" ON "public"."client_portal_users" FOR SELECT USING (("auth_user_id" = "auth"."uid"()));



CREATE POLICY "Users can view projects" ON "public"."projects" FOR SELECT USING (true);



CREATE POLICY "Users can view saved emails" ON "public"."saved_emails" FOR SELECT USING ((("auth"."uid"() = "user_id") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can view staff" ON "public"."staff" FOR SELECT USING (true);



ALTER TABLE "public"."Voorman" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "anon_can_select_projects" ON "public"."projects" FOR SELECT TO "anon" USING (true);



CREATE POLICY "auth_can_select_projects" ON "public"."projects" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."client_access" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."client_portal_users" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."clients" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "clients_admin_office_manage" ON "public"."clients" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



CREATE POLICY "clients_foreman_read" ON "public"."clients" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "clients_office_read" ON "public"."clients" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "foreman_all_locations" ON "public"."foreman_locations" TO "authenticated" USING (("foreman_id" = "public"."get_my_staff_id"())) WITH CHECK (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "foreman_all_workers" ON "public"."foreman_workers" TO "authenticated" USING (("foreman_id" = "public"."get_my_staff_id"())) WITH CHECK (("foreman_id" = "public"."get_my_staff_id"()));



ALTER TABLE "public"."foreman_locations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."foreman_workers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."functions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "functions_admin_all" ON "public"."functions" TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")) WITH CHECK ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "functions_office_read" ON "public"."functions" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "functions_read_all" ON "public"."functions" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."locations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "locations_admin_office_manage" ON "public"."locations" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



CREATE POLICY "locations_foreman_read" ON "public"."locations" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "locations_office_read" ON "public"."locations" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "public"."machines" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "machines_admin_office_all" ON "public"."machines" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



CREATE POLICY "machines_foreman_select" ON "public"."machines" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "machines_office_read" ON "public"."machines" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "oh_office_read" ON "public"."overtime_hours" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "public"."overtime_hours" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."pdf_configuration" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_insert_own" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "profiles_read_all" ON "public"."profiles" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "profiles_update_own" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "projects_admin_office_manage" ON "public"."projects" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



CREATE POLICY "projects_foreman_read" ON "public"."projects" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "projects_office_read" ON "public"."projects" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "public"."rate_cards" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "rate_cards_admin_office_all" ON "public"."rate_cards" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



ALTER TABLE "public"."saved_emails" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "staff_admin_office_all" ON "public"."staff" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role"))) WITH CHECK (("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role")));



CREATE POLICY "staff_foreman_insert" ON "public"."staff" FOR INSERT TO "authenticated" WITH CHECK ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "staff_foreman_select" ON "public"."staff" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'FOREMAN'::"public"."app_role"));



CREATE POLICY "staff_office_read" ON "public"."staff" FOR SELECT TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "user_roles_admin_manage" ON "public"."user_roles" TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")) WITH CHECK ("public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"));



CREATE POLICY "user_roles_select_own" ON "public"."user_roles" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



CREATE POLICY "Foreman can delete own locations" ON "voorman"."foreman_locations" FOR DELETE USING (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can delete own workers" ON "voorman"."foreman_workers" FOR DELETE USING (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can insert own locations" ON "voorman"."foreman_locations" FOR INSERT WITH CHECK (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can insert own timesheets" ON "voorman"."timesheets" FOR INSERT WITH CHECK ((("foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Foreman can insert own workers" ON "voorman"."foreman_workers" FOR INSERT WITH CHECK (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can update own locations" ON "voorman"."foreman_locations" FOR UPDATE USING (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can update own workers" ON "voorman"."foreman_workers" FOR UPDATE USING (("foreman_id" = "public"."get_my_staff_id"()));



CREATE POLICY "Foreman can view own locations" ON "voorman"."foreman_locations" FOR SELECT USING ((("foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Foreman can view own workers" ON "voorman"."foreman_workers" FOR SELECT USING ((("foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")));



CREATE POLICY "Users can delete entries for accessible timesheets" ON "voorman"."timesheet_entries" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "timesheet_entries"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can delete machine usage for accessible timesheets" ON "voorman"."machine_usage" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "machine_usage"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can delete overtime for accessible timesheets" ON "voorman"."overtime_hours" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "overtime_hours"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can delete timesheets based on role and status" ON "voorman"."timesheets" FOR DELETE USING (((("foreman_id" = "public"."get_my_staff_id"()) AND ("status" = 'DRAFT'::"text")) OR (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")) AND ("status" <> 'LOCKED'::"text"))));



CREATE POLICY "Users can insert entries for accessible timesheets" ON "voorman"."timesheet_entries" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "timesheet_entries"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can insert machine usage for accessible timesheets" ON "voorman"."machine_usage" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "machine_usage"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can insert overtime for accessible timesheets" ON "voorman"."overtime_hours" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "overtime_hours"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can update entries for accessible timesheets" ON "voorman"."timesheet_entries" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "timesheet_entries"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can update machine usage for accessible timesheets" ON "voorman"."machine_usage" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "machine_usage"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can update overtime for accessible timesheets" ON "voorman"."overtime_hours" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "overtime_hours"."timesheet_id") AND ("t"."status" <> 'LOCKED'::"text") AND ((("t"."foreman_id" = "public"."get_my_staff_id"()) AND ("t"."status" = 'DRAFT'::"text")) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can update timesheets based on role and status" ON "voorman"."timesheets" FOR UPDATE USING (((("foreman_id" = "public"."get_my_staff_id"()) AND ("status" = 'DRAFT'::"text")) OR (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")) AND ("status" <> 'LOCKED'::"text")))) WITH CHECK (((("foreman_id" = "public"."get_my_staff_id"()) AND ("status" = ANY (ARRAY['DRAFT'::"text", 'SUBMITTED'::"text"]))) OR (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role")) AND ("status" = ANY (ARRAY['DRAFT'::"text", 'SUBMITTED'::"text", 'LOCKED'::"text"])))));



CREATE POLICY "Users can view entries for accessible timesheets" ON "voorman"."timesheet_entries" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "timesheet_entries"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can view machine usage for accessible timesheets" ON "voorman"."machine_usage" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "machine_usage"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can view overtime for accessible timesheets" ON "voorman"."overtime_hours" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "voorman"."timesheets" "t"
  WHERE (("t"."id" = "overtime_hours"."timesheet_id") AND (("t"."foreman_id" = "public"."get_my_staff_id"()) OR "public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role"))))));



CREATE POLICY "Users can view timesheets based on role" ON "voorman"."timesheets" FOR SELECT USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"public"."app_role") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"public"."app_role") OR ("foreman_id" = "public"."get_my_staff_id"()) OR ("auth"."uid"() IS NULL)));



ALTER TABLE "voorman"."foreman_locations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "voorman"."foreman_workers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "voorman"."machine_usage" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "voorman"."overtime_hours" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "voorman"."timesheet_entries" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "voorman"."timesheets" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "app" TO "authenticated";



GRANT USAGE ON SCHEMA "kantoor" TO "authenticated";
GRANT USAGE ON SCHEMA "kantoor" TO "service_role";
GRANT USAGE ON SCHEMA "kantoor" TO "anon";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT USAGE ON SCHEMA "voorman" TO "authenticated";
GRANT USAGE ON SCHEMA "voorman" TO "anon";
GRANT USAGE ON SCHEMA "voorman" TO "service_role";



REVOKE ALL ON FUNCTION "admin"."office_impersonate"("_email" "text") FROM PUBLIC;



GRANT ALL ON FUNCTION "app"."grant_role"("p_user" "uuid", "p_role" "text") TO "authenticated";



GRANT ALL ON FUNCTION "app"."revoke_role"("p_user" "uuid", "p_role" "text") TO "authenticated";

























































































































































GRANT ALL ON FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "service_role";
GRANT ALL ON FUNCTION "kantoor"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "anon";



GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."drop_table_or_view"("schema_name" "text", "object_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."drop_table_or_view"("schema_name" "text", "object_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."drop_table_or_view"("schema_name" "text", "object_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_hourly_rate"("p_function_id" "uuid", "p_is_zzp" boolean, "p_scope" "text", "p_scope_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_my_staff_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_my_staff_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_my_staff_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_roles"("_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_roles"("_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_roles"("_user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") TO "anon";
GRANT ALL ON FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_role"("_email" "text", "_role" "public"."app_role") TO "service_role";



REVOKE ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "anon";
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "service_role";



REVOKE ALL ON FUNCTION "public"."is_admin_or_office"("uid" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."is_admin_or_office"("uid" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin_or_office"("uid" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin_or_office"("uid" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."link_staff_to_user"("staff_email" "text", "auth_user_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."link_staff_to_user"("staff_email" "text", "auth_user_email" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."link_staff_to_user"("staff_email" "text", "auth_user_email" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."lock_timesheet"("_timesheet_id" "uuid", "_locked" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."lock_timesheet"("_timesheet_id" "uuid", "_locked" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."lock_timesheet"("_timesheet_id" "uuid", "_locked" boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."set_timestamp_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."set_timestamp_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_timestamp_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."submit_timesheet"("_timesheet_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."submit_timesheet"("_timesheet_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_timesheet"("_timesheet_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."timesheet_entries_delete"() TO "anon";
GRANT ALL ON FUNCTION "public"."timesheet_entries_delete"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."timesheet_entries_delete"() TO "service_role";



GRANT ALL ON FUNCTION "public"."timesheet_entries_insert"() TO "anon";
GRANT ALL ON FUNCTION "public"."timesheet_entries_insert"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."timesheet_entries_insert"() TO "service_role";



GRANT ALL ON FUNCTION "public"."timesheet_entries_update"() TO "anon";
GRANT ALL ON FUNCTION "public"."timesheet_entries_update"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."timesheet_entries_update"() TO "service_role";



GRANT ALL ON FUNCTION "public"."timesheets_set_foreman"() TO "anon";
GRANT ALL ON FUNCTION "public"."timesheets_set_foreman"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."timesheets_set_foreman"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_pdf_configuration_timestamp"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_pdf_configuration_timestamp"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_pdf_configuration_timestamp"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_saved_emails_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_saved_emails_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_saved_emails_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_timesheets_view"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_timesheets_view"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_timesheets_view"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."v_zzp_invoices_delete"() TO "anon";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_delete"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_delete"() TO "service_role";



GRANT ALL ON FUNCTION "public"."v_zzp_invoices_insert"() TO "anon";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_insert"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_insert"() TO "service_role";



GRANT ALL ON FUNCTION "public"."v_zzp_invoices_update"() TO "anon";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_update"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."v_zzp_invoices_update"() TO "service_role";



GRANT ALL ON FUNCTION "public"."weekly_statement_lines_delete_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."weekly_statement_lines_delete_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."weekly_statement_lines_delete_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."weekly_statement_lines_insert_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."weekly_statement_lines_insert_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."weekly_statement_lines_insert_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."weekly_statements_delete_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."weekly_statements_delete_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."weekly_statements_delete_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."weekly_statements_insert_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."weekly_statements_insert_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."weekly_statements_insert_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."weekly_statements_update_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."weekly_statements_update_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."weekly_statements_update_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."work_orders_insert_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."work_orders_insert_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."work_orders_insert_trigger"() TO "service_role";



GRANT ALL ON FUNCTION "public"."work_orders_update_trigger"() TO "anon";
GRANT ALL ON FUNCTION "public"."work_orders_update_trigger"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."work_orders_update_trigger"() TO "service_role";


















GRANT SELECT ON TABLE "kantoor"."client_portal_users" TO "authenticated";



GRANT SELECT ON TABLE "kantoor"."rate_cards" TO "authenticated";
GRANT SELECT ON TABLE "kantoor"."rate_cards" TO "service_role";
GRANT SELECT ON TABLE "kantoor"."rate_cards" TO "anon";



GRANT ALL ON TABLE "public"."clients" TO "anon";
GRANT ALL ON TABLE "public"."clients" TO "authenticated";
GRANT ALL ON TABLE "public"."clients" TO "service_role";



GRANT ALL ON TABLE "public"."functions" TO "anon";
GRANT ALL ON TABLE "public"."functions" TO "authenticated";
GRANT ALL ON TABLE "public"."functions" TO "service_role";



GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";



GRANT SELECT ON TABLE "kantoor"."v_current_rates" TO "authenticated";
GRANT SELECT ON TABLE "kantoor"."v_current_rates" TO "service_role";
GRANT SELECT ON TABLE "kantoor"."v_current_rates" TO "anon";



GRANT ALL ON TABLE "public"."locations" TO "anon";
GRANT ALL ON TABLE "public"."locations" TO "authenticated";
GRANT ALL ON TABLE "public"."locations" TO "service_role";



GRANT ALL ON TABLE "public"."Voorman" TO "anon";
GRANT ALL ON TABLE "public"."Voorman" TO "authenticated";
GRANT ALL ON TABLE "public"."Voorman" TO "service_role";



GRANT ALL ON SEQUENCE "public"."Voorman_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."Voorman_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."Voorman_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."client_access" TO "anon";
GRANT ALL ON TABLE "public"."client_access" TO "authenticated";
GRANT ALL ON TABLE "public"."client_access" TO "service_role";



GRANT ALL ON TABLE "public"."client_portal_users" TO "anon";
GRANT ALL ON TABLE "public"."client_portal_users" TO "authenticated";
GRANT ALL ON TABLE "public"."client_portal_users" TO "service_role";



GRANT ALL ON TABLE "public"."foreman_locations" TO "anon";
GRANT ALL ON TABLE "public"."foreman_locations" TO "authenticated";
GRANT ALL ON TABLE "public"."foreman_locations" TO "service_role";



GRANT ALL ON TABLE "public"."foreman_workers" TO "anon";
GRANT ALL ON TABLE "public"."foreman_workers" TO "authenticated";
GRANT ALL ON TABLE "public"."foreman_workers" TO "service_role";



GRANT ALL ON TABLE "public"."has_active_column" TO "anon";
GRANT ALL ON TABLE "public"."has_active_column" TO "authenticated";
GRANT ALL ON TABLE "public"."has_active_column" TO "service_role";



GRANT ALL ON TABLE "public"."machine_usage" TO "anon";
GRANT ALL ON TABLE "public"."machine_usage" TO "authenticated";
GRANT ALL ON TABLE "public"."machine_usage" TO "service_role";



GRANT ALL ON TABLE "public"."machines" TO "anon";
GRANT ALL ON TABLE "public"."machines" TO "authenticated";
GRANT ALL ON TABLE "public"."machines" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."user_roles" TO "anon";
GRANT ALL ON TABLE "public"."user_roles" TO "authenticated";
GRANT ALL ON TABLE "public"."user_roles" TO "service_role";



GRANT ALL ON TABLE "public"."me" TO "anon";
GRANT ALL ON TABLE "public"."me" TO "authenticated";
GRANT ALL ON TABLE "public"."me" TO "service_role";



GRANT ALL ON TABLE "public"."overtime_hours" TO "anon";
GRANT ALL ON TABLE "public"."overtime_hours" TO "authenticated";
GRANT ALL ON TABLE "public"."overtime_hours" TO "service_role";



GRANT ALL ON TABLE "public"."pdf_configuration" TO "anon";
GRANT ALL ON TABLE "public"."pdf_configuration" TO "authenticated";
GRANT ALL ON TABLE "public"."pdf_configuration" TO "service_role";



GRANT ALL ON TABLE "public"."rate_cards" TO "anon";
GRANT ALL ON TABLE "public"."rate_cards" TO "authenticated";
GRANT ALL ON TABLE "public"."rate_cards" TO "service_role";



GRANT ALL ON TABLE "public"."saved_emails" TO "anon";
GRANT ALL ON TABLE "public"."saved_emails" TO "authenticated";
GRANT ALL ON TABLE "public"."saved_emails" TO "service_role";



GRANT ALL ON TABLE "public"."staff" TO "anon";
GRANT ALL ON TABLE "public"."staff" TO "authenticated";
GRANT ALL ON TABLE "public"."staff" TO "service_role";



GRANT ALL ON TABLE "public"."timesheet_entries" TO "anon";
GRANT ALL ON TABLE "public"."timesheet_entries" TO "authenticated";
GRANT ALL ON TABLE "public"."timesheet_entries" TO "service_role";



GRANT ALL ON TABLE "public"."timesheets" TO "anon";
GRANT ALL ON TABLE "public"."timesheets" TO "authenticated";
GRANT ALL ON TABLE "public"."timesheets" TO "service_role";



GRANT ALL ON TABLE "public"."timesheets_orphaned_backup" TO "anon";
GRANT ALL ON TABLE "public"."timesheets_orphaned_backup" TO "authenticated";
GRANT ALL ON TABLE "public"."timesheets_orphaned_backup" TO "service_role";



GRANT ALL ON TABLE "public"."v_current_rates" TO "anon";
GRANT ALL ON TABLE "public"."v_current_rates" TO "authenticated";
GRANT ALL ON TABLE "public"."v_current_rates" TO "service_role";



GRANT ALL ON TABLE "public"."v_foreman_locations" TO "anon";
GRANT ALL ON TABLE "public"."v_foreman_locations" TO "authenticated";
GRANT ALL ON TABLE "public"."v_foreman_locations" TO "service_role";



GRANT ALL ON TABLE "public"."v_foreman_workers" TO "anon";
GRANT ALL ON TABLE "public"."v_foreman_workers" TO "authenticated";
GRANT ALL ON TABLE "public"."v_foreman_workers" TO "service_role";



GRANT ALL ON TABLE "public"."v_functions" TO "anon";
GRANT ALL ON TABLE "public"."v_functions" TO "authenticated";
GRANT ALL ON TABLE "public"."v_functions" TO "service_role";



GRANT ALL ON TABLE "public"."v_machine_usage" TO "anon";
GRANT ALL ON TABLE "public"."v_machine_usage" TO "authenticated";
GRANT ALL ON TABLE "public"."v_machine_usage" TO "service_role";



GRANT ALL ON TABLE "public"."v_machines" TO "anon";
GRANT ALL ON TABLE "public"."v_machines" TO "authenticated";
GRANT ALL ON TABLE "public"."v_machines" TO "service_role";



GRANT ALL ON TABLE "public"."v_overtime_hours" TO "anon";
GRANT ALL ON TABLE "public"."v_overtime_hours" TO "authenticated";
GRANT ALL ON TABLE "public"."v_overtime_hours" TO "service_role";



GRANT ALL ON TABLE "public"."v_rate_cards" TO "anon";
GRANT ALL ON TABLE "public"."v_rate_cards" TO "authenticated";
GRANT ALL ON TABLE "public"."v_rate_cards" TO "service_role";



GRANT ALL ON TABLE "public"."v_saved_emails" TO "anon";
GRANT ALL ON TABLE "public"."v_saved_emails" TO "authenticated";
GRANT ALL ON TABLE "public"."v_saved_emails" TO "service_role";



GRANT ALL ON TABLE "public"."v_staff" TO "anon";
GRANT ALL ON TABLE "public"."v_staff" TO "authenticated";
GRANT ALL ON TABLE "public"."v_staff" TO "service_role";



GRANT ALL ON TABLE "public"."v_timesheet_entries" TO "anon";
GRANT ALL ON TABLE "public"."v_timesheet_entries" TO "authenticated";
GRANT ALL ON TABLE "public"."v_timesheet_entries" TO "service_role";



GRANT ALL ON TABLE "public"."v_weekly_statement_lines" TO "anon";
GRANT ALL ON TABLE "public"."v_weekly_statement_lines" TO "authenticated";
GRANT ALL ON TABLE "public"."v_weekly_statement_lines" TO "service_role";



GRANT ALL ON TABLE "public"."v_weekly_statements" TO "anon";
GRANT ALL ON TABLE "public"."v_weekly_statements" TO "authenticated";
GRANT ALL ON TABLE "public"."v_weekly_statements" TO "service_role";



GRANT ALL ON TABLE "public"."v_zzp_invoices" TO "anon";
GRANT ALL ON TABLE "public"."v_zzp_invoices" TO "authenticated";
GRANT ALL ON TABLE "public"."v_zzp_invoices" TO "service_role";



GRANT ALL ON TABLE "public"."weekly_statement_lines" TO "anon";
GRANT ALL ON TABLE "public"."weekly_statement_lines" TO "authenticated";
GRANT ALL ON TABLE "public"."weekly_statement_lines" TO "service_role";



GRANT ALL ON TABLE "public"."weekly_statements" TO "anon";
GRANT ALL ON TABLE "public"."weekly_statements" TO "authenticated";
GRANT ALL ON TABLE "public"."weekly_statements" TO "service_role";



GRANT ALL ON TABLE "public"."work_orders" TO "anon";
GRANT ALL ON TABLE "public"."work_orders" TO "authenticated";
GRANT ALL ON TABLE "public"."work_orders" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































RESET ALL;
