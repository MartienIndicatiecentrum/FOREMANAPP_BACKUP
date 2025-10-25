-- Create a view in public schema that references kantoor.work_orders
CREATE OR REPLACE VIEW public.work_orders AS
SELECT 
  id,
  weekly_statement_id,
  work_order_number,
  work_order_date,
  project_id,
  client_id,
  status,
  total_hours,
  total_staff_costs,
  total_machine_costs,
  total_overtime_costs,
  total_costs,
  btw_percentage,
  btw_amount,
  total_including_btw,
  sent_at,
  approved_at,
  rejected_at,
  expiry_date,
  approved_by_client_user_id,
  rejection_reason,
  rejection_notes,
  signature_url,
  signature_metadata,
  notes,
  internal_notes,
  attachments,
  created_at,
  updated_at,
  created_by
FROM kantoor.work_orders;

-- Create a view for weekly_statements
CREATE OR REPLACE VIEW public.weekly_statements AS
SELECT 
  id,
  project_id,
  week_number,
  year,
  week_start,
  week_end,
  status,
  total_hours,
  total_staff_costs,
  total_machine_costs,
  total_overtime_costs,
  total_costs,
  btw_percentage,
  btw_amount,
  total_including_btw,
  payment_date,
  payment_reference,
  notes,
  internal_notes,
  attachments,
  created_at,
  updated_at,
  created_by,
  approved_by,
  approved_at
FROM kantoor.weekly_statements;

-- Create a view for projects
CREATE OR REPLACE VIEW public.projects AS
SELECT 
  id,
  name,
  description,
  client_id,
  start_date,
  end_date,
  status,
  budget,
  created_at,
  updated_at,
  created_by
FROM kantoor.projects;

-- Create a view for clients
CREATE OR REPLACE VIEW public.clients AS
SELECT 
  id,
  name,
  address,
  postal_code,
  city,
  country,
  phone,
  email,
  kvk,
  btw_number,
  created_at,
  updated_at,
  created_by
FROM kantoor.clients;
