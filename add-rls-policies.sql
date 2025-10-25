-- RLS Policies for Authenticated Users - Full Access
-- This grants authenticated users full read/write access to all tables

-- Profiles
CREATE POLICY "Authenticated users can read all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert profiles" ON public.profiles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update profiles" ON public.profiles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete profiles" ON public.profiles FOR DELETE TO authenticated USING (true);

-- User Roles
CREATE POLICY "Authenticated users can read all user_roles" ON public.user_roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert user_roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update user_roles" ON public.user_roles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete user_roles" ON public.user_roles FOR DELETE TO authenticated USING (true);

-- Clients
CREATE POLICY "Authenticated users can read all clients" ON public.clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert clients" ON public.clients FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update clients" ON public.clients FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete clients" ON public.clients FOR DELETE TO authenticated USING (true);

-- Projects
CREATE POLICY "Authenticated users can read all projects" ON public.projects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update projects" ON public.projects FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete projects" ON public.projects FOR DELETE TO authenticated USING (true);

-- Locations
CREATE POLICY "Authenticated users can read all locations" ON public.locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert locations" ON public.locations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update locations" ON public.locations FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete locations" ON public.locations FOR DELETE TO authenticated USING (true);

-- Functions
CREATE POLICY "Authenticated users can read all functions" ON public.functions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert functions" ON public.functions FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update functions" ON public.functions FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete functions" ON public.functions FOR DELETE TO authenticated USING (true);

-- Machines
CREATE POLICY "Authenticated users can read all machines" ON public.machines FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert machines" ON public.machines FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update machines" ON public.machines FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete machines" ON public.machines FOR DELETE TO authenticated USING (true);

-- Staff
CREATE POLICY "Authenticated users can read all staff" ON public.staff FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert staff" ON public.staff FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update staff" ON public.staff FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete staff" ON public.staff FOR DELETE TO authenticated USING (true);

-- Rate Cards
CREATE POLICY "Authenticated users can read all rate_cards" ON public.rate_cards FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert rate_cards" ON public.rate_cards FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update rate_cards" ON public.rate_cards FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete rate_cards" ON public.rate_cards FOR DELETE TO authenticated USING (true);

-- Timesheets
CREATE POLICY "Authenticated users can read all timesheets" ON public.timesheets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert timesheets" ON public.timesheets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update timesheets" ON public.timesheets FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete timesheets" ON public.timesheets FOR DELETE TO authenticated USING (true);

-- Timesheet Entries
CREATE POLICY "Authenticated users can read all timesheet_entries" ON public.timesheet_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert timesheet_entries" ON public.timesheet_entries FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update timesheet_entries" ON public.timesheet_entries FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete timesheet_entries" ON public.timesheet_entries FOR DELETE TO authenticated USING (true);

-- Weekly Statements
CREATE POLICY "Authenticated users can read all weekly_statements" ON public.weekly_statements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert weekly_statements" ON public.weekly_statements FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update weekly_statements" ON public.weekly_statements FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete weekly_statements" ON public.weekly_statements FOR DELETE TO authenticated USING (true);

-- Work Orders
CREATE POLICY "Authenticated users can read all work_orders" ON public.work_orders FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert work_orders" ON public.work_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update work_orders" ON public.work_orders FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete work_orders" ON public.work_orders FOR DELETE TO authenticated USING (true);

-- Work Order Signatures
CREATE POLICY "Authenticated users can read all work_order_signatures" ON public.work_order_signatures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert work_order_signatures" ON public.work_order_signatures FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update work_order_signatures" ON public.work_order_signatures FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete work_order_signatures" ON public.work_order_signatures FOR DELETE TO authenticated USING (true);

-- Client Portal Users
CREATE POLICY "Authenticated users can read all client_portal_users" ON public.client_portal_users FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert client_portal_users" ON public.client_portal_users FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update client_portal_users" ON public.client_portal_users FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete client_portal_users" ON public.client_portal_users FOR DELETE TO authenticated USING (true);

-- Client Access
CREATE POLICY "Authenticated users can read all client_access" ON public.client_access FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert client_access" ON public.client_access FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update client_access" ON public.client_access FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete client_access" ON public.client_access FOR DELETE TO authenticated USING (true);

-- User Client Access
CREATE POLICY "Authenticated users can read all user_client_access" ON public.user_client_access FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert user_client_access" ON public.user_client_access FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update user_client_access" ON public.user_client_access FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete user_client_access" ON public.user_client_access FOR DELETE TO authenticated USING (true);

-- Machine Usage
CREATE POLICY "Authenticated users can read all machine_usage" ON public.machine_usage FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert machine_usage" ON public.machine_usage FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update machine_usage" ON public.machine_usage FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete machine_usage" ON public.machine_usage FOR DELETE TO authenticated USING (true);

-- Overtime Hours
CREATE POLICY "Authenticated users can read all overtime_hours" ON public.overtime_hours FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert overtime_hours" ON public.overtime_hours FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update overtime_hours" ON public.overtime_hours FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete overtime_hours" ON public.overtime_hours FOR DELETE TO authenticated USING (true);

-- PDF Configuration
CREATE POLICY "Authenticated users can read all pdf_configuration" ON public.pdf_configuration FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert pdf_configuration" ON public.pdf_configuration FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update pdf_configuration" ON public.pdf_configuration FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete pdf_configuration" ON public.pdf_configuration FOR DELETE TO authenticated USING (true);

-- Saved Emails
CREATE POLICY "Authenticated users can read all saved_emails" ON public.saved_emails FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert saved_emails" ON public.saved_emails FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update saved_emails" ON public.saved_emails FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete saved_emails" ON public.saved_emails FOR DELETE TO authenticated USING (true);
