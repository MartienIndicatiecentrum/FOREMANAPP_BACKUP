-- Create function to get work order details for invoice
CREATE OR REPLACE FUNCTION get_work_order_for_invoice(work_order_id UUID)
RETURNS TABLE (
  id UUID,
  work_order_number TEXT,
  total_costs DECIMAL,
  btw_percentage DECIMAL,
  btw_amount DECIMAL,
  total_including_btw DECIMAL,
  week_number INTEGER,
  year INTEGER,
  project_name TEXT,
  client_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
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

-- Create function to update work order after invoice sent
CREATE OR REPLACE FUNCTION update_work_order_sent(
  work_order_id UUID,
  invoice_email TEXT,
  invoice_num TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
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

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_work_order_for_invoice(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_work_order_sent(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_work_order_for_invoice(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION update_work_order_sent(UUID, TEXT, TEXT) TO service_role;

-- Add comment for documentation
COMMENT ON FUNCTION get_work_order_for_invoice IS 'Fetches work order details for invoice email generation';
COMMENT ON FUNCTION update_work_order_sent IS 'Updates work order status after invoice email is sent';
