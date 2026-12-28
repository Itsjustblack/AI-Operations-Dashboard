import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, Briefcase, Sparkles, TrendingUp, Users } from "lucide-react";
import { AskReport } from "@/components/ask-report";
import { DEPT_VAR, ExecutiveSummary, GroupedActionList, GroupedRiskList } from "@/components/blocks";
import { MiniColumns, SplitBar } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { noRecords, warningCount, type Report } from "@/lib/data";
import { count, entries, money, pct, usd } from "@/lib/format";

function DeptCard({ href, icon: Icon, color, title, headline, flag, chart, caption, footLabel, footValue }: {
  color: string;
  href: string;
  icon: typeof TrendingUp;
  title: string;
  headline: string;
  flag?: string;
  chart: React.ReactNode;
  caption: string;
  footLabel: string;
  footValue: string;
}) {
  return (
    <Link href={href} className="group rounded-sm bg-card p-5 ring-1 ring-foreground/10 transition-colors hover:ring-foreground/25">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4" style={{ color }} /> {title}
        {flag && <span className="ml-auto rounded-sm bg-status-critical/10 px-2 py-0.5 text-xs text-status-critical">{flag}</span>}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{headline}</p>
      <div className="mt-4">{chart}</div>
      <p className="mt-1.5 text-xs text-muted-foreground">{caption}</p>
      <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
        <span>{footLabel}</span>
        <span className="font-medium text-foreground tabular-nums">{footValue}</span>
      </div>
    </Link>
  );
}

function Overview({ report, query }: { report: Report; query: string }) {
  const { sales, projects, people, insights } = report;
  const warnings = warningCount(report);
  const teamActive = entries(Object.fromEntries(Object.entries(projects?.delivery_load_by_team ?? {}).map(([t, v]) => [t, v.active])));

  return (
    <>
      <Card className="text-sm [--card-spacing:--spacing(5)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-foreground" /> Executive summary
          </CardTitle>
          <CardDescription className="text-sm">
            {insights?.model ? `Written by ${insights.model} from the calculated metrics` : "Written by Claude from the calculated metrics"}
          </CardDescription>
          {insights && (
            <CardAction className="rounded-sm border bg-muted/50 px-4 py-2.5 text-right">
              <p className="text-sm text-muted-foreground">AI cost for this run</p>
              <p className={insights.cost_usd === null ? "text-base font-medium text-muted-foreground" : "text-2xl font-semibold tracking-tight tabular-nums"}>{insights.cost_usd === null ? "Not recorded" : usd(insights.cost_usd)}</p>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {!insights ? (
            <p className="text-sm text-muted-foreground">{report.insightsError ? `AI insights could not be loaded: ${report.insightsError}` : "No AI insights were saved for this run."}</p>
          ) : insights.executive_summary ? (
            <ExecutiveSummary text={insights.executive_summary} />
          ) : (
            <p className="text-sm text-muted-foreground">No summary returned.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <DeptCard
          href={`/sales${query}`}
          icon={TrendingUp}
          color={DEPT_VAR.sales}
          title="Sales"
          headline={!sales ? "No data" : noRecords(sales) ? "No records" : money(sales.revenue_won)}
          chart={<MiniColumns rows={entries(sales?.revenue_by_lead_source)} color="bg-sales" format={(n) => money(n)} />}
          caption="Revenue won by lead source"
          footLabel="Win rate"
          footValue={sales ? pct(sales.win_rate) : "n/a"}
        />
        <DeptCard
          href={`/projects${query}`}
          icon={Briefcase}
          color={DEPT_VAR.project_delivery}
          title="Project Delivery"
          headline={!projects ? "No data" : noRecords(projects) ? "No records" : `${count(projects.active_projects)} active`}
          flag={projects?.blocked_projects ? `${projects.blocked_projects} blocked` : undefined}
          chart={<MiniColumns rows={teamActive} color="bg-projects" />}
          caption="Active projects by team"
          footLabel="On-time rate"
          footValue={projects ? pct(projects.on_time_completion_rate) : "n/a"}
        />
        <DeptCard
          href={`/people${query}`}
          icon={Users}
          color={DEPT_VAR.people_ops}
          title="People Ops"
          headline={!people ? "No data" : noRecords(people) ? "No records" : `${count(people.active_headcount)} headcount`}
          chart={
            <div className="flex h-16 flex-col justify-end gap-2">
              <SplitBar a={people?.new_hires ?? 0} b={people?.exits ?? 0} colorA="bg-people" colorB="bg-muted-foreground/60" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-people" /> Hires</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-muted-foreground/60" /> Exits</span>
              </div>
            </div>
          }
          caption="New hires against exits"
          footLabel="Hires vs exits"
          footValue={people ? `${count(people.new_hires)} / ${count(people.exits)}` : "n/a"}
        />
      </div>

      {insights && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="text-sm [--card-spacing:--spacing(5)]">
            <CardHeader>
              <CardTitle className="text-base">Operational risks</CardTitle>
              <CardDescription className="text-sm">Grouped by department</CardDescription>
            </CardHeader>
            <CardContent>
              <GroupedRiskList risks={insights.risks} />
            </CardContent>
          </Card>
          <Card className="text-sm [--card-spacing:--spacing(5)]">
            <CardHeader>
              <CardTitle className="text-base">Recommended actions</CardTitle>
              <CardDescription className="text-sm">Grouped by department</CardDescription>
            </CardHeader>
            <CardContent>
              <GroupedActionList actions={insights.recommended_actions} />
            </CardContent>
          </Card>
        </div>
      )}

      {report.run && <AskReport key={report.run.run_id} runId={report.run.run_id} />}

      <Link href={`/data-quality${query}`} className="flex items-center gap-3 rounded-sm bg-card p-4 ring-1 ring-foreground/10 transition-colors hover:ring-foreground/25">
        <AlertTriangle className={warnings ? "size-5 text-status-warning" : "size-5 text-status-good"} />
        <p className="flex-1 text-sm font-medium">{warnings ? `${warnings} data quality issue(s) flagged` : "No data quality issues flagged"}</p>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          View details <ArrowRight className="size-4" />
        </span>
      </Link>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="overview">
        {({ report, query }) => <Overview report={report} query={query} />}
      </Shell>
    </Suspense>
  );
}
