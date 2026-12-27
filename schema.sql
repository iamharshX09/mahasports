-- Run this SQL in your Supabase Dashboard -> SQL Editor

-- 1. ATHLETES TABLE
CREATE TABLE IF NOT EXISTS public.athletes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sport TEXT NOT NULL,
  district TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'Collegiate / SRTMUN',
  organization TEXT DEFAULT '',
  ranking_or_role TEXT DEFAULT '',
  gear_focus TEXT DEFAULT '',
  verified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. SPORTS SHOPS TABLE
CREATE TABLE IF NOT EXISTS public.sports_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT DEFAULT '',
  is_multi_branch BOOLEAN DEFAULT FALSE,
  branches_count INTEGER DEFAULT 1,
  type TEXT DEFAULT 'Independent Specialist',
  gear_categories TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports_shops ENABLE ROW LEVEL SECURITY;

-- Public read access for directory
CREATE POLICY "Public read athletes"
  ON public.athletes FOR SELECT USING (true);

CREATE POLICY "Public read sports_shops"
  ON public.sports_shops FOR SELECT USING (true);

-- Authenticated insert access (service role key bypasses RLS on Express backend)
CREATE POLICY "Authenticated insert athletes"
  ON public.athletes FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated insert sports_shops"
  ON public.sports_shops FOR INSERT TO authenticated WITH CHECK (true);