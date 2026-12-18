import { DEPT_LABEL } from "@/components/blocks";
import type { Department, Report } from "@/lib/data";
import type { Period } from "@/lib/period";

// Plain numbers so a spreadsheet can add, sort and chart them; units sit in the column name. Missing -> empty cell.
const num = (n: number | null, digits = 2) => (n === null ? "" : String(Number(n.toFixed(digits))));
const rate = (n: number | null) => (n === null ? "" : String(Number((n * 100).toFixed(1))));
const issues = (w: string[] | undefined) => (w ? String(w.length) : "");
// "2026-12-18T18:38:12Z" -> "2026-12-18 18:38 UTC".
const stamp = (t: string | null | undefined) => (t ? `${t.slice(0, 10)} ${t.slice(11, 16)} UTC` : "");

// One header row, one data row: every metric left to right, so exports from several periods paste under each other.
export function metricsCsv(r: Report, p: Period): string[][] {
  const s = r.sales;
  const pr = r.projects;
  const h = r.people;
  const cols: [string, string][] = [
    ["Period", p.label],
    ["Start date", p.start_date],
    ["End date", p.end_date],
    ["Report generated", stamp(r.run?.finished_at ?? r.run?.started_at)],

    ["Sales: Total leads", num(s?.total_leads ?? null)],
    ["Sales: Closed won deals", num(s?.closed_won_deals ?? null)],
    ["Sales: Closed lost deals", num(s?.closed_lost_deals ?? null)],
    ["Sales: Win rate (%)", rate(s?.win_rate ?? null)],
    ["Sales: Revenue won", num(s?.revenue_won ?? null)],
    ["Sales: Pipeline value", num(s?.pipeline_value ?? null)],
    ["Sales: Marketing spend", num(s?.marketing_spend ?? null)],
    ["Sales: Cost per lead", num(s?.cost_per_lead ?? null)],

    ["Projects: Active", num(pr?.active_projects ?? null)],
    ["Projects: Completed", num(pr?.completed_projects ?? null)],
    ["Projects: Blocked", num(pr?.blocked_projects ?? null)],
    ["Projects: On-time completion rate (%)", rate(pr?.on_time_completion_rate ?? null)],
    ["Projects: Average delay (days)", num(pr?.average_delay_days ?? null, 1)],
    ["Projects: Budget variance", num(pr?.budget_variance ?? null)],
    ["Projects: Over budget", num(pr?.over_budget_projects ?? null)],

    ["People: Active headcount", num(h?.active_headcount ?? null)],
    ["People: Applications", num(h?.applications ?? null)],
    ["People: Offers accepted", num(h?.offers_accepted ?? null)],
    ["People: New hires", num(h?.new_hires ?? null)],
    ["People: Exits", num(h?.exits ?? null)],
    ["People: Attrition rate (%)", rate(h?.attrition_rate ?? null)],
    ["People: Time to hire (days)", num(h?.time_to_hire_days ?? null, 1)],
    ["People: Offer acceptance time (days)", num(h?.offer_acceptance_time_days ?? null, 1)],

    ["Data issues: Sales", issues(s?.warnings)],
    ["Data issues: Projects", issues(pr?.warnings)],
    ["Data issues: People", issues(h?.warnings)],
  ];
  return [cols.map(([name]) => name), cols.map(([, value]) => value)];
}

// What Claude said, one item per row: summary, then risks, actions and data issues, each grouped by department.
export function insightsCsv(r: Report): string[][] {
  const rows: string[][] = [["Department", "Type", "Item", "Level", "Detail"]];
  const ai = r.insights;
  if (!ai) return rows;
  const dept = (d: Department | null) => (d ? DEPT_LABEL[d] : "General");
  const cap = (l: string | null) => (l ? l[0].toUpperCase() + l.slice(1) : "");
  const LEVEL = { high: 0, medium: 1, low: 2 } as const;
  const DEPT: (Department | null)[] = ["sales", "project_delivery", "people_ops", "cross_department", null];
  // Department first (Sales, Projects, People, General), then High, Medium, Low, none.
  const sorted = <T extends { department: Department | null }>(list: T[], level: (x: T) => keyof typeof LEVEL | null) =>
    [...list].sort((a, b) => DEPT.indexOf(a.department) - DEPT.indexOf(b.department) || (level(a) ? LEVEL[level(a)!] : 3) - (level(b) ? LEVEL[level(b)!] : 3));

  if (ai.executive_summary) rows.push(["All", "Executive summary", "", "", ai.executive_summary]);
  for (const x of sorted(ai.risks, (x) => x.severity)) rows.push([dept(x.department), "Risk", x.title, cap(x.severity), x.detail ?? ""]);
  for (const x of sorted(ai.recommended_actions, (x) => x.priority)) rows.push([dept(x.department), "Recommended action", x.action, cap(x.priority), x.reason ?? ""]);
  for (const x of sorted(ai.data_quality_warnings, () => null)) rows.push([dept(x.department), "Data issue", x.issue, "", x.impact ?? ""]);
  return rows;
}

// e.g. koya-ops_ytd_2026-06-30_metrics.csv; custom ranges keep the start too, so two ranges ending the same day differ.
export function csvName(p: Period, kind: "metrics" | "ai-insights") {
  const base = p.period === "custom" ? `koya-ops_custom_${p.start_date}_${p.end_date}` : `koya-ops_${p.period}_${p.end_date}`;
  return `${base}_${kind}.csv`;
}
