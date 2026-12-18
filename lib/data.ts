import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { tidyNumbers } from "@/lib/format";

export type Run = {
  run_id: string;
  status: "running" | "completed" | "failed" | "superseded";
  started_at: string;
  finished_at: string | null;
  warnings_count: number | null;
  error: string | null;
};

// Numbers are null when the stored value is missing or not a number, so the page shows "n/a" instead of crashing.
export type SalesMetrics = {
  record_count: number | null;
  total_leads: number | null;
  closed_won_deals: number | null;
  closed_lost_deals: number | null;
  pipeline_value: number | null;
  revenue_won: number | null;
  win_rate: number | null;
  marketing_spend: number | null;
  cost_per_lead: number | null;
  revenue_by_lead_source: Record<string, number>;
  warnings: string[];
};

export type ProjectMetrics = {
  record_count: number | null;
  active_projects: number | null;
  completed_projects: number | null;
  blocked_projects: number | null;
  on_time_completion_rate: number | null;
  average_delay_days: number | null;
  budget_variance: number | null;
  over_budget_projects: number | null;
  delivery_load_by_team: Record<string, { active: number; completed: number }>;
  active_projects_by_owner: Record<string, number>;
  warnings: string[];
};

export type PeopleMetrics = {
  record_count: number | null;
  applications: number | null;
  offers_accepted: number | null;
  new_hires: number | null;
  exits: number | null;
  active_headcount: number | null;
  active_headcount_at_start: number | null;
  time_to_hire_days: number | null;
  offer_acceptance_time_days: number | null;
  attrition_rate: number | null;
  headcount_by_department: Record<string, number>;
  exits_by_department: Record<string, number>;
  warnings: string[];
};

export type Department = "sales" | "project_delivery" | "people_ops" | "cross_department";
export type Level = "high" | "medium" | "low";
export type Risk = { department: Department | null; title: string; detail: string | null; severity: Level | null };
export type DqWarning = { department: Department | null; issue: string; impact: string | null };
export type Action = { department: Department | null; action: string; reason: string | null; priority: Level | null };

export type Insights = {
  executive_summary: string | null;
  risks: Risk[];
  recommended_actions: Action[];
  data_quality_warnings: DqWarning[];
  model: string | null;
  // USD for this run's Claude call; null on rows saved before cost was tracked.
  cost_usd: number | null;
};

// Raw ai_insights row: list items may be plain text or objects, so both are accepted.
type RawInsights = {
  executive_summary: string | null;
  risks: unknown;
  recommended_actions: unknown;
  data_quality_warnings: unknown;
  model: string | null;
  cost_usd: unknown;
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

// cost_usd: undefined = no ai_insights row for the run, null = row saved without a cost.
export type RunRow = Run & { period: string; start_date: string; end_date: string; idempotency_key: string; cost_usd?: number | null };

export type FlaggedRecord = { source: "Sales" | "Project Delivery" | "People Ops"; id: string; valid: boolean; errors: string[]; warnings: string[] };

const RUN_COLUMNS = "run_id, status, started_at, finished_at, warnings_count, error";

const DEPARTMENTS: Department[] = ["sales", "project_delivery", "people_ops", "cross_department"];
const LEVELS: Level[] = ["high", "medium", "low"];
const level = (v: unknown) => LEVELS.find((x) => x === text(v)?.toLowerCase()) ?? null;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
// Drops a currency symbol before a number ("$34,200" -> "34,200"; the data states no currency), then tidies numbers.
const text = (v: unknown) => (typeof v === "string" && v.trim() ? tidyNumbers(v.trim().replace(/[$£€¥₦](?=\s?\d)/g, "")) : null);
const dept = (v: unknown) => {
  const d = text(v)?.toLowerCase().replace(/[\s-]+/g, "_");
  return DEPARTMENTS.includes(d as Department) ? (d as Department) : null;
};

// Accepts a flat list ([{ department, ... }]) or a grouped object ({ sales: [...], ... }); returns items with their department.
function byDept(v: unknown): [Department | null, unknown][] {
  if (Array.isArray(v)) return v.map((item) => [dept((item as Record<string, unknown>)?.department), item]);
  if (v && typeof v === "object") return Object.entries(v).flatMap(([key, list]) => arr(list).map((item): [Department | null, unknown] => [dept(key), item]));
  return [];
}

// Metrics rows come back as loose JSON: coerce each field so a null or odd value cannot break a page.
type Row = Record<string, unknown>;
const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);
const obj = (v: unknown): Row => (v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {});
const numMap = (v: unknown) => Object.fromEntries(Object.entries(obj(v)).flatMap(([k, x]) => (num(x) === null ? [] : [[k, num(x)!]])));
const strList = (v: unknown) => arr(v).flatMap((x) => (text(x) ? [String(x).trim()] : []));
const pick = (r: Row, keys: string[]) => Object.fromEntries(keys.map((k) => [k, num(r[k])]));

function normaliseSales(r: Row): SalesMetrics {
  const n = pick(r, ["record_count", "total_leads", "closed_won_deals", "closed_lost_deals", "pipeline_value", "revenue_won", "win_rate", "marketing_spend", "cost_per_lead"]);
  return { ...n, revenue_by_lead_source: numMap(r.revenue_by_lead_source), warnings: strList(r.warnings) } as SalesMetrics;
}

function normaliseProjects(r: Row): ProjectMetrics {
  const n = pick(r, ["record_count", "active_projects", "completed_projects", "blocked_projects", "on_time_completion_rate", "average_delay_days", "budget_variance", "over_budget_projects"]);
  const byTeam = Object.fromEntries(Object.entries(obj(r.delivery_load_by_team)).map(([t, v]) => [t, { active: num(obj(v).active) ?? 0, completed: num(obj(v).completed) ?? 0 }]));
  return { ...n, delivery_load_by_team: byTeam, active_projects_by_owner: numMap(r.active_projects_by_owner), warnings: strList(r.warnings) } as ProjectMetrics;
}

function normalisePeople(r: Row): PeopleMetrics {
  const n = pick(r, ["record_count", "applications", "offers_accepted", "new_hires", "exits", "active_headcount", "active_headcount_at_start", "time_to_hire_days", "offer_acceptance_time_days", "attrition_rate"]);
  return { ...n, headcount_by_department: numMap(r.headcount_by_department), exits_by_department: numMap(r.exits_by_department), warnings: strList(r.warnings) } as PeopleMetrics;
}

// True when a metrics row was saved but no source records fell in the period.
export const noRecords = (m: { record_count: number | null } | null) => m?.record_count === 0;

function normaliseInsights(raw: RawInsights): Insights {
  const risks = byDept(raw.risks).flatMap(([department, r]): Risk[] => {
    if (typeof r === "string") return text(r) ? [{ department, title: text(r)!, detail: null, severity: null }] : [];
    const o = (r ?? {}) as Record<string, unknown>;
    const title = text(o.title) ?? text(o.risk) ?? text(o.description);
    // Claude sends detail and severity; older rows used evidence.
    return title ? [{ department, title, detail: text(o.detail) ?? text(o.evidence), severity: level(o.severity) }] : [];
  });
  const recommended_actions = byDept(raw.recommended_actions).flatMap(([department, a]): Action[] => {
    if (typeof a === "string") return text(a) ? [{ department, action: text(a)!, reason: null, priority: null }] : [];
    const o = (a ?? {}) as Record<string, unknown>;
    const action = text(o.action) ?? text(o.title) ?? text(o.description);
    return action ? [{ department, action, reason: text(o.reason), priority: level(o.priority) }] : [];
  });
  const data_quality_warnings = byDept(raw.data_quality_warnings).flatMap(([department, w]): DqWarning[] => {
    if (typeof w === "string") return text(w) ? [{ department, issue: text(w)!, impact: null }] : [];
    const o = (w ?? {}) as Record<string, unknown>;
    const issue = text(o.issue) ?? text(o.warning) ?? text(o.title);
    return issue ? [{ department, issue, impact: text(o.impact) }] : [];
  });
  return { executive_summary: text(raw.executive_summary), risks, recommended_actions, data_quality_warnings, model: raw.model, cost_usd: num(raw.cost_usd) };
}

function client() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set in .env.local");
  return createClient(url, key, { auth: { persistSession: false } });
}

// Reads the latest completed run for the period and everything saved against it; cached per request.
export const getReport = cache(async (idempotencyKey: string): Promise<Report> => {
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
    db.from("sales_metrics").select("*").eq("run_id", run.run_id).maybeSingle<Row>(),
    db.from("project_metrics").select("*").eq("run_id", run.run_id).maybeSingle<Row>(),
    db.from("people_metrics").select("*").eq("run_id", run.run_id).maybeSingle<Row>(),
    db.from("ai_insights").select("executive_summary, risks, recommended_actions, data_quality_warnings, model, cost_usd").eq("run_id", run.run_id).maybeSingle<RawInsights>(),
  ]);
  for (const [name, res] of [["sales_metrics", sales], ["project_metrics", projects], ["people_metrics", people]] as const) {
    if (res.error) throw new Error(`Could not read ${name}: ${res.error.message}`);
  }

  return {
    run,
    latestAttempt: latest.data,
    sales: sales.data ? normaliseSales(sales.data) : null,
    projects: projects.data ? normaliseProjects(projects.data) : null,
    people: people.data ? normalisePeople(people.data) : null,
    insights: insights.data ? normaliseInsights(insights.data) : null,
    // A missing insights table or row must not hide the metrics.
    insightsError: insights.error ? insights.error.message : null,
  };
});

// Every warning shown for a report: the three metrics rows plus Claude's data quality notes.
export function warningCount(r: Report) {
  return (r.sales?.warnings.length ?? 0) + (r.projects?.warnings.length ?? 0) + (r.people?.warnings.length ?? 0) + (r.insights?.data_quality_warnings.length ?? 0);
}

// Latest runs across all periods, newest first.
export async function getRuns(limit = 50): Promise<RunRow[]> {
  const { data, error } = await client().from("runs").select(`${RUN_COLUMNS}, period, start_date, end_date, idempotency_key`).order("started_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Could not read runs: ${error.message}`);
  const runs = (data ?? []) as RunRow[];
  if (!runs.length) return runs;
  // A failed cost lookup leaves every cost as "no row" rather than hiding the runs.
  const costs = await client().from("ai_insights").select("run_id, cost_usd").in("run_id", runs.map((r) => r.run_id));
  const byRun = new Map((costs.data ?? []).map((c) => [c.run_id as string, num(c.cost_usd)]));
  return runs.map((r) => ({ ...r, cost_usd: byRun.has(r.run_id) ? byRun.get(r.run_id)! : undefined }));
}

// Stored source rows that are invalid or carry warnings. The tables are small, so filter here.
export async function getFlaggedRecords(): Promise<FlaggedRecord[]> {
  const db = client();
  const sources = [
    ["Sales", "sales_records", "lead_id"],
    ["Project Delivery", "project_records", "project_id"],
    ["People Ops", "people_records", "employee_id"],
  ] as const;
  const results = await Promise.all(sources.map(([, table, id]) => db.from(table).select(`${id}, valid, errors, warnings`)));
  return results.flatMap((res, i) => {
    const [source, table, id] = sources[i];
    if (res.error) throw new Error(`Could not read ${table}: ${res.error.message}`);
    return (res.data as unknown as Record<string, unknown>[])
      .map((r) => ({ source, id: String(r[id]), valid: Boolean(r.valid), errors: arr(r.errors).map(String), warnings: arr(r.warnings).map(String) }))
      .filter((r) => !r.valid || r.errors.length || r.warnings.length);
  });
}
