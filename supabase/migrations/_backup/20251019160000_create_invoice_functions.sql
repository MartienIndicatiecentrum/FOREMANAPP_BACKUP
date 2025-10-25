-- Create function to get work order data for invoice
CREATE OR REPLACE FUNCTION get_work_order_for_invoice(work_order_id UUID)
RETURNS TABLE (
  id UUID,
  work_order_number TEXT,
  status TEXT,
  total_costs NUMERIC,
  btw_percentage NUMERIC,
  btw_amount NUMERIC,
  total_including_btw NUMERIC,
  approved_at TIMESTAMPTZ,
  week_number INTEGER,
  year INTEGER,
  week_start DATE,
  week_end DATE,
  project_name TEXT,
  client_name TEXT
) 
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT 
    wo.id,
    wo.work_order_number,
    wo.status,
    wo.total_costs,
    wo.btw_percentage,
    wo.btw_amount,
    wo.total_including_btw,
    wo.approved_at,
    ws.week_number,
    ws.year,
    ws.week_start,
    ws.week_end,
    p.name as project_name,
    c.name as client_name
  FROM kantoor.work_orders wo
  INNER JOIN kantoor.weekly_statements ws ON wo.weekly_statement_id = ws.id
  INNER JOIN kantoor.projects p ON ws.project_id = p.id
  INNER JOIN kantoor.clients c ON p.client_id = c.id
  WHERE wo.id = work_order_id;
$$;

-- Create function to update work order as sent
CREATE OR REPLACE FUNCTION update_work_order_sent(work_order_id UUID)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  UPDATE kantoor.work_orders 
  SET 
    sent_at = NOW(),
    status = 'SENT'
  WHERE id = work_order_id;
$$;
