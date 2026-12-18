import { Suspense } from "react";
import { DeptInsights, DeptScope, EmptyPeriod, Section, Stat, StatGrid, WarningsCard } from "@/components/blocks";
import { BarList } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { noRecords, type Report } from "@/lib/data";
import { count, entries, money, pct } from "@/lib/format";

function Sales({ report }: { report: Report }) {
  const m = report.sales;
  if (!m) return <p className="text-sm text-destructive">No sales metrics were saved for this run.</p>;
  const bySource = entries(m.revenue_by_lead_source);

  return (
    <DeptScope dept="sales">
      {noRecords(m) && <EmptyPeriod source="sales" />}
      <StatGrid>
        <Stat label="Revenue won" value={money(m.revenue_won)} />
        <Stat label="Pipeline value" value={money(m.pipeline_value)} />
        <Stat label="Win rate" value={pct(m.win_rate)} hint={`${count(m.closed_won_deals)} won / ${count(m.closed_lost_deals)} lost`} />
        <Stat label="Total leads" value={count(m.total_leads)} />
        <Stat label="Closed won deals" value={count(m.closed_won_deals)} />
        <Stat label="Closed lost deals" value={count(m.closed_lost_deals)} />
        <Stat label="Marketing spend" value={money(m.marketing_spend)} />
        <Stat label="Cost per lead" value={money(m.cost_per_lead)} />
      </StatGrid>
      <Section title="Revenue won by lead source" description="Closed Won revenue in the period, with each source's share of the total">
        <BarList rows={bySource} color="bg-sales" format={(n) => money(n)} share />
      </Section>
      <DeptInsights insights={report.insights} department="sales" />
      <WarningsCard title="Sales data quality" warnings={m.warnings} />
    </DeptScope>
  );
}

export default function Page({ searchParams }: PageProps<"/sales">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="sales">
        {({ report }) => <Sales report={report} />}
      </Shell>
    </Suspense>
  );
}
