import Link from "next/link";
import { Suspense } from "react";
import { Section } from "@/components/blocks";
import { Shell, ShellFallback } from "@/components/shell";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getRuns, type RunRow } from "@/lib/data";
import { fmtDate, fmtTime } from "@/lib/format";
import { periodQuery, PRESETS } from "@/lib/period";

const STATUS: Record<RunRow["status"], { label: string; variant: "secondary" | "destructive" | "outline" }> = {
  completed: { label: "Completed", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
  running: { label: "Running", variant: "outline" },
  superseded: { label: "Replaced", variant: "outline" },
};

async function Runs() {
  let runs: RunRow[];
  try {
    runs = await getRuns();
  } catch (e) {
    return <p className="text-sm text-destructive">{e instanceof Error ? e.message : String(e)}</p>;
  }
  if (!runs.length) return <p className="text-sm text-muted-foreground">No runs yet. Generate a report to start.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Period</TableHead>
          <TableHead>Dates</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Started</TableHead>
          <TableHead className="text-right">Warnings</TableHead>
          <TableHead />
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((r) => (
          <TableRow key={r.run_id}>
            <TableCell>{PRESETS[r.period as keyof typeof PRESETS]?.label ?? "Custom range"}</TableCell>
            <TableCell className="text-muted-foreground">
              {fmtDate(r.start_date)} to {fmtDate(r.end_date)}
            </TableCell>
            <TableCell>
              <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge>
              {r.error && <p className="mt-1 max-w-xs text-xs whitespace-normal text-destructive">{r.error}</p>}
            </TableCell>
            <TableCell className="text-muted-foreground">{fmtTime(r.started_at)}</TableCell>
            <TableCell className="text-right tabular-nums">{r.warnings_count ?? "n/a"}</TableCell>
            <TableCell className="text-right">
              <Link href={`/${periodQuery(r)}`} className="text-sm text-sales hover:underline">
                Open
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function Page({ searchParams }: PageProps<"/history">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="history" needsReport={false}>
        {() => (
          <Section title="Recent reports" description="The last 50 runs across all periods. Open shows the latest completed report for that period.">
            <Suspense fallback={<p className="text-sm text-muted-foreground">Loading runs...</p>}>
              <Runs />
            </Suspense>
          </Section>
        )}
      </Shell>
    </Suspense>
  );
}
