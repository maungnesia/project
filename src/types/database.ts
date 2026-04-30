export type UserRole = 'admin' | 'planner' | 'operator';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  created_at: string;
}

export interface WorkElement {
  id: string;
  name: string;
  duration: number;
  predecessors: string[];
}

export interface LineBalancingResult {
  id: string;
  station_name: string;
  cycle_time: number;
  work_elements: WorkElement[];
  efficiency: number;
  balance_delay: number;
  created_at: string;
  created_by: string | null;
}

export interface ResourcePlan {
  id: string;
  project_name: string;
  target_output: number;
  available_workers: number;
  available_stations: number;
  constraints: Record<string, unknown>;
  optimization_type: string;
  alternatives: OptimizationAlternative[];
  created_at: string;
  created_by: string | null;
}

export interface OptimizationAlternative {
  id: string;
  name: string;
  workers_per_station: number;
  total_stations: number;
  estimated_output: number;
  efficiency: number;
  cost_score: number;
  time_score: number;
  recommendation_score: number;
}

export interface OEERecord {
  id: string;
  station_name: string;
  date: string;
  availability: number;
  performance: number;
  quality: number;
  oee_score: number;
  downtime_minutes: number;
  actual_output: number;
  ideal_output: number;
  defects: number;
  created_at: string;
  created_by: string | null;
}
