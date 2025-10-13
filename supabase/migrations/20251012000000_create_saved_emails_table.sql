-- Create saved_emails table for storing frequently used email addresses
CREATE TABLE IF NOT EXISTS saved_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  label VARCHAR(255), -- Optional label/name for the email
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- Link to user who saved it
  usage_count INTEGER DEFAULT 1 -- Track how often it's been used
);

-- Create index for faster email lookups
CREATE INDEX IF NOT EXISTS idx_saved_emails_email ON saved_emails(email);
CREATE INDEX IF NOT EXISTS idx_saved_emails_user_id ON saved_emails(user_id);

-- Enable RLS
ALTER TABLE saved_emails ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own saved emails
CREATE POLICY "Users can view own saved emails"
  ON saved_emails
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own saved emails
CREATE POLICY "Users can insert own saved emails"
  ON saved_emails
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own saved emails
CREATE POLICY "Users can update own saved emails"
  ON saved_emails
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Users can delete their own saved emails
CREATE POLICY "Users can delete own saved emails"
  ON saved_emails
  FOR DELETE
  USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_saved_emails_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
CREATE TRIGGER update_saved_emails_timestamp
  BEFORE UPDATE ON saved_emails
  FOR EACH ROW
  EXECUTE FUNCTION update_saved_emails_updated_at();
