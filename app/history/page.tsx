import Link from "next/link";
import { Suspense } from "react";
import { Section } from "@/components/blocks";
import { Shell, ShellFallback } from "@/components/shell";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getRuns, type RunRow } from "@/lib/data";
import { duration, fmtDate, fmtTime, usd } from "@/lib/format";
import { periodQuery, PRESETS } from "@/lib/period";

const STATUS: Record<RunRow["status"], { label: string; variant: "secondary" | "destructive" | "outline" }> = {
  completed: { label: "Completed", variant: "secondary" },
  failed: { label: "Failed", variant: "destructive" },
  running: { label: "Running", variant: "outline" },
  superseded: { label: "Replaced", variant: "outline" },
};

// Roomier than the default table: bigger text and taller rows.
const HEAD = "h-12 px-4 text-sm text-muted-foreground";
const CELL = "px-4 py-4";

async function Runs() {
  let runs: RunRow[];
  try {
    runs = await getRuns();
  } catch (e) {
    return <p className="text-sm text-destructive">{e instanceof Error ? e.message : String(e)}</p>;
  }
  if (!runs.length) return <p className="text-sm text-muted-foreground">No runs yet. Generate a report to start.</p>;
  return (
    <Table className="text-[15px]">
      <TableHeader>
        <TableRow>
          <TableHead className={HEAD}>Period</TableHead>
          <TableHead className={HEAD}>Dates</TableHead>
          <TableHead className={HEAD}>Status</TableHead>
          <TableHead className={HEAD}>Started</TableHead>
          <TableHead className={`${HEAD} text-right`}>Duration</TableHead>
          <TableHead className={`${HEAD} text-right`}>AI cost</TableHead>
          <TableHead className={`${HEAD} text-right`}>Warnings</TableHead>
          <TableHead className={HEAD} />
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((r) => (
          <TableRow key={r.run_id}>
            <TableCell className={CELL}>{PRESETS[r.period as keyof typeof PRESETS]?.label ?? "Custom range"}</TableCell>
            <TableCell className={`${CELL} text-muted-foreground`}>
              {fmtDate(r.start_date)} to {fmtDate(r.end_date)}
            </TableCell>
            <TableCell className={CELL}>
              <Badge variant={STATUS[r.status].variant} className="h-6 px-2.5 text-sm">{STATUS[r.status].label}</Badge>
              {r.error && <p className="mt-1.5 max-w-sm text-sm whitespace-normal text-destructive">{r.error}</p>}
            </TableCell>
            <TableCell className={`${CELL} text-muted-foreground`}>{fmtTime(r.started_at)}</TableCell>
            <TableCell className={`${CELL} text-right tabular-nums`}>{duration(r.started_at, r.finished_at) ?? <span className="text-muted-foreground">{r.status === "running" ? "Still running" : "n/a"}</span>}</TableCell>
            <TableCell className={`${CELL} text-right tabular-nums`}>{typeof r.cost_usd === "number" ? usd(r.cost_usd) : <span className="text-muted-foreground">{r.cost_usd === undefined ? "n/a" : "Not recorded"}</span>}</TableCell>
            <TableCell className={`${CELL} text-right tabular-nums`}>{r.warnings_count ?? "n/a"}</TableCell>
            <TableCell className={`${CELL} text-right`}>
              <Link href={`/${periodQuery(r)}`} className="text-[15px] font-medium text-sales hover:underline">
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
