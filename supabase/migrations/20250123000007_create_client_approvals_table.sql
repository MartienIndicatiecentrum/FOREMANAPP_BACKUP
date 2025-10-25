-- Create kantoor schema if it doesn't exist
CREATE SCHEMA IF NOT EXISTS kantoor;

-- Create client_approvals table for audit trail
CREATE TABLE IF NOT EXISTS kantoor.client_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID REFERENCES public.work_orders(id) ON DELETE CASCADE NOT NULL,
  client_portal_user_id UUID REFERENCES auth.users(id) NOT NULL,
  action TEXT CHECK (action IN ('APPROVED', 'REJECTED')) NOT NULL,
  notes TEXT,
  signature_url TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_client_approvals_work_order_id ON kantoor.client_approvals(work_order_id);
CREATE INDEX IF NOT EXISTS idx_client_approvals_user_id ON kantoor.client_approvals(client_portal_user_id);
CREATE INDEX IF NOT EXISTS idx_client_approvals_created_at ON kantoor.client_approvals(created_at DESC);

-- Enable RLS
ALTER TABLE kantoor.client_approvals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for client_approvals
-- Office and Admin can view all approval records
CREATE POLICY "Office and Admin can view all approvals"
ON kantoor.client_approvals FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('OFFICE', 'ADMIN')
  )
);

-- Authenticated users can insert their own approval records
CREATE POLICY "Users can insert their own approvals"
ON kantoor.client_approvals FOR INSERT
TO authenticated
WITH CHECK (client_portal_user_id = auth.uid());

-- Users can view their own approval history
CREATE POLICY "Users can view their own approvals"
ON kantoor.client_approvals FOR SELECT
TO authenticated
USING (client_portal_user_id = auth.uid());

-- Add comment for documentation
COMMENT ON TABLE kantoor.client_approvals IS 'Audit trail for work order approvals and rejections by clients';
COMMENT ON COLUMN kantoor.client_approvals.action IS 'Either APPROVED or REJECTED';
COMMENT ON COLUMN kantoor.client_approvals.signature_url IS 'URL to the stored signature image in Supabase Storage';
COMMENT ON COLUMN kantoor.client_approvals.ip_address IS 'IP address of the client when action was taken';
COMMENT ON COLUMN kantoor.client_approvals.user_agent IS 'Browser user agent string for audit purposes';

-- Grant permissions
GRANT USAGE ON SCHEMA kantoor TO authenticated;
GRANT SELECT, INSERT ON kantoor.client_approvals TO authenticated;
GRANT ALL ON kantoor.client_approvals TO service_role;
