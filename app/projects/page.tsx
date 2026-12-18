import { Suspense } from "react";
import { DeptInsights, DeptScope, EmptyPeriod, Section, Stat, StatGrid, WarningsCard } from "@/components/blocks";
import { BarList, StackedBarList } from "@/components/charts";
import { Shell, ShellFallback } from "@/components/shell";
import { noRecords, type Report } from "@/lib/data";
import { count, days, entries, money, pct } from "@/lib/format";

function Projects({ report }: { report: Report }) {
  const m = report.projects;
  if (!m) return <p className="text-sm text-destructive">No project metrics were saved for this run.</p>;
  const byTeam = Object.entries(m.delivery_load_by_team ?? {})
    .map(([t, v]): [string, number, number] => [t, v.active, v.completed])
    .sort((a, b) => b[1] + b[2] - (a[1] + a[2]));

  return (
    <DeptScope dept="project_delivery">
      {noRecords(m) && <EmptyPeriod source="project" />}
      <StatGrid>
        <Stat label="Active projects" value={count(m.active_projects)} />
        <Stat label="Completed projects" value={count(m.completed_projects)} />
        <Stat label="Blocked projects" value={count(m.blocked_projects)} />
        <Stat label="On-time completion rate" value={pct(m.on_time_completion_rate)} />
        <Stat label="Average delay" value={days(m.average_delay_days)} />
        <Stat label="Budget variance" value={money(m.budget_variance)} hint="Above 0 means over budget" />
        <Stat label="Over-budget projects" value={count(m.over_budget_projects)} />
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Delivery load by team" description="Active and completed projects">
          <StackedBarList rows={byTeam} series={[{ name: "Active", color: "bg-projects" }, { name: "Completed", color: "bg-completed" }]} />
        </Section>
        <Section title="Active projects by owner" description="Who carries the most open work">
          <BarList rows={entries(m.active_projects_by_owner)} color="bg-projects" />
        </Section>
      </div>
      <DeptInsights insights={report.insights} department="project_delivery" />
      <WarningsCard title="Project Delivery data quality" warnings={m.warnings} />
    </DeptScope>
  );
}

export default function Page({ searchParams }: PageProps<"/projects">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="projects">
        {({ report }) => <Projects report={report} />}
      </Shell>
    </Suspense>
  );
}
