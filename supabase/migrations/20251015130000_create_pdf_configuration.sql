-- PDF Configuration Table
-- Stores all customizable PDF settings including logo, colors, rates, and text templates

CREATE TABLE IF NOT EXISTS public.pdf_configuration (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Company Information
    company_name TEXT NOT NULL DEFAULT 'ForemanApp',
    company_logo_url TEXT,
    company_address TEXT,
    company_phone TEXT,
    company_email TEXT,
    company_website TEXT,

    -- PDF Layout Settings
    header_color TEXT NOT NULL DEFAULT '#2563eb', -- blue-600
    accent_color TEXT NOT NULL DEFAULT '#3b82f6', -- blue-500
    text_color TEXT NOT NULL DEFAULT '#1f2937', -- gray-800

    -- Font Settings
    title_font_size INTEGER NOT NULL DEFAULT 18,
    header_font_size INTEGER NOT NULL DEFAULT 14,
    body_font_size INTEGER NOT NULL DEFAULT 10,
    small_font_size INTEGER NOT NULL DEFAULT 8,

    -- Rate Settings
    regular_hourly_rate DECIMAL(10,2) NOT NULL DEFAULT 50.00,
    zzp_hourly_rate DECIMAL(10,2) NOT NULL DEFAULT 75.00,
    overtime_multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.5,
    weekend_multiplier DECIMAL(3,2) NOT NULL DEFAULT 2.0,

    -- Text Templates
    pdf_title TEXT NOT NULL DEFAULT 'Dagstaat',
    worker_section_title TEXT NOT NULL DEFAULT 'Medewerkers & Kosten',
    equipment_section_title TEXT NOT NULL DEFAULT 'Overig Materieel',
    total_section_title TEXT NOT NULL DEFAULT 'Totaal Overzicht',
    notes_section_title TEXT NOT NULL DEFAULT 'Opmerkingen',

    -- Labels
    label_client TEXT NOT NULL DEFAULT 'Klant',
    label_project TEXT NOT NULL DEFAULT 'Project',
    label_location TEXT NOT NULL DEFAULT 'Locatie',
    label_status TEXT NOT NULL DEFAULT 'Status',
    label_function TEXT NOT NULL DEFAULT 'Functie',
    label_hours TEXT NOT NULL DEFAULT 'Uren',
    label_break TEXT NOT NULL DEFAULT 'Pauze',
    label_rate TEXT NOT NULL DEFAULT 'Tarief',
    label_cost TEXT NOT NULL DEFAULT 'Kosten',
    label_overtime TEXT NOT NULL DEFAULT 'Overuren',
    label_notes TEXT NOT NULL DEFAULT 'Bijzonderheden',
    label_total_hours TEXT NOT NULL DEFAULT 'Totaal Uren',
    label_total_cost TEXT NOT NULL DEFAULT 'Totale Kosten',

    -- Status Labels
    status_draft TEXT NOT NULL DEFAULT 'Concept',
    status_submitted TEXT NOT NULL DEFAULT 'Opgeslagen',
    status_locked TEXT NOT NULL DEFAULT 'Vergrendeld',

    -- Footer Settings
    show_footer BOOLEAN NOT NULL DEFAULT true,
    footer_text TEXT,
    show_page_numbers BOOLEAN NOT NULL DEFAULT true,

    -- Visibility Settings
    show_rates BOOLEAN NOT NULL DEFAULT true,
    show_costs BOOLEAN NOT NULL DEFAULT true,
    show_break_minutes BOOLEAN NOT NULL DEFAULT true,
    show_overtime BOOLEAN NOT NULL DEFAULT true,
    show_zzp_badge BOOLEAN NOT NULL DEFAULT true,

    -- Metadata
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES auth.users(id)
);

-- Create single row constraint (only one configuration allowed)
DROP INDEX IF EXISTS pdf_configuration_singleton;
CREATE UNIQUE INDEX pdf_configuration_singleton ON public.pdf_configuration ((true));

-- Insert default configuration
INSERT INTO public.pdf_configuration (id)
VALUES ('00000000-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

-- RLS Policies
ALTER TABLE public.pdf_configuration ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can view PDF configuration" ON public.pdf_configuration;
DROP POLICY IF EXISTS "OFFICE and ADMIN can update PDF configuration" ON public.pdf_configuration;

-- Everyone can read PDF configuration
CREATE POLICY "Anyone can view PDF configuration"
    ON public.pdf_configuration
    FOR SELECT
    USING (true);

-- Only OFFICE and ADMIN can update PDF configuration
CREATE POLICY "OFFICE and ADMIN can update PDF configuration"
    ON public.pdf_configuration
    FOR UPDATE
    USING (
        public.has_role(auth.uid(), 'OFFICE') OR
        public.has_role(auth.uid(), 'ADMIN')
    )
    WITH CHECK (
        public.has_role(auth.uid(), 'OFFICE') OR
        public.has_role(auth.uid(), 'ADMIN')
    );

-- Create function to update timestamp
CREATE OR REPLACE FUNCTION public.update_pdf_configuration_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    NEW.updated_by = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS update_pdf_configuration_timestamp ON public.pdf_configuration;
CREATE TRIGGER update_pdf_configuration_timestamp
    BEFORE UPDATE ON public.pdf_configuration
    FOR EACH ROW
    EXECUTE FUNCTION public.update_pdf_configuration_timestamp();

COMMENT ON TABLE public.pdf_configuration IS 'PDF generation configuration with customizable settings for company info, styling, rates, and text templates';
