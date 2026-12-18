import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, ArrowRight, Briefcase, Sparkles, TrendingUp, Users } from "lucide-react";
import { ActionList, RiskList } from "@/components/blocks";
import { MiniColumns, SplitBar } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { warningCount, type Report } from "@/lib/data";
import { count, entries, money, pct } from "@/lib/format";

function DeptCard({ href, icon: Icon, title, headline, flag, chart, caption, footLabel, footValue }: {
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
    <Link href={href} className="group rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Icon className="size-4 text-muted-foreground" /> {title}
        {flag && <span className="ml-auto rounded-full bg-status-critical/10 px-2 py-0.5 text-xs text-status-critical">{flag}</span>}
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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-sales" /> AI insights
          </CardTitle>
          <CardDescription>{insights?.model ? `Written by ${insights.model} from the calculated metrics` : "Written by Claude from the calculated metrics"}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          {!insights ? (
            <p className="text-sm text-muted-foreground">{report.insightsError ? `AI insights could not be loaded: ${report.insightsError}` : "No AI insights were saved for this run."}</p>
          ) : (
            <>
              <div>
                <p className="mb-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">Executive summary</p>
                <p className="text-[15px] leading-relaxed">{insights.executive_summary ?? "No summary returned."}</p>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Operational risks</p>
                <RiskList risks={insights.risks} />
              </div>
              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Recommended actions</p>
                <ActionList actions={insights.recommended_actions} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <DeptCard
          href={`/sales${query}`}
          icon={TrendingUp}
          title="Sales"
          headline={sales ? money(sales.revenue_won) : "No data"}
          chart={<MiniColumns rows={entries(sales?.revenue_by_lead_source)} color="bg-sales" format={(n) => money(n)} />}
          caption="Revenue won by lead source"
          footLabel="Win rate"
          footValue={sales ? pct(sales.win_rate) : "n/a"}
        />
        <DeptCard
          href={`/projects${query}`}
          icon={Briefcase}
          title="Project Delivery"
          headline={projects ? `${count(projects.active_projects)} active` : "No data"}
          flag={projects?.blocked_projects ? `${projects.blocked_projects} blocked` : undefined}
          chart={<MiniColumns rows={teamActive} color="bg-projects" />}
          caption="Active projects by team"
          footLabel="On-time rate"
          footValue={projects ? pct(projects.on_time_completion_rate) : "n/a"}
        />
        <DeptCard
          href={`/people${query}`}
          icon={Users}
          title="People Ops"
          headline={people ? `${count(people.active_headcount)} headcount` : "No data"}
          chart={
            <div className="flex h-16 flex-col justify-end gap-2">
              <SplitBar a={people?.new_hires ?? 0} b={people?.exits ?? 0} colorA="bg-people" colorB="bg-sales" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-people" /> Hires</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-sales" /> Exits</span>
              </div>
            </div>
          }
          caption="New hires against exits"
          footLabel="Hires vs exits"
          footValue={people ? `${people.new_hires} / ${people.exits}` : "n/a"}
        />
      </div>

      <Link href={`/data-quality${query}`} className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-shadow hover:shadow-md">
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
