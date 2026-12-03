-- ============================================================
-- SICKLESIGHT: Supabase Schema & 24-Hour Automated Cleanup
-- Run this in your Supabase Project -> SQL Editor
-- ============================================================

-- 1. Create the analyses table
CREATE TABLE IF NOT EXISTS public.analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    patient_id TEXT NOT NULL,
    patient_name TEXT,
    age INT,
    gender TEXT,
    smear_image_url TEXT,
    diagnostic_result TEXT NOT NULL,       -- 'POSITIVE' or 'NEGATIVE'
    calibrated_prob FLOAT,
    sickle_count INT DEFAULT 0,
    sickling_pct FLOAT DEFAULT 0.0,
    normal_count INT DEFAULT 0,
    doublet_count INT DEFAULT 0,
    elliptocyte_count INT DEFAULT 0,
    resolution_um_px FLOAT,
    report_html TEXT,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- 2. Fast query & TTL deletion index
CREATE INDEX IF NOT EXISTS idx_analyses_created_at ON public.analyses (created_at DESC);

-- 3. Row Level Security (RLS)
ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

-- Public demo policies (open read/insert for unauthenticated demo mode).
-- PRODUCTION WARNING: Replace USING (true) / WITH CHECK (true) with
-- TO authenticated checks (e.g. auth.role() = 'authenticated') before storing real PHI.
CREATE POLICY "Allow public read access"
ON public.analyses FOR SELECT
USING (true);

CREATE POLICY "Allow inserts"
ON public.analyses FOR INSERT
WITH CHECK (true);

-- Allow service_role to delete/update everything
CREATE POLICY "Allow service_role full access"
ON public.analyses FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- ============================================================
-- 4. OPTIONAL: Native PostgreSQL 24-Hour Auto-Purge (pg_cron)
-- ============================================================
-- If you enable the 'pg_cron' extension in Supabase (Database -> Extensions -> pg_cron):
-- Uncomment the lines below to have PostgreSQL automatically delete rows > 24 hours old:

-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- SELECT cron.schedule(
--     'purge-expired-analyses-24h',
--     '0 * * * *', -- Runs every hour at minute 0
--     $$ DELETE FROM public.analyses WHERE created_at < NOW() - INTERVAL '24 hours' $$
-- );
