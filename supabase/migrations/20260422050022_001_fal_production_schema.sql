/*
  # FAL Production Management System Schema

  1. New Tables
    - `users` - User profiles extending Supabase auth
      - `id` (uuid, primary key, references auth.users)
      - `name` (text)
      - `role` (text: 'admin', 'planner', 'operator')
      - `created_at` (timestamp)
    
    - `line_balancing_results` - Line balancing analysis results
      - `id` (uuid, primary key)
      - `station_name` (text)
      - `cycle_time` (numeric)
      - `work_elements` (jsonb)
      - `efficiency` (numeric)
      - `balance_delay` (numeric)
      - `created_at` (timestamp)
      - `created_by` (uuid, references users)
    
    - `resource_plans` - DSS resource planning data
      - `id` (uuid, primary key)
      - `project_name` (text)
      - `target_output` (integer)
      - `available_workers` (integer)
      - `available_stations` (integer)
      - `constraints` (jsonb)
      - `optimization_type` (text)
      - `alternatives` (jsonb)
      - `created_at` (timestamp)
      - `created_by` (uuid, references users)
    
    - `oee_records` - OEE evaluation data
      - `id` (uuid, primary key)
      - `station_name` (text)
      - `date` (date)
      - `availability` (numeric)
      - `performance` (numeric)
      - `quality` (numeric)
      - `oee_score` (numeric)
      - `downtime_minutes` (integer)
      - `actual_output` (integer)
      - `ideal_output` (integer)
      - `defects` (integer)
      - `created_at` (timestamp)
      - `created_by` (uuid, references users)

  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users based on role
*/

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text DEFAULT '',
  role text DEFAULT 'operator' CHECK (role IN ('admin', 'planner', 'operator')),
  created_at timestamptz DEFAULT now()
);

-- Line Balancing Results table
CREATE TABLE IF NOT EXISTS line_balancing_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station_name text NOT NULL,
  cycle_time numeric NOT NULL,
  work_elements jsonb DEFAULT '[]',
  efficiency numeric DEFAULT 0,
  balance_delay numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL
);

-- Resource Plans table
CREATE TABLE IF NOT EXISTS resource_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_name text NOT NULL,
  target_output integer NOT NULL,
  available_workers integer NOT NULL,
  available_stations integer NOT NULL,
  constraints jsonb DEFAULT '{}',
  optimization_type text DEFAULT 'minimize_cost',
  alternatives jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL
);

-- OEE Records table
CREATE TABLE IF NOT EXISTS oee_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station_name text NOT NULL,
  date date NOT NULL,
  availability numeric NOT NULL DEFAULT 0,
  performance numeric NOT NULL DEFAULT 0,
  quality numeric NOT NULL DEFAULT 0,
  oee_score numeric NOT NULL DEFAULT 0,
  downtime_minutes integer DEFAULT 0,
  actual_output integer DEFAULT 0,
  ideal_output integer DEFAULT 0,
  defects integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_balancing_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE oee_records ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

-- Line Balancing policies
CREATE POLICY "All authenticated users can read line balancing"
  ON line_balancing_results FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Planners and admins can insert line balancing"
  ON line_balancing_results FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  );

CREATE POLICY "Planners and admins can update line balancing"
  ON line_balancing_results FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  );

-- Resource Plans policies
CREATE POLICY "All authenticated users can read resource plans"
  ON resource_plans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Planners and admins can manage resource plans"
  ON resource_plans FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  );

CREATE POLICY "Planners and admins can update resource plans"
  ON resource_plans FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'planner'))
  );

-- OEE Records policies
CREATE POLICY "All authenticated users can read OEE records"
  ON oee_records FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Operators and above can insert OEE records"
  ON oee_records FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Operators and above can update OEE records"
  ON oee_records FOR UPDATE
  TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_oee_records_date ON oee_records(date);
CREATE INDEX IF NOT EXISTS idx_oee_records_station ON oee_records(station_name);
CREATE INDEX IF NOT EXISTS idx_line_balancing_created ON line_balancing_results(created_at);
CREATE INDEX IF NOT EXISTS idx_resource_plans_created ON resource_plans(created_at);
