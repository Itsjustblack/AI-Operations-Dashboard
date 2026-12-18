import { Suspense } from "react";
import { AiWarningsCard, Section, Stat, StatGrid, WarningsCard } from "@/components/blocks";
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

function DataQuality({ report }: { report: Report }) {
  const groups: [string, string[]][] = [
    ["Sales", report.sales?.warnings ?? []],
    ["Project Delivery", report.projects?.warnings ?? []],
    ["People Ops", report.people?.warnings ?? []],
  ];
  const ai = report.insights?.data_quality_warnings ?? [];
  const counts: [string, number][] = [...groups.map(([n, w]): [string, number] => [n, w.length]), ["Flagged by Claude", ai.length]];
  return (
    <>
      <StatGrid>
        {counts.map(([name, n]) => (
          <Stat key={name} label={name} value={String(n)} hint={n === 1 ? "warning" : "warnings"} />
        ))}
      </StatGrid>
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map(([name, w]) => (
          <WarningsCard key={name} title={name} warnings={w} />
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
