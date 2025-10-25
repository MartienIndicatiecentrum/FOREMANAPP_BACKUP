-- Migratie: Koppel overuren en machines aan individuele medewerkers (timesheet_entries)
-- Dit maakt het mogelijk om per medewerker overuren en machines te registreren

-- Stap 1: Voeg timesheet_entry_id kolom toe aan machine_usage tabel
ALTER TABLE public.machine_usage
ADD COLUMN IF NOT EXISTS timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE;

-- Stap 2: Voeg timesheet_entry_id kolom toe aan overtime_hours tabel
ALTER TABLE public.overtime_hours
ADD COLUMN IF NOT EXISTS timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE;

-- Stap 3: Voeg indexes toe voor betere performance
CREATE INDEX IF NOT EXISTS idx_machine_usage_entry_id ON public.machine_usage(timesheet_entry_id);
CREATE INDEX IF NOT EXISTS idx_overtime_hours_entry_id ON public.overtime_hours(timesheet_entry_id);

-- Stap 4: Voeg dag kolom toe aan overtime_hours voor specifieke dag registratie
ALTER TABLE public.overtime_hours
ADD COLUMN IF NOT EXISTS day TEXT CHECK (day IN ('Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'));

-- Stap 5: Wijzig overtime_hours structuur voor uren en minuten
ALTER TABLE public.overtime_hours
ADD COLUMN IF NOT EXISTS hours INTEGER DEFAULT 0 CHECK (hours >= 0 AND hours <= 24);

ALTER TABLE public.overtime_hours
ADD COLUMN IF NOT EXISTS minutes INTEGER DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 59);

-- Stap 6: Voeg confirmed status toe
ALTER TABLE public.machine_usage
ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT false;

ALTER TABLE public.overtime_hours
ADD COLUMN IF NOT EXISTS confirmed BOOLEAN DEFAULT false;

-- Stap 7: Update comments voor documentatie
COMMENT ON COLUMN public.machine_usage.timesheet_entry_id IS 'Koppeling naar specifieke medewerker entry (optioneel). Als NULL, dan geldt voor hele timesheet.';
COMMENT ON COLUMN public.overtime_hours.timesheet_entry_id IS 'Koppeling naar specifieke medewerker entry (optioneel). Als NULL, dan geldt voor hele timesheet.';
COMMENT ON COLUMN public.overtime_hours.day IS 'Dag van de week: Ma, Di, Wo, Do, Vr, Za, Zo';
COMMENT ON COLUMN public.overtime_hours.hours IS 'Aantal overuren (0-24)';
COMMENT ON COLUMN public.overtime_hours.minutes IS 'Aantal minuten (0-59)';

-- Stap 8: Update RLS policies voor machine_usage om entry-based access toe te staan
DROP POLICY IF EXISTS "Users can view machine usage for accessible timesheets" ON public.machine_usage;
CREATE POLICY "Users can view machine usage for accessible timesheets"
    ON public.machine_usage
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = machine_usage.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );

-- Stap 9: Update RLS policies voor overtime_hours om entry-based access toe te staan
DROP POLICY IF EXISTS "Users can view overtime hours for accessible timesheets" ON public.overtime_hours;
CREATE POLICY "Users can view overtime hours for accessible timesheets"
    ON public.overtime_hours
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );
