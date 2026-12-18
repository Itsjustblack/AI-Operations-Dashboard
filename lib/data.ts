import "server-only";
import { createClient } from "@supabase/supabase-js";

export type Run = {
  run_id: string;
  status: "running" | "completed" | "failed" | "superseded";
  started_at: string;
  finished_at: string | null;
  warnings_count: number | null;
  error: string | null;
};

export type SalesMetrics = {
  total_leads: number;
  closed_won_deals: number;
  closed_lost_deals: number;
  pipeline_value: number;
  revenue_won: number;
  win_rate: number | null;
  marketing_spend: number;
  cost_per_lead: number | null;
  revenue_by_lead_source: Record<string, number>;
  warnings: string[];
};

export type ProjectMetrics = {
  active_projects: number;
  completed_projects: number;
  blocked_projects: number;
  on_time_completion_rate: number | null;
  average_delay_days: number | null;
  budget_variance: number | null;
  over_budget_projects: number;
  delivery_load_by_team: Record<string, { active: number; completed: number }>;
  active_projects_by_owner: Record<string, number>;
  warnings: string[];
};

export type PeopleMetrics = {
  applications: number;
  offers_accepted: number;
  new_hires: number;
  exits: number;
  active_headcount: number;
  active_headcount_at_start: number;
  time_to_hire_days: number | null;
  offer_acceptance_time_days: number | null;
  attrition_rate: number | null;
  headcount_by_department: Record<string, number>;
  exits_by_department: Record<string, number>;
  warnings: string[];
};

export type Insights = {
  executive_summary: string | null;
  risks: string[];
  recommended_actions: string[];
  data_quality_warnings: string[];
  model: string | null;
};

export type Report = {
  run: Run | null;
  latestAttempt: Run | null;
  sales: SalesMetrics | null;
  projects: ProjectMetrics | null;
  people: PeopleMetrics | null;
  insights: Insights | null;
  insightsError: string | null;
};

const RUN_COLUMNS = "run_id, status, started_at, finished_at, warnings_count, error";

function client() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env.local");
  return createClient(url, key, { auth: { persistSession: false } });
}

// Reads the latest completed run for the period and everything saved against it.
export async function getReport(idempotencyKey: string): Promise<Report> {
  const db = client();

  const [completed, latest] = await Promise.all([
    db.from("runs").select(RUN_COLUMNS).eq("idempotency_key", idempotencyKey).eq("status", "completed").order("started_at", { ascending: false }).limit(1).maybeSingle<Run>(),
    db.from("runs").select(RUN_COLUMNS).eq("idempotency_key", idempotencyKey).order("started_at", { ascending: false }).limit(1).maybeSingle<Run>(),
  ]);
  if (completed.error) throw new Error(`Could not read runs: ${completed.error.message}`);
  if (latest.error) throw new Error(`Could not read runs: ${latest.error.message}`);

  const run = completed.data;
  if (!run) return { run: null, latestAttempt: latest.data, sales: null, projects: null, people: null, insights: null, insightsError: null };

  const [sales, projects, people, insights] = await Promise.all([
    db.from("sales_metrics").select("*").eq("run_id", run.run_id).maybeSingle<SalesMetrics>(),
    db.from("project_metrics").select("*").eq("run_id", run.run_id).maybeSingle<ProjectMetrics>(),
    db.from("people_metrics").select("*").eq("run_id", run.run_id).maybeSingle<PeopleMetrics>(),
    db.from("ai_insights").select("executive_summary, risks, recommended_actions, data_quality_warnings, model").eq("run_id", run.run_id).maybeSingle<Insights>(),
  ]);
  for (const [name, res] of [["sales_metrics", sales], ["project_metrics", projects], ["people_metrics", people]] as const) {
    if (res.error) throw new Error(`Could not read ${name}: ${res.error.message}`);
  }

  return {
    run,
    latestAttempt: latest.data,
    sales: sales.data,
    projects: projects.data,
    people: people.data,
    insights: insights.data,
    // A missing insights table or row must not hide the metrics.
    insightsError: insights.error ? insights.error.message : null,
  };
}
