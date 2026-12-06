-- MIGRATION: Add ML Analysis Fields to waste_reports Table
-- Run this SQL in Supabase SQL Editor immediately!

-- Add new columns if they don't exist
ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS ml_processed BOOLEAN DEFAULT FALSE;

ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS ml_severity TEXT CHECK (ml_severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'low';

ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS trash_count INT DEFAULT 0;

ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS trash_confidence DECIMAL(5, 4) DEFAULT 0.0;

ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS scene_litter_score DECIMAL(5, 4) DEFAULT 0.0;

ALTER TABLE public.waste_reports 
ADD COLUMN IF NOT EXISTS ml_analysis JSONB DEFAULT '{}'::jsonb;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_waste_reports_ml_severity ON public.waste_reports(ml_severity);
CREATE INDEX IF NOT EXISTS idx_waste_reports_scene_litter ON public.waste_reports(scene_litter_score DESC);
CREATE INDEX IF NOT EXISTS idx_waste_reports_trash_count ON public.waste_reports(trash_count DESC);

-- Verify the columns were created
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'waste_reports' AND column_name IN (
  'ml_processed', 'ml_severity', 'trash_count', 'trash_confidence', 'scene_litter_score', 'ml_analysis'
)
ORDER BY ordinal_position DESC;
