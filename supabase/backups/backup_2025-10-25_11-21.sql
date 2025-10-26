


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


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."calculate_hours_decimal"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.hours_decimal := COALESCE(NEW.regular_hours, 0) + COALESCE(NEW.overtime_hours, 0);
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."calculate_hours_decimal"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."generate_work_order_number"() RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    wo_num TEXT;
BEGIN
    -- Get current year
    year_part := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
    
    -- Get next sequence number
    SELECT nextval('work_order_sequence') INTO sequence_num;
    
    -- Format: WO-YYYY-0001
    wo_num := 'WO-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');
    
    RETURN wo_num;
END;
$$;


ALTER FUNCTION "public"."generate_work_order_number"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") RETURNS TABLE("id" "uuid", "work_order_number" "text", "total_costs" numeric, "btw_percentage" numeric, "btw_amount" numeric, "total_including_btw" numeric, "week_number" integer, "year" integer, "project_name" "text", "client_name" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT
    wo.id,
    wo.work_order_number,
    wo.total_costs,
    wo.btw_percentage,
    wo.btw_amount,
    wo.total_including_btw,
    ws.week_number,
    ws.year,
    p.name AS project_name,
    c.name AS client_name
  FROM public.work_orders wo
  LEFT JOIN public.weekly_statements ws ON wo.weekly_statement_id = ws.id
  LEFT JOIN public.projects p ON ws.project_id = p.id
  LEFT JOIN public.clients c ON p.client_id = c.id
  WHERE wo.id = work_order_id
  AND wo.status = 'APPROVED';
END;
$$;


ALTER FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") IS 'Fetches work order details for invoice email generation';



CREATE OR REPLACE FUNCTION "public"."refresh_overtime_hours_cache"() RETURNS TABLE("column_name" "text", "data_type" "text")
    LANGUAGE "sql"
    AS $$
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_name = 'overtime_hours' 
  AND table_schema = 'public'
  ORDER BY ordinal_position;
$$;


ALTER FUNCTION "public"."refresh_overtime_hours_cache"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  UPDATE public.work_orders
  SET
    status = 'INVOICED',
    invoice_sent_at = NOW(),
    invoice_sent_to_email = invoice_email,
    invoice_number = invoice_num,
    updated_at = NOW()
  WHERE id = work_order_id;
END;
$$;


ALTER FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") IS 'Updates work order status after invoice email is sent';


SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "kantoor"."client_approvals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "work_order_id" "uuid" NOT NULL,
    "client_portal_user_id" "uuid" NOT NULL,
    "action" "text" NOT NULL,
    "notes" "text",
    "signature_url" "text",
    "ip_address" "text",
    "user_agent" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "client_approvals_action_check" CHECK (("action" = ANY (ARRAY['APPROVED'::"text", 'REJECTED'::"text"])))
);


ALTER TABLE "kantoor"."client_approvals" OWNER TO "postgres";


COMMENT ON TABLE "kantoor"."client_approvals" IS 'Audit trail for work order approvals and rejections by clients';



COMMENT ON COLUMN "kantoor"."client_approvals"."action" IS 'Either APPROVED or REJECTED';



COMMENT ON COLUMN "kantoor"."client_approvals"."signature_url" IS 'URL to the stored signature image in Supabase Storage';



COMMENT ON COLUMN "kantoor"."client_approvals"."ip_address" IS 'IP address of the client when action was taken';



COMMENT ON COLUMN "kantoor"."client_approvals"."user_agent" IS 'Browser user agent string for audit purposes';



CREATE TABLE IF NOT EXISTS "public"."clients" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "email" "text",
    "address" "text",
    "kvk" "text",
    "billing_email" "text",
    "contact_phone" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."clients" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."functions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."functions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."locations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "project_id" "uuid",
    "name" "text" NOT NULL,
    "address" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."locations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."machines" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "unit" "text",
    "description" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."machines" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."overtime_hours" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid" NOT NULL,
    "timesheet_entry_id" "uuid",
    "overtime_type" "text" NOT NULL,
    "day" "text",
    "hours" numeric(5,2) DEFAULT 0,
    "minutes" integer DEFAULT 0,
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


ALTER TABLE "public"."overtime_hours" OWNER TO "postgres";


COMMENT ON TABLE "public"."overtime_hours" IS 'Detailed overtime hours tracking per timesheet entry';



COMMENT ON COLUMN "public"."overtime_hours"."overtime_type" IS 'Type of overtime: weekdag (weekday), zaterdag (Saturday), zondag (Sunday), feestdag (holiday)';



COMMENT ON COLUMN "public"."overtime_hours"."day" IS 'Day of the week in Dutch format (Ma, Di, Wo, Do, Vr, Za, Zo)';



COMMENT ON COLUMN "public"."overtime_hours"."confirmed" IS 'Confirmation status for billing and administration';



CREATE TABLE IF NOT EXISTS "public"."projects" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "client_id" "uuid",
    "name" "text" NOT NULL,
    "description" "text",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."projects" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."rate_cards" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "function_id" "uuid",
    "machine_id" "uuid",
    "rate" numeric(10,2) NOT NULL,
    "scope" "text",
    "client_id" "uuid",
    "project_id" "uuid",
    "valid_from" "date" DEFAULT CURRENT_DATE,
    "valid_until" "date",
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."rate_cards" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."rates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "staff_id" "uuid",
    "function_id" "uuid",
    "hourly_rate" numeric(10,2) NOT NULL,
    "effective_date" "date" DEFAULT CURRENT_DATE,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."rates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."staff" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "name" "text" NOT NULL,
    "email" "text",
    "hourly_rate" numeric(10,2),
    "zzp" boolean DEFAULT false,
    "is_active" boolean DEFAULT true,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."staff" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."timesheet_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "timesheet_id" "uuid",
    "staff_id" "uuid",
    "function_id" "uuid",
    "hours_decimal" numeric(5,2),
    "regular_hours" numeric(5,2),
    "overtime_hours" numeric(5,2),
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."timesheet_entries" OWNER TO "postgres";


COMMENT ON COLUMN "public"."timesheet_entries"."hours_decimal" IS 'Total hours (regular_hours + overtime_hours) for compatibility with frontend code';



CREATE TABLE IF NOT EXISTS "public"."timesheets" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "week_number" integer,
    "year" integer,
    "date" "date",
    "location_id" "uuid",
    "project_id" "uuid",
    "foreman_id" "uuid",
    "status" "text" DEFAULT 'DRAFT'::"text",
    "notes" "text",
    "submitted_at" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "approved_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."timesheets" OWNER TO "postgres";


COMMENT ON COLUMN "public"."timesheets"."foreman_id" IS 'References staff.id - the foreman who created this timesheet. Can be NULL for orphaned timesheets.';



CREATE TABLE IF NOT EXISTS "public"."user_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid",
    "role" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "user_roles_role_check" CHECK (("role" = ANY (ARRAY['ADMIN'::"text", 'OFFICE'::"text", 'FOREMAN'::"text", 'CLIENT'::"text"])))
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";


COMMENT ON TABLE "public"."user_roles" IS 'Role-Based Access Control (RBAC) table mapping users to their roles';



COMMENT ON COLUMN "public"."user_roles"."role" IS 'User role: ADMIN, OFFICE, FOREMAN, or CLIENT';



CREATE TABLE IF NOT EXISTS "public"."weekly_statements" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "week_number" integer,
    "year" integer,
    "project_id" "uuid",
    "location_id" "uuid",
    "total_hours" numeric(10,2),
    "total_cost" numeric(10,2),
    "status" "text" DEFAULT 'DRAFT'::"text",
    "notes" "text",
    "week_start" "date",
    "week_end" "date",
    "total_staff_costs" numeric(10,2),
    "total_machine_costs" numeric(10,2),
    "total_costs" numeric(10,2),
    "btw_percentage" numeric(5,2),
    "btw_amount" numeric(10,2),
    "total_including_btw" numeric(10,2),
    "approved_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."weekly_statements" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."work_order_sequence"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."work_order_sequence" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."work_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "work_order_number" "text" NOT NULL,
    "client_id" "uuid",
    "project_id" "uuid",
    "weekly_statement_id" "uuid",
    "status" "text" DEFAULT 'DRAFT'::"text",
    "total_amount" numeric(10,2),
    "description" "text",
    "sent_at" timestamp with time zone,
    "approved_at" timestamp with time zone,
    "rejected_at" timestamp with time zone,
    "invoice_sent_at" timestamp with time zone,
    "invoice_sent_to_email" "text",
    "invoice_number" "text",
    "timesheet_id" "uuid",
    "total_costs" numeric(10,2),
    "total_hours" numeric(10,2),
    "btw_percentage" numeric(5,2),
    "btw_amount" numeric(10,2),
    "total_including_btw" numeric(10,2),
    "expiry_date" "date",
    "verification_code" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."work_orders" OWNER TO "postgres";


ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."clients"
    ADD CONSTRAINT "clients_pkey" PRIMARY KEY ("id");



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



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rates"
    ADD CONSTRAINT "rates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."staff"
    ADD CONSTRAINT "staff_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."timesheets"
    ADD CONSTRAINT "timesheets_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_role_key" UNIQUE ("user_id", "role");



ALTER TABLE ONLY "public"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_work_order_number_key" UNIQUE ("work_order_number");



CREATE INDEX "idx_client_approvals_created_at" ON "kantoor"."client_approvals" USING "btree" ("created_at" DESC);



CREATE INDEX "idx_client_approvals_user_id" ON "kantoor"."client_approvals" USING "btree" ("client_portal_user_id");



CREATE INDEX "idx_client_approvals_work_order_id" ON "kantoor"."client_approvals" USING "btree" ("work_order_id");



CREATE INDEX "idx_overtime_hours_confirmed" ON "public"."overtime_hours" USING "btree" ("confirmed");



CREATE INDEX "idx_overtime_hours_timesheet_entry_id" ON "public"."overtime_hours" USING "btree" ("timesheet_entry_id");



CREATE INDEX "idx_overtime_hours_timesheet_id" ON "public"."overtime_hours" USING "btree" ("timesheet_id");



CREATE INDEX "idx_user_roles_role" ON "public"."user_roles" USING "btree" ("role");



CREATE INDEX "idx_user_roles_user_id" ON "public"."user_roles" USING "btree" ("user_id");



CREATE OR REPLACE TRIGGER "timesheet_entries_hours_decimal_trigger" BEFORE INSERT OR UPDATE OF "regular_hours", "overtime_hours" ON "public"."timesheet_entries" FOR EACH ROW EXECUTE FUNCTION "public"."calculate_hours_decimal"();



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_client_portal_user_id_fkey" FOREIGN KEY ("client_portal_user_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "kantoor"."client_approvals"
    ADD CONSTRAINT "client_approvals_work_order_id_fkey" FOREIGN KEY ("work_order_id") REFERENCES "public"."work_orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_timesheet_entry_id_fkey" FOREIGN KEY ("timesheet_entry_id") REFERENCES "public"."timesheet_entries"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."overtime_hours"
    ADD CONSTRAINT "overtime_hours_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "public"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."projects"
    ADD CONSTRAINT "projects_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id");



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_machine_id_fkey" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id");



ALTER TABLE ONLY "public"."rate_cards"
    ADD CONSTRAINT "rate_cards_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."rates"
    ADD CONSTRAINT "rates_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id");



ALTER TABLE ONLY "public"."rates"
    ADD CONSTRAINT "rates_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_function_id_fkey" FOREIGN KEY ("function_id") REFERENCES "public"."functions"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_staff_id_fkey" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id");



ALTER TABLE ONLY "public"."timesheet_entries"
    ADD CONSTRAINT "timesheet_entries_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "public"."timesheets"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."timesheets"
    ADD CONSTRAINT "timesheets_foreman_id_fkey" FOREIGN KEY ("foreman_id") REFERENCES "public"."staff"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."timesheets"
    ADD CONSTRAINT "timesheets_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id");



ALTER TABLE ONLY "public"."timesheets"
    ADD CONSTRAINT "timesheets_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id");



ALTER TABLE ONLY "public"."weekly_statements"
    ADD CONSTRAINT "weekly_statements_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_timesheet_id_fkey" FOREIGN KEY ("timesheet_id") REFERENCES "public"."timesheets"("id");



ALTER TABLE ONLY "public"."work_orders"
    ADD CONSTRAINT "work_orders_weekly_statement_id_fkey" FOREIGN KEY ("weekly_statement_id") REFERENCES "public"."weekly_statements"("id");



CREATE POLICY "Office and Admin can view all approvals" ON "kantoor"."client_approvals" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."user_roles"
  WHERE (("user_roles"."user_id" = "auth"."uid"()) AND ("user_roles"."role" = ANY (ARRAY['OFFICE'::"text", 'ADMIN'::"text"]))))));



CREATE POLICY "Users can insert their own approvals" ON "kantoor"."client_approvals" FOR INSERT TO "authenticated" WITH CHECK (("client_portal_user_id" = "auth"."uid"()));



CREATE POLICY "Users can view their own approvals" ON "kantoor"."client_approvals" FOR SELECT TO "authenticated" USING (("client_portal_user_id" = "auth"."uid"()));



ALTER TABLE "kantoor"."client_approvals" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "Admins can manage roles" ON "public"."user_roles" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."user_roles" "ur"
  WHERE (("ur"."user_id" = "auth"."uid"()) AND ("ur"."role" = 'ADMIN'::"text")))));



CREATE POLICY "Allow all operations" ON "public"."clients" USING (true);



CREATE POLICY "Allow all operations" ON "public"."functions" USING (true);



CREATE POLICY "Allow all operations" ON "public"."locations" USING (true);



CREATE POLICY "Allow all operations" ON "public"."machines" USING (true);



CREATE POLICY "Allow all operations" ON "public"."projects" USING (true);



CREATE POLICY "Allow all operations" ON "public"."rate_cards" USING (true);



CREATE POLICY "Allow all operations" ON "public"."rates" USING (true);



CREATE POLICY "Allow all operations" ON "public"."staff" USING (true);



CREATE POLICY "Allow all operations" ON "public"."timesheet_entries" USING (true);



CREATE POLICY "Allow all operations" ON "public"."timesheets" USING (true);



CREATE POLICY "Allow all operations" ON "public"."weekly_statements" USING (true);



CREATE POLICY "Allow all operations" ON "public"."work_orders" USING (true);



CREATE POLICY "Allow all operations on overtime_hours" ON "public"."overtime_hours" TO "authenticated", "anon", "service_role" USING (true) WITH CHECK (true);



CREATE POLICY "Users can view their own roles" ON "public"."user_roles" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."clients" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."functions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."locations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."machines" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."overtime_hours" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."projects" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rate_cards" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."rates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."staff" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."timesheet_entries" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."timesheets" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."weekly_statements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."work_orders" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "kantoor" TO "authenticated";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."calculate_hours_decimal"() TO "anon";
GRANT ALL ON FUNCTION "public"."calculate_hours_decimal"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."calculate_hours_decimal"() TO "service_role";



GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "anon";
GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."generate_work_order_number"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_work_order_for_invoice"("work_order_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."refresh_overtime_hours_cache"() TO "anon";
GRANT ALL ON FUNCTION "public"."refresh_overtime_hours_cache"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."refresh_overtime_hours_cache"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_work_order_sent"("work_order_id" "uuid", "invoice_email" "text", "invoice_num" "text") TO "service_role";


















GRANT SELECT,INSERT ON TABLE "kantoor"."client_approvals" TO "authenticated";
GRANT ALL ON TABLE "kantoor"."client_approvals" TO "service_role";



GRANT ALL ON TABLE "public"."clients" TO "anon";
GRANT ALL ON TABLE "public"."clients" TO "authenticated";
GRANT ALL ON TABLE "public"."clients" TO "service_role";



GRANT ALL ON TABLE "public"."functions" TO "anon";
GRANT ALL ON TABLE "public"."functions" TO "authenticated";
GRANT ALL ON TABLE "public"."functions" TO "service_role";



GRANT ALL ON TABLE "public"."locations" TO "anon";
GRANT ALL ON TABLE "public"."locations" TO "authenticated";
GRANT ALL ON TABLE "public"."locations" TO "service_role";



GRANT ALL ON TABLE "public"."machines" TO "anon";
GRANT ALL ON TABLE "public"."machines" TO "authenticated";
GRANT ALL ON TABLE "public"."machines" TO "service_role";



GRANT ALL ON TABLE "public"."overtime_hours" TO "anon";
GRANT ALL ON TABLE "public"."overtime_hours" TO "authenticated";
GRANT ALL ON TABLE "public"."overtime_hours" TO "service_role";



GRANT ALL ON TABLE "public"."projects" TO "anon";
GRANT ALL ON TABLE "public"."projects" TO "authenticated";
GRANT ALL ON TABLE "public"."projects" TO "service_role";



GRANT ALL ON TABLE "public"."rate_cards" TO "anon";
GRANT ALL ON TABLE "public"."rate_cards" TO "authenticated";
GRANT ALL ON TABLE "public"."rate_cards" TO "service_role";



GRANT ALL ON TABLE "public"."rates" TO "anon";
GRANT ALL ON TABLE "public"."rates" TO "authenticated";
GRANT ALL ON TABLE "public"."rates" TO "service_role";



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



GRANT ALL ON TABLE "public"."weekly_statements" TO "anon";
GRANT ALL ON TABLE "public"."weekly_statements" TO "authenticated";
GRANT ALL ON TABLE "public"."weekly_statements" TO "service_role";



GRANT ALL ON SEQUENCE "public"."work_order_sequence" TO "anon";
GRANT ALL ON SEQUENCE "public"."work_order_sequence" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."work_order_sequence" TO "service_role";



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
