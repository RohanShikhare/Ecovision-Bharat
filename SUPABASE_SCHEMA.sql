-- Swachhta & LiFE Database Schema
-- Run this SQL in Supabase SQL Editor

-- Create users table
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT DEFAULT 'citizen' CHECK (role IN ('citizen', 'officer', 'sanitation_worker', 'commissioner', 'admin')),
  avatar_url TEXT,
  phone_number TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  verified BOOLEAN DEFAULT FALSE,
  points INT DEFAULT 0,
  rank INT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create waste_reports table
CREATE TABLE IF NOT EXISTS public.waste_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  photo_url TEXT, -- Alias for backward compatibility
  image_url TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_name TEXT,
  address TEXT, -- Alias for backward compatibility
  waste_type TEXT, -- e.g., 'plastic', 'metal', 'paper', 'mixed'
  severity TEXT CHECK (severity IN ('low', 'medium', 'high')), -- How urgent
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'in_progress', 'resolved', 'rejected')),
  verified_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  verified_at TIMESTAMP,
  resolved_at TIMESTAMP,
  -- ML Analysis fields
  ml_processed BOOLEAN DEFAULT FALSE,
  ml_severity TEXT CHECK (ml_severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'low',
  trash_count INT DEFAULT 0,
  trash_confidence DECIMAL(5, 4) DEFAULT 0.0,
  scene_litter_score DECIMAL(5, 4) DEFAULT 0.0,
  ml_analysis JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create verification records table
CREATE TABLE IF NOT EXISTS public.verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.waste_reports(id) ON DELETE CASCADE,
  verifier_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  verified BOOLEAN DEFAULT FALSE,
  comments TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create work_orders table (for officers)
CREATE TABLE IF NOT EXISTS public.work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES public.waste_reports(id) ON DELETE CASCADE,
  assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
  assigned_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  description TEXT,
  notes TEXT,
  completion_image_url TEXT,
  completion_notes TEXT,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  metadata JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create leaderboard view (for scoring)
CREATE TABLE IF NOT EXISTS public.user_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.users(id) ON DELETE CASCADE,
  total_reports INT DEFAULT 0,
  verified_reports INT DEFAULT 0,
  points INT DEFAULT 0,
  rank INT,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_waste_reports_user_id ON public.waste_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_waste_reports_status ON public.waste_reports(status);
CREATE INDEX IF NOT EXISTS idx_waste_reports_created_at ON public.waste_reports(created_at);
CREATE INDEX IF NOT EXISTS idx_waste_reports_ml_severity ON public.waste_reports(ml_severity);
CREATE INDEX IF NOT EXISTS idx_waste_reports_scene_litter ON public.waste_reports(scene_litter_score DESC);
CREATE INDEX IF NOT EXISTS idx_waste_reports_trash_count ON public.waste_reports(trash_count DESC);
CREATE INDEX IF NOT EXISTS idx_verifications_report_id ON public.verifications(report_id);
CREATE INDEX IF NOT EXISTS idx_verifications_verifier_id ON public.verifications(verifier_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_report_id ON public.work_orders(report_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_assigned_to ON public.work_orders(assigned_to);
CREATE INDEX IF NOT EXISTS idx_user_scores_rank ON public.user_scores(rank);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can read their own profile"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Allow inserts for authenticated users"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for waste_reports table
CREATE POLICY "Users can read all reports"
  ON public.waste_reports FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own reports"
  ON public.waste_reports FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reports"
  ON public.waste_reports FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reports"
  ON public.waste_reports FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for verifications
CREATE POLICY "Users can read verifications"
  ON public.verifications FOR SELECT
  USING (true);

CREATE POLICY "Officers can create verifications"
  ON public.verifications FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT id FROM public.users WHERE role IN ('officer', 'admin')
    )
  );

-- RLS Policies for work_orders
CREATE POLICY "Users can read work orders"
  ON public.work_orders FOR SELECT
  USING (true);

CREATE POLICY "Officers can manage work orders"
  ON public.work_orders FOR ALL
  USING (
    auth.uid() IN (
      SELECT id FROM public.users WHERE role IN ('officer', 'admin')
    )
  );

CREATE POLICY "Assigned workers can update own work orders"
  ON public.work_orders FOR UPDATE
  USING (auth.uid() = assigned_to);

-- RLS Policies for user_scores
CREATE POLICY "Users can read scores"
  ON public.user_scores FOR SELECT
  USING (true);

CREATE POLICY "Users can read their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can mark own notifications as read"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- Database schema created successfully!
