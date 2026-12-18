import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Insights, PeopleMetrics, ProjectMetrics, Report, SalesMetrics } from "@/lib/data";

const money = (n: number | null) => (n === null ? "n/a" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(n)));
const pct = (n: number | null) => (n === null ? "n/a" : `${Math.round(Number(n) * 100)}%`);
const daysText = (n: number | null) => (n === null ? "n/a" : `${Number(n).toFixed(1)} days`);
const count = (n: number | null) => (n === null ? "n/a" : String(n));

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Breakdown({ title, columns, rows }: { title: string; columns: string[]; rows: (string | number)[][] }) {
  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data for this period.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c, i) => (
                <TableHead key={c} className={i ? "text-right" : ""}>{c}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={String(r[0])}>
                {r.map((v, i) => (
                  <TableCell key={i} className={i ? "text-right tabular-nums" : ""}>{v}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function Missing({ name }: { name: string }) {
  return <p className="text-sm text-destructive">No {name} metrics were saved for this run.</p>;
}

function SalesCard({ m }: { m: SalesMetrics | null }) {
  const bySource = m ? Object.entries(m.revenue_by_lead_source ?? {}).sort((a, b) => b[1] - a[1]) : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sales</CardTitle>
        <CardDescription>Google Sheets pipeline</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!m ? <Missing name="sales" /> : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Total leads" value={count(m.total_leads)} />
              <Stat label="Closed won" value={count(m.closed_won_deals)} />
              <Stat label="Closed lost" value={count(m.closed_lost_deals)} />
              <Stat label="Win rate" value={pct(m.win_rate)} />
              <Stat label="Revenue won" value={money(m.revenue_won)} />
              <Stat label="Pipeline value" value={money(m.pipeline_value)} hint="Qualified + Proposal Sent" />
              <Stat label="Marketing spend" value={money(m.marketing_spend)} />
              <Stat label="Cost per lead" value={money(m.cost_per_lead)} />
            </div>
            <Breakdown title="Revenue by lead source" columns={["Source", "Revenue won"]} rows={bySource.map(([s, v]) => [s, money(v)])} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ProjectsCard({ m }: { m: ProjectMetrics | null }) {
  const byTeam = m ? Object.entries(m.delivery_load_by_team ?? {}).sort((a, b) => b[1].active - a[1].active) : [];
  const byOwner = m ? Object.entries(m.active_projects_by_owner ?? {}).sort((a, b) => b[1] - a[1]) : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Delivery</CardTitle>
        <CardDescription>Airtable projects</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!m ? <Missing name="project" /> : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Active projects" value={count(m.active_projects)} hint="In progress or blocked" />
              <Stat label="Completed projects" value={count(m.completed_projects)} />
              <Stat label="Blocked projects" value={count(m.blocked_projects)} />
              <Stat label="On-time completion" value={pct(m.on_time_completion_rate)} />
              <Stat label="Average delay" value={daysText(m.average_delay_days)} hint="Late completed projects" />
              <Stat label="Budget variance" value={money(m.budget_variance)} hint="Actual minus budget" />
              <Stat label="Over-budget projects" value={count(m.over_budget_projects)} />
            </div>
            <Breakdown title="Delivery load by team" columns={["Team", "Active", "Completed"]} rows={byTeam.map(([t, v]) => [t, v.active, v.completed])} />
            <Breakdown title="Active projects by owner" columns={["Owner", "Active"]} rows={byOwner} />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PeopleCard({ m }: { m: PeopleMetrics | null }) {
  const depts = m ? [...new Set([...Object.keys(m.headcount_by_department ?? {}), ...Object.keys(m.exits_by_department ?? {})])].sort() : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>People Ops</CardTitle>
        <CardDescription>People Ops API</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {!m ? <Missing name="People Ops" /> : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="Applications" value={count(m.applications)} />
              <Stat label="Offers accepted" value={count(m.offers_accepted)} />
              <Stat label="New hires" value={count(m.new_hires)} />
              <Stat label="Exits" value={count(m.exits)} />
              <Stat label="Active headcount" value={count(m.active_headcount)} hint={`${m.active_headcount_at_start} at period start`} />
              <Stat label="Attrition rate" value={pct(m.attrition_rate)} />
              <Stat label="Time to hire" value={daysText(m.time_to_hire_days)} />
              <Stat label="Offer acceptance time" value={daysText(m.offer_acceptance_time_days)} />
            </div>
            <Breakdown
              title="Headcount and exits by department"
              columns={["Department", "Active headcount", "Exits"]}
              rows={depts.map((d) => [d, m.headcount_by_department?.[d] ?? 0, m.exits_by_department?.[d] ?? 0])}
            />
          </>
        )}
      </CardContent>
    </Card>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid list-disc gap-1 pl-5 text-sm">
      {items.map((t, i) => <li key={i}>{t}</li>)}
    </ul>
  );
}

function InsightsCard({ insights, error }: { insights: Insights | null; error: string | null }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI insights</CardTitle>
        <CardDescription>{insights?.model ? `Written by ${insights.model} from the metrics below` : "Written by Claude from the metrics below"}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {!insights ? (
          <p className="text-sm text-muted-foreground">{error ? `AI insights could not be loaded: ${error}` : "No AI insights were saved for this run."}</p>
        ) : (
          <>
            <div className="grid gap-1">
              <p className="text-sm font-medium">Executive summary</p>
              <p className="text-sm leading-relaxed">{insights.executive_summary ?? "No summary returned."}</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="grid content-start gap-2">
                <p className="text-sm font-medium">Operational risks and anomalies</p>
                <List items={insights.risks ?? []} empty="Claude found no meaningful risks in this period." />
              </div>
              <div className="grid content-start gap-2">
                <p className="text-sm font-medium">Recommended actions</p>
                <List items={insights.recommended_actions ?? []} empty="No actions needed for this period." />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DataQualityCard({ report }: { report: Report }) {
  const groups: [string, string[]][] = [
    ["Sales", report.sales?.warnings ?? []],
    ["Project Delivery", report.projects?.warnings ?? []],
    ["People Ops", report.people?.warnings ?? []],
    ["Flagged by Claude", report.insights?.data_quality_warnings ?? []],
  ];
  const total = groups.reduce((t, [, w]) => t + w.length, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Data quality warnings <Badge variant={total ? "destructive" : "secondary"}>{total}</Badge>
        </CardTitle>
        <CardDescription>Source issues that lower confidence in this report</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">No data quality issues found for this period.</p>
        ) : (
          groups.filter(([, w]) => w.length).map(([name, w]) => (
            <div key={name} className="grid gap-1">
              <p className="text-sm font-medium">{name}</p>
              <List items={w} empty="" />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function ReportView({ report }: { report: Report }) {
  return (
    <div className="grid gap-6">
      <InsightsCard insights={report.insights} error={report.insightsError} />
      <div className="grid gap-6 xl:grid-cols-3">
        <SalesCard m={report.sales} />
        <ProjectsCard m={report.projects} />
        <PeopleCard m={report.people} />
      </div>
      <DataQualityCard report={report} />
    </div>
  );
}

export function NoReport({ latest }: { latest: Report["latestAttempt"] }) {
  return (
    <Alert>
      <AlertTriangle />
      <AlertTitle>No report for this period yet</AlertTitle>
      <AlertDescription>
        {latest?.status === "failed"
          ? `The last run failed${latest.error ? `: ${latest.error}` : "."} Run the report again.`
          : latest?.status === "running"
            ? "A run for this period is in progress. Reload in a minute."
            : "Click Run report to pull the sources and build it."}
      </AlertDescription>
    </Alert>
  );
}
