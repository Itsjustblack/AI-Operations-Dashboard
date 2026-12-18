import Link from "next/link";
import { AlertTriangle, History } from "lucide-react";
import { AppSidebar, MobileNav, NAV, type PageKey } from "@/components/app-sidebar";
import { CustomRange, ExportCsvButton, GenerateReport } from "@/components/top-bar-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { getReport, warningCount, type Report } from "@/lib/data";
import { fmtDate, fmtTime } from "@/lib/format";
import { parsePeriod, periodQuery, PRESETS, type Period } from "@/lib/period";
import { cn } from "@/lib/utils";

type Params = Record<string, string | string[] | undefined>;
type Ctx = { report: Report; period: Period; query: string };

// Flat rows for the CSV export: section, metric, value.
function csvRows(r: Report, p: Period): string[][] {
  const rows: string[][] = [["section", "metric", "value"], ["period", "label", p.label], ["period", "start_date", p.start_date], ["period", "end_date", p.end_date]];
  const add = (section: string, o: object | null) => {
    for (const [k, v] of Object.entries(o ?? {})) {
      if (["run_id", "created_at", "record_count"].includes(k)) continue;
      if (Array.isArray(v)) v.forEach((x) => rows.push([section, k, String(x)]));
      else if (v && typeof v === "object") for (const [kk, vv] of Object.entries(v)) rows.push([section, `${k}.${kk}`, typeof vv === "object" ? JSON.stringify(vv) : String(vv)]);
      else rows.push([section, k, v === null ? "" : String(v)]);
    }
  };
  add("sales", r.sales);
  add("project_delivery", r.projects);
  add("people_ops", r.people);
  if (r.insights) {
    rows.push(["ai", "executive_summary", r.insights.executive_summary ?? ""]);
    r.insights.risks.forEach((x) => rows.push(["ai", "risk", `${x.department ?? ""}: ${x.title}${x.severity ? ` [${x.severity}]` : ""}${x.detail ? ` (${x.detail})` : ""}`]));
    r.insights.recommended_actions.forEach((x) => rows.push(["ai", "recommended_action", `${x.department ?? ""}: ${x.action}${x.priority ? ` [${x.priority}]` : ""}${x.reason ? ` (${x.reason})` : ""}`]));
    r.insights.data_quality_warnings.forEach((x) => rows.push(["ai", "data_quality_warning", `${x.department ?? ""}: ${x.issue}${x.impact ? ` (impact: ${x.impact})` : ""}`]));
  }
  return rows;
}

function NoReport({ latest }: { latest: Report["latestAttempt"] }) {
  return (
    <Alert>
      <AlertTriangle />
      <AlertTitle>No report for this period yet</AlertTitle>
      <AlertDescription>
        {latest?.status === "failed"
          ? `The last run failed${latest.error ? `: ${latest.error.replace(/\.?$/, ".")}` : "."} Click Generate report to try again.`
          : latest?.status === "running"
            ? "A run for this period is in progress. Reload in a minute."
            : "Click Generate report to pull the three sources and build it."}
      </AlertDescription>
    </Alert>
  );
}

// Sidebar, top bar and period header around a page; loads the report once and hands it to the page.
export async function Shell({ searchParams, active, needsReport = true, children }: { searchParams: Promise<Params>; active: PageKey; needsReport?: boolean; children: (ctx: Ctx) => React.ReactNode }) {
  const params = await searchParams;
  const parsed = parsePeriod(params);
  const path = NAV.find((n) => n.key === active)!.href;

  let report: Report | null = null;
  let loadError: string | null = null;
  if ("period" in parsed) {
    try {
      report = await getReport(parsed.period.idempotency_key);
    } catch (e) {
      loadError = e instanceof Error ? e.message : String(e);
    }
  }

  const period = "period" in parsed ? parsed.period : null;
  const query = period ? periodQuery(period) : "";
  const warnings = report ? warningCount(report) : 0;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

  let body: React.ReactNode;
  if ("error" in parsed)
    body = (
      <Alert variant="destructive">
        <AlertTitle>Invalid reporting period</AlertTitle>
        <AlertDescription>{parsed.error}</AlertDescription>
      </Alert>
    );
  else if (loadError)
    body = (
      <Alert variant="destructive">
        <AlertTitle>Could not load the report from Supabase</AlertTitle>
        <AlertDescription>{loadError}</AlertDescription>
      </Alert>
    );
  else if (needsReport && !report!.run) body = <NoReport latest={report!.latestAttempt} />;
  else body = children({ report: report!, period: period!, query });

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      <AppSidebar active={active} query={query} badges={{ "data-quality": warnings }} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b bg-background/95 px-4 py-2.5 backdrop-blur md:px-6 print:static print:border-0">
          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            {Object.entries(PRESETS).map(([key, p]) => (
              <Link key={key} href={`${path}?period=${key}`} className={cn(buttonVariants({ variant: period?.period === key ? "default" : "outline" }), "rounded-full")}>
                {p.label}
              </Link>
            ))}
            <CustomRange path={path} active={period?.period === "custom" || "error" in parsed} start={period?.start_date ?? one(params.start)} end={period?.end_date ?? one(params.end)} />
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-1.5 print:hidden">
            <ExportCsvButton rows={report?.run && period ? csvRows(report, period) : []} filename={`ai-ops-report_${period?.idempotency_key ?? "period"}.csv`} disabled={!report?.run} />
            <Link href={`/history${query}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <History data-icon="inline-start" /> Recent reports
            </Link>
            {period && <GenerateReport period={period.period} start={period.start_date} end={period.end_date} hasReport={!!report?.run} />}
          </div>
        </header>
        <MobileNav active={active} query={query} />
        <main className="mx-auto grid w-full max-w-6xl gap-6 p-4 md:p-6">
          {period && (
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{period.label}</p>
                <h1 className="text-2xl font-semibold tracking-tight">
                  {fmtDate(period.start_date)} to {fmtDate(period.end_date)}
                </h1>
              </div>
              {report?.run && <p className="text-xs text-muted-foreground">Last updated {fmtTime(report.run.finished_at ?? report.run.started_at)}</p>}
            </div>
          )}
          {body}
        </main>
      </div>
    </div>
  );
}

export function ShellFallback() {
  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      <div className="hidden w-60 border-r bg-sidebar md:block" />
      <main className="grid w-full max-w-6xl content-start gap-4 p-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </main>
    </div>
  );
}
