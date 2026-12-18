"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarRange, Download, FileText, RefreshCw } from "lucide-react";
import { runReport, type RunState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { REFERENCE_DATE } from "@/lib/period";

// Custom date range behind a popover; applying it updates the URL.
export function CustomRange({ path, active, start, end }: { path: string; active: boolean; start: string; end: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(end);
  const bad = !from || !to || from > to;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant={active ? "default" : "outline"} className="rounded-full" />}>
        <CalendarRange data-icon="inline-start" /> Custom range
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        <div className="grid gap-1">
          <Label htmlFor="from">From</Label>
          <Input id="from" type="date" min="2025-01-01" max={REFERENCE_DATE} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="to">To</Label>
          <Input id="to" type="date" min="2025-01-01" max={REFERENCE_DATE} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {from > to && to && <p className="text-xs text-destructive">The end date must be on or after the start date.</p>}
        <Button
          disabled={bad}
          onClick={() => {
            setOpen(false);
            router.push(`${path}?period=custom&start=${from}&end=${to}`);
          }}
        >
          Apply range
        </Button>
      </PopoverContent>
    </Popover>
  );
}

// Downloads the period's metrics and warnings as CSV, built in the browser from what the page shows.
export function ExportButtons({ rows, filename, disabled }: { rows: string[][]; filename: string; disabled: boolean }) {
  const csv = () => {
    const quote = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const blob = new Blob([rows.map((r) => r.map(quote).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <Button variant="outline" size="sm" disabled={disabled} onClick={csv}>
        <Download data-icon="inline-start" /> Export CSV
      </Button>
      <Button variant="outline" size="sm" disabled={disabled} onClick={() => window.print()}>
        <FileText data-icon="inline-start" /> Export PDF
      </Button>
    </>
  );
}

// Starts the n8n run for the selected period and shows what n8n answered.
export function GenerateReport({ period, start, end, hasReport }: { period: string; start: string; end: string; hasReport: boolean }) {
  const [state, action, pending] = useActionState<RunState, FormData>(runReport, null);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="start_date" value={start} />
      <input type="hidden" name="end_date" value={end} />
      {/* n8n reuses a stored report unless asked for a fresh one. */}
      <input type="hidden" name="force_refresh" value={hasReport ? "true" : "false"} />
      <Button type="submit" size="sm" disabled={pending} className="bg-action text-white hover:bg-action/85">
        <RefreshCw data-icon="inline-start" className={pending ? "animate-spin" : ""} />
        {pending ? "Generating..." : hasReport ? "Regenerate report" : "Generate report"}
      </Button>
      {state && (
        <p role="status" className={`max-w-xs truncate text-xs ${state.ok ? "text-muted-foreground" : "text-destructive"}`} title={state.message}>
          {state.message}
        </p>
      )}
    </form>
  );
}
