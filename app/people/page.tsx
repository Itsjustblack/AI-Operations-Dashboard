import { Suspense } from "react";
import { DeptInsights, DeptScope, EmptyPeriod, Section, Stat, StatGrid, WarningsCard } from "@/components/blocks";
import { BarList } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { noRecords, type Report } from "@/lib/data";
import { count, days, entries, pct } from "@/lib/format";

function People({ report }: { report: Report }) {
  const m = report.people;
  if (!m) return <p className="text-sm text-destructive">No People Ops metrics were saved for this run.</p>;

  return (
    <DeptScope dept="people_ops">
      {noRecords(m) && <EmptyPeriod source="People Ops" />}
      <StatGrid>
        <Stat label="Active headcount" value={count(m.active_headcount)} hint={`${count(m.active_headcount_at_start)} at period start`} />
        <Stat label="New hires" value={count(m.new_hires)} />
        <Stat label="Exits" value={count(m.exits)} />
        <Stat label="Attrition rate" value={pct(m.attrition_rate)} />
        <Stat label="Applications" value={count(m.applications)} />
        <Stat label="Offers accepted" value={count(m.offers_accepted)} />
        <Stat label="Time to hire" value={days(m.time_to_hire_days)} />
        <Stat label="Offer acceptance time" value={days(m.offer_acceptance_time_days)} />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Headcount by department" description="Active at the end of the period">
          <BarList rows={entries(m.headcount_by_department)} color="bg-people" />
        </Section>
        <Section title="Exits by department" description="Exit date inside the period">
          <BarList rows={entries(m.exits_by_department)} color="bg-people" empty="No exits in this period." />
        </Section>
      </div>
      <DeptInsights insights={report.insights} department="people_ops" />
      <WarningsCard title="People Ops data quality" warnings={m.warnings} />
    </DeptScope>
  );
}

export default function Page({ searchParams }: PageProps<"/people">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="people">
        {({ report }) => <People report={report} />}
      </Shell>
    </Suspense>
  );
}
