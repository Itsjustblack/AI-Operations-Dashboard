import { Suspense } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { PeriodPicker } from "@/components/period-picker";
import { NoReport, ReportView } from "@/components/report";
import { RunReportButton } from "@/components/run-report-button";
import { getReport } from "@/lib/data";
import { parsePeriod, REFERENCE_DATE } from "@/lib/period";

const fmtDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtTime = (t: string) => new Date(t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  const parsed = parsePeriod(params);
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

  if ("error" in parsed) {
    return (
      <>
        <PeriodPicker active="custom" start={one(params.start)} end={one(params.end)} />
        <Alert variant="destructive">
          <AlertTitle>Invalid reporting period</AlertTitle>
          <AlertDescription>{parsed.error}</AlertDescription>
        </Alert>
      </>
    );
  }

  const { period } = parsed;
  let report;
  try {
    report = await getReport(period.idempotency_key);
  } catch (e) {
    return (
      <>
        <PeriodPicker active={period.period} start={period.start_date} end={period.end_date} />
        <Alert variant="destructive">
          <AlertTitle>Could not load the report from Supabase</AlertTitle>
          <AlertDescription>{e instanceof Error ? e.message : String(e)}</AlertDescription>
        </Alert>
      </>
    );
  }

  return (
    <>
      <PeriodPicker active={period.period} start={period.start_date} end={period.end_date} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
        <div className="grid gap-1">
          <p className="text-sm text-muted-foreground">Selected reporting period</p>
          <p className="text-lg font-semibold">
            {period.label}: {fmtDate(period.start_date)} to {fmtDate(period.end_date)}
          </p>
          {report.run && (
            <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary">Run completed</Badge>
              Last updated {fmtTime(report.run.finished_at ?? report.run.started_at)}
            </p>
          )}
        </div>
        <RunReportButton period={period.period} start={period.start_date} end={period.end_date} hasReport={!!report.run} />
      </div>
      {report.run ? <ReportView report={report} /> : <NoReport latest={report.latestAttempt} />}
    </>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto grid w-full max-w-7xl gap-6 p-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">AI Ops Report Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Koya Talent Sales, Project Delivery and People Ops, reported as of {REFERENCE_DATE.split("-").reverse().join("/")}.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading report...</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
