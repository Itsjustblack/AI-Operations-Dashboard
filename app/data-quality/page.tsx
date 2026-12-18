import { Suspense } from "react";
import { AiWarningsCard, DEPT_VAR, DeptScope, Section, WarningsCard } from "@/components/blocks";
import { Shell, ShellFallback } from "@/components/shell";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getFlaggedRecords, type Report } from "@/lib/data";

// Source rows stored in Supabase that are invalid or carry warnings. Not period-filtered.
async function FlaggedRows() {
  let rows;
  try {
    rows = await getFlaggedRecords();
  } catch (e) {
    return <p className="text-sm text-destructive">{e instanceof Error ? e.message : String(e)}</p>;
  }
  if (!rows.length) return <p className="text-sm text-muted-foreground">No stored source rows are invalid or carry warnings.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Source</TableHead>
          <TableHead>Record</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Issues</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={`${r.source}-${r.id}`}>
            <TableCell className="text-muted-foreground">{r.source}</TableCell>
            <TableCell className="font-mono text-xs">{r.id}</TableCell>
            <TableCell>{r.valid ? <Badge variant="secondary">Kept, warning</Badge> : <Badge variant="destructive">Skipped, invalid</Badge>}</TableCell>
            <TableCell className="text-sm whitespace-normal">{[...r.errors, ...r.warnings].join("; ")}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Per department: issues from n8n's data checks and issues Claude flagged, counted apart since they can overlap.
function CountTile({ name, checks, claude }: { name: string; checks: number; claude: number }) {
  const num = (n: number) => <span className={n ? "text-3xl font-semibold tabular-nums" : "text-3xl font-semibold text-muted-foreground/50 tabular-nums"}>{n}</span>;
  return (
    <div className="rounded-sm bg-card p-5 ring-1 ring-foreground/10">
      <p className="text-base font-semibold">{name}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          {num(checks)}
          <p className="text-sm text-muted-foreground">Data checks</p>
        </div>
        <div>
          {num(claude)}
          <p className="text-sm text-muted-foreground">Flagged by Claude</p>
        </div>
      </div>
    </div>
  );
}

function DataQuality({ report }: { report: Report }) {
  const ai = report.insights?.data_quality_warnings ?? [];
  const groups: [string, keyof typeof DEPT_VAR, string[]][] = [
    ["Sales", "sales", report.sales?.warnings ?? []],
    ["Project Delivery", "project_delivery", report.projects?.warnings ?? []],
    ["People Ops", "people_ops", report.people?.warnings ?? []],
  ];
  const general = ai.filter((w) => !w.department || w.department === "cross_department").length;
  return (
    <>
      <p className="text-base text-muted-foreground">
        Issues that lower confidence in this period&apos;s numbers. <strong className="font-medium text-foreground">Data checks</strong> are rules n8n runs on every row (blank dates, missing status, skipped rows).{" "}
        <strong className="font-medium text-foreground">Flagged by Claude</strong> are notes Claude adds after reading the metrics. Both can point at the same problem.
      </p>
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map(([name, dept, w]) => (
          <DeptScope key={name} dept={dept}>
            <CountTile name={name} checks={w.length} claude={ai.filter((x) => x.department === dept).length} />
          </DeptScope>
        ))}
      </div>
      {general > 0 && <p className="text-sm text-muted-foreground">Claude also flagged {general} issue(s) that cover more than one department.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map(([name, dept, w]) => (
          <DeptScope key={name} dept={dept}>
            <WarningsCard title={`${name} data checks`} warnings={w} />
          </DeptScope>
        ))}
        <AiWarningsCard warnings={ai} />
      </div>
      <Section title="Flagged source rows" description="Every stored row that was skipped as invalid or kept with a warning, across all periods">
        <Suspense fallback={<p className="text-sm text-muted-foreground">Loading rows...</p>}>
          <FlaggedRows />
        </Suspense>
      </Section>
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/data-quality">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="data-quality">
        {({ report }) => <DataQuality report={report} />}
      </Shell>
    </Suspense>
  );
}
