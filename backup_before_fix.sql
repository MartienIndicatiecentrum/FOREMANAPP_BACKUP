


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


CREATE SCHEMA IF NOT EXISTS "kantoor";


ALTER SCHEMA "kantoor" OWNER TO "postgres";


COMMENT ON SCHEMA "kantoor" IS 'Kantoor (office) specific tables - rates, statements, invoices';



COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE SCHEMA IF NOT EXISTS "voorman";


ALTER SCHEMA "voorman" OWNER TO "postgres";


COMMENT ON SCHEMA "voorman" IS 'Voorman (foreman) specific tables - timesheets, entries, workers';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "kantoor"."get_work_order_for_invoice"("work_order_id" "uuid") RETURNS TABLE("id" "uuid", "work_order_number" "text", "client_name" "text", "project_name" "text", "total_amount" numeric, "status" "text")
    LANGUAGE "sql" SECURITY DEFINER
    AS $$
  SELECT 
    wo.id,
    wo.work_order_number,
    c.name AS client_name,
    p.name AS project_name,
    wo.total_amount,
    wo.status
  FROM kantoor.work_orders wo
  JOIN public.clients  c ON c.id = wo.client_id
  JOIN public.projects p ON p.id = wo.project_id
  WHERE wo.id = work_order_id;
$$;


ALTER FUNCTION "kantoor"."get_work_order_for_invoice"("work_order_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "kantoor"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text" DEFAULT NULL::"text", "invoice_num" "text" DEFAULT NULL::"text") RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    AS $$
  UPDATE kantoor.work_orders 
  SET status               = 'INVOICED',
      invoice_sent_at      = NOW(),
      invoice_sent_to_email= invoice_email,
      invoice_number       = invoice_num,
      updated_at           = NOW()
  WHERE id = work_order_id;
$$;


ALTER FUNCTION "kantoor"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."can_access_schema"("schema_name" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF schema_name = 'voorman' THEN
    RETURN auth.uid() IS NOT NULL;

  ELSIF schema_name = 'kantoor' THEN
    RETURN public.has_role(auth.uid(), 'OFFICE')
        OR public.has_role(auth.uid(), 'ADMIN');

  ELSIF schema_name = 'public' THEN
    RETURN TRUE;

  ELSE
    RETURN FALSE;
  END IF;
END;
$$;


ALTER FUNCTION "public"."can_access_schema"("schema_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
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
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_role"("user_id" "uuid", "role_name" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles ur
    WHERE ur.user_id = user_id
      AND ur.role    = role_name
  );
END;
$$;


ALTER FUNCTION "public"."has_role"("user_id" "uuid", "role_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."sync_new_user_to_profile"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public', 'auth', 'pg_temp'
    AS $$
DECLARE
  _email     text := COALESCE(NEW.email, NEW.raw_user_meta_data->>'email', '');
  _full_name text := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
BEGIN
  BEGIN
    INSERT INTO public.profiles (id, email, full_name, created_at)
    VALUES (NEW.id, _email, _full_name, now())
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION WHEN others THEN
    INSERT INTO public._profile_sync_errors (user_id, err, payload)
    VALUES (NEW.id, SQLERRM, to_jsonb(NEW));
    RETURN NEW; -- signup niet blokkeren
  END;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."sync_new_user_to_profile"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "kantoor"."client_access" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "client_id" "uuid",
    "user_id" "uuid",
    "access_level" "text" DEFAULT 'READ'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "client_access_access_level_check" CHECK (("access_level" = ANY (ARRAY['READ'::"text", 'WRITE'::"text", 'ADMIN'::"text"])))
);


ALTER TABLE "kantoor"."client_access" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "kantoor"."client_approvals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "work_order_id" "uuid",
    "client_portal_user_id" "uuid",
    "action" "text" NOT NULL,
    "notes" "text",
    "signature_url" "text",
    "ip_address" "inet",
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "client_approvals_action_check" CHECK (("action" = ANY (ARRAY['APPROVED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "kantoor"."client_approvals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "kantoor"."weekly_statements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "week_number" integer NOT NULL,
    "year" integer NOT NULL,
    "project_id" "uuid",
    "total_hours" numeric(10,2),
    "total_amount" numeric(10,2),
    "status" "text" DEFAULT 'DRAFT'::"text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "weekly_statements_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SENT'::"text", 'APPROVED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "kantoor"."weekly_statements" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "kantoor"."work_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "work_order_number" "text" NOT NULL,
    "client_id" "uuid",
    "project_id" "uuid",
    "status" "text" DEFAULT 'DRAFT'::"text",
    "total_amount" numeric(10,2),
    "sent_at" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "rejected_at" timestamp with time zone,
    "invoice_sent_at" timestamp with time zone,
    "invoice_sent_to_email" "text",
    "invoice_number" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "work_orders_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SENT'::"text", 'APPROVED'::"text", 'REJECTED'::"text", 'EXPIRED'::"text", 'INVOICED'::"text"])))
);


ALTER TABLE "kantoor"."work_orders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."_profile_sync_errors" (
    "id" bigint NOT NULL,
    "user_id" "uuid",
    "err" "text",
    "payload" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."_profile_sync_errors" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."_profile_sync_errors_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."_profile_sync_errors_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."_profile_sync_errors_id_seq" OWNED BY "public"."_profile_sync_errors"."id";



CREATE TABLE IF NOT EXISTS "public"."clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "email" "text",
    "address" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."clients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."functions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."functions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text",
    "full_name" "text",
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "client_id" "uuid",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "email" "text",
    "hourly_rate" numeric(10,2),
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."timesheet_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid",
    "staff_id" "uuid",
    "project_id" "uuid",
    "function_id" "uuid",
    "date" "date" NOT NULL,
    "hours" numeric(5,2) DEFAULT 0 NOT NULL,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."timesheet_entries" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."timesheets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "week_number" integer NOT NULL,
    "year" integer NOT NULL,
    "status" "text" DEFAULT 'DRAFT'::"text",
    "submitted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "timesheets_status_check" CHECK (("status" = ANY (ARRAY['DRAFT'::"text", 'SUBMITTED'::"text", 'APPROVED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "public"."timesheets" OWNER TO "postgres";


COMMENT ON COLUMN "public"."timesheets"."submitted_at" IS 'Timestamp when the timesheet was submitted (status changed to SUBMITTED)';



CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "role" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "user_roles_role_check" CHECK (("role" = ANY (ARRAY['ADMIN'::"text", 'OFFICE'::"text", 'FOREMAN'::"text", 'CLIENT'::"text"])))
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


ALTER TABLE ONLY "public"."_profile_sync_errors" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."_profile_sync_errors_id_seq"'::"regclass");



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_work_order_number_key" UNIQUE ("work_order_number");



ALTER TABLE ONLY "public"."_profile_sync_errors"
    ADD CONSTRAINT "_profile_sync_errors_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."functions"
    ADD CONSTRAINT "functions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."timesheets"
    ADD CONSTRAINT "timesheets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "uq_user_roles" UNIQUE ("user_id", "role");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_client_approvals_user" ON "kantoor"."client_approvals" USING "btree" ("client_portal_user_id");



CREATE INDEX "idx_client_approvals_wo" ON "kantoor"."client_approvals" USING "btree" ("work_order_id");



CREATE INDEX "idx_work_orders_client" ON "kantoor"."work_orders" USING "btree" ("client_id");



CREATE INDEX "idx_work_orders_number" ON "kantoor"."work_orders" USING "btree" ("work_order_number");



CREATE INDEX "idx_work_orders_project" ON "kantoor"."work_orders" USING "btree" ("project_id");



CREATE INDEX "idx_work_orders_status" ON "kantoor"."work_orders" USING "btree" ("status");



CREATE INDEX "idx_timesheet_entries_date" ON "public"."timesheet_entries" USING "btree" ("date");



CREATE INDEX "idx_timesheet_entries_project" ON "public"."timesheet_entries" USING "btree" ("project_id");



CREATE INDEX "idx_timesheet_entries_staff" ON "public"."timesheet_entries" USING "btree" ("staff_id");



CREATE INDEX "idx_timesheet_entries_timesheet" ON "public"."timesheet_entries" USING "btree" ("timesheet_id");



CREATE INDEX "idx_timesheets_status" ON "public"."timesheets" USING "btree" ("status");



CREATE INDEX "idx_timesheets_submitted_at" ON "public"."timesheets" USING "btree" ("submitted_at");



CREATE INDEX "idx_timesheets_week_year" ON "public"."timesheets" USING "btree" ("week_number", "year");



CREATE OR REPLACE TRIGGER "update_client_access_updated_at" BEFORE UPDATE ON "kantoor"."client_access" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_weekly_statements_updated_at" BEFORE UPDATE ON "kantoor"."weekly_statements" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_work_orders_updated_at" BEFORE UPDATE ON "kantoor"."work_orders" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_clients_updated_at" BEFORE UPDATE ON "public"."clients" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_functions_updated_at" BEFORE UPDATE ON "public"."functions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_projects_updated_at" BEFORE UPDATE ON "public"."projects" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_staff_updated_at" BEFORE UPDATE ON "public"."staff" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_timesheet_entries_updated_at" BEFORE UPDATE ON "public"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_timesheets_updated_at" BEFORE UPDATE ON "public"."timesheets" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "kantoor"."client_access"
    ADD CONSTRAINT "client_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_client_portal_user_id_fkey" FOREIGN KEY ("client_portal_user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "kantoor"."work_orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "kantoor"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "kantoor"."work_orders"
    ADD CONSTRAINT "work_orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "public"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Allow authenticated users to read client_approvals" ON "kantoor"."client_approvals" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read work_orders" ON "kantoor"."work_orders" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow office users to manage client_approvals" ON "kantoor"."client_approvals" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"text") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"text")));



CREATE POLICY "Allow office users to manage work_orders" ON "kantoor"."work_orders" TO "authenticated" USING (("public"."has_role"("auth"."uid"(), 'OFFICE'::"text") OR "public"."has_role"("auth"."uid"(), 'ADMIN'::"text")));



ALTER TABLE "kantoor"."client_access" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."client_approvals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."weekly_statements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "kantoor"."work_orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Allow authenticated users to read clients" ON "public"."clients" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read functions" ON "public"."functions" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read projects" ON "public"."projects" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read staff" ON "public"."staff" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read timesheet_entries" ON "public"."timesheet_entries" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated users to read timesheets" ON "public"."timesheets" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow insert from auth trigger" ON "public"."profiles" FOR INSERT WITH CHECK (true);



CREATE POLICY "Authenticated users can insert own profile during signup" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Authenticated users can insert own role during signup" ON "public"."user_roles" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."clients" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."functions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."timesheet_entries" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."timesheets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "kantoor" TO "authenticated";
GRANT USAGE ON SCHEMA "kantoor" TO "service_role";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT USAGE ON SCHEMA "voorman" TO "authenticated";
GRANT USAGE ON SCHEMA "voorman" TO "anon";
GRANT USAGE ON SCHEMA "voorman" TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."can_access_schema"("schema_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."has_role"("user_id" "uuid", "role_name" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."has_role"("user_id" "uuid", "role_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_role"("user_id" "uuid", "role_name" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."sync_new_user_to_profile"() TO "anon";
GRANT ALL ON FUNCTION "public"."sync_new_user_to_profile"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_new_user_to_profile"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";


















GRANT ALL ON TABLE "public"."_profile_sync_errors" TO "anon";
GRANT ALL ON TABLE "public"."_profile_sync_errors" TO "authenticated";
GRANT ALL ON TABLE "public"."_profile_sync_errors" TO "service_role";



GRANT ALL ON SEQUENCE "public"."_profile_sync_errors_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."_profile_sync_errors_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."_profile_sync_errors_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."clients" TO "anon";
GRANT ALL ON TABLE "public"."clients" TO "authenticated";
GRANT ALL ON TABLE "public"."clients" TO "service_role";



GRANT ALL ON TABLE "public"."functions" TO "anon";
GRANT ALL ON TABLE "public"."functions" TO "authenticated";
GRANT ALL ON TABLE "public"."functions" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";



GRANT ALL ON TABLE "public"."staff" TO "anon";
GRANT ALL ON TABLE "public"."staff" TO "authenticated";
GRANT ALL ON TABLE "public"."staff" TO "service_role";



GRANT ALL ON TABLE "public"."timesheet_entries" TO "anon";
GRANT ALL ON TABLE "public"."timesheet_entries" TO "authenticated";
GRANT ALL ON TABLE "public"."timesheet_entries" TO "service_role";



GRANT ALL ON TABLE "public"."timesheets" TO "anon";
GRANT ALL ON TABLE "public"."timesheets" TO "authenticated";
GRANT ALL ON TABLE "public"."timesheets" TO "service_role";



GRANT ALL ON TABLE "public"."user_roles" TO "anon";
GRANT ALL ON TABLE "public"."user_roles" TO "authenticated";
GRANT ALL ON TABLE "public"."user_roles" TO "service_role";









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
