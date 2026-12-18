import { Suspense } from "react";
import { DeptInsights, Section, Stat, StatGrid, WarningsCard } from "@/components/blocks";
import { BarList } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Report } from "@/lib/data";
import { count, entries, money, pct } from "@/lib/format";

function Sales({ report }: { report: Report }) {
  const m = report.sales;
  if (!m) return <p className="text-sm text-destructive">No sales metrics were saved for this run.</p>;
  const bySource = entries(m.revenue_by_lead_source);
  const totalRevenue = bySource.reduce((t, [, v]) => t + v, 0);

  return (
    <>
      <StatGrid>
        <Stat label="Revenue won" value={money(m.revenue_won)} />
        <Stat label="Pipeline value" value={money(m.pipeline_value)} hint="Qualified + Proposal Sent" />
        <Stat label="Win rate" value={pct(m.win_rate)} hint={`${m.closed_won_deals} won / ${m.closed_lost_deals} lost`} />
        <Stat label="Total leads" value={count(m.total_leads)} />
        <Stat label="Closed won deals" value={count(m.closed_won_deals)} />
        <Stat label="Closed lost deals" value={count(m.closed_lost_deals)} />
        <Stat label="Marketing spend" value={money(m.marketing_spend)} />
        <Stat label="Cost per lead" value={money(m.cost_per_lead)} />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Revenue by lead source" description="Closed won revenue in the period">
          <BarList rows={bySource} color="bg-sales" format={(n) => money(n)} />
        </Section>
        <Section title="Lead source table" description="Same numbers as the chart">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Revenue won</TableHead>
                <TableHead className="text-right">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bySource.map(([s, v]) => (
                <TableRow key={s}>
                  <TableCell>{s}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(v)}</TableCell>
                  <TableCell className="text-right tabular-nums">{totalRevenue ? pct(v / totalRevenue) : "n/a"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      </div>
      <DeptInsights insights={report.insights} department="sales" />
      <WarningsCard title="Sales data quality" warnings={m.warnings} />
    </>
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
