"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { differenceInCalendarDays, format } from "date-fns";
import type { DateRange } from "react-day-picker";
import { CalendarRange, ChevronDown, Download, RefreshCw } from "lucide-react";
import { runReport, type RunState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DATA_START, REFERENCE_DATE } from "@/lib/period";
import { cn } from "@/lib/utils";

// Source data runs from Jan 2025 to the reference date, so the calendar stops there.
const toDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => format(d, "yyyy-MM-dd");
const FIRST_DAY = toDate(DATA_START);
const LAST_DAY = toDate(REFERENCE_DATE);

const SHORTCUTS: [string, string, string][] = [
  ["Q1 2025", "2025-01-01", "2025-03-31"],
  ["Q2 2025", "2025-04-01", "2025-06-30"],
  ["Q3 2025", "2025-07-01", "2025-09-30"],
  ["Q4 2025", "2025-10-01", "2025-12-31"],
  ["Q1 2026", "2026-01-01", "2026-03-31"],
  ["Q2 2026", "2026-04-01", "2026-06-30"],
  ["All of 2025", "2025-01-01", "2025-12-31"],
  ["All data", DATA_START, REFERENCE_DATE],
];

// Custom range in a side sheet with a range calendar; Apply puts the range in the URL.
export function CustomRange({ path, active, start, end }: { path: string; active: boolean; start: string; end: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const initial = (): DateRange | undefined => (active && start && end ? { from: toDate(start), to: toDate(end) } : undefined);
  const [range, setRange] = useState<DateRange | undefined>(initial);
  const [month, setMonth] = useState<Date>(range?.from ?? LAST_DAY);
  const complete = !!range?.from && !!range?.to;
  const label = (d?: Date) => (d ? format(d, "d MMM yyyy") : "Pick a date");

  const pick = (from: string, to: string) => {
    setRange({ from: toDate(from), to: toDate(to) });
    setMonth(toDate(from));
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        // Reopening starts from the period on screen, not a half-picked range.
        if (o) {
          const r = initial();
          setRange(r);
          setMonth(r?.from ?? LAST_DAY);
        }
      }}
    >
      <SheetTrigger render={<Button variant={active ? "default" : "outline"} />}>
        <CalendarRange data-icon="inline-start" /> Custom range
      </SheetTrigger>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Custom range</SheetTitle>
          <SheetDescription>Click a start date, then an end date. Data runs from 1 Jan 2025 to 30 Jun 2026.</SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
          <div className="grid grid-cols-2 gap-2">
            {(["From", "To"] as const).map((k) => {
              const d = k === "From" ? range?.from : range?.to;
              return (
                <div key={k} className={cn("rounded-sm border p-3", d && "border-primary/40 bg-primary/5")}>
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className={cn("text-sm font-medium", !d && "text-muted-foreground")}>{label(d)}</p>
                </div>
              );
            })}
          </div>

          <Calendar
            mode="range"
            selected={range}
            onSelect={setRange}
            month={month}
            onMonthChange={setMonth}
            captionLayout="dropdown"
            startMonth={FIRST_DAY}
            endMonth={LAST_DAY}
            disabled={[{ before: FIRST_DAY }, { after: LAST_DAY }]}
            className="w-full rounded-sm border [--cell-size:--spacing(10)]"
            classNames={{ root: "w-full" }}
          />

          <div className="grid gap-2">
            <p className="text-xs font-medium text-muted-foreground">Shortcuts</p>
            <div className="flex flex-wrap gap-1.5">
              {SHORTCUTS.map(([name, from, to]) => {
                const on = range?.from && range?.to && toIso(range.from) === from && toIso(range.to) === to;
                return (
                  <Button key={name} size="sm" variant={on ? "default" : "outline"} onClick={() => pick(from, to)}>
                    {name}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <SheetFooter className="border-t">
          <p className="text-sm text-muted-foreground">
            {complete ? `${differenceInCalendarDays(range!.to!, range!.from!) + 1} days selected` : range?.from ? "Now pick an end date" : "No range selected"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <SheetClose render={<Button variant="outline" />}>Cancel</SheetClose>
            <Button
              disabled={!complete}
              onClick={() => {
                setOpen(false);
                router.push(`${path}?period=custom&start=${toIso(range!.from!)}&end=${toIso(range!.to!)}`);
              }}
            >
              Apply range
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export type ExportFile = { label: string; hint: string; rows: string[][]; filename: string };

// Export dropdown: each choice downloads its own CSV, built in the browser from the loaded report.
export function ExportMenu({ files, disabled }: { files: ExportFile[]; disabled: boolean }) {
  const download = (f: ExportFile) => {
    const quote = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    // The BOM makes Excel read the file as UTF-8, so characters like "–" or "×" don't turn into junk.
    const blob = new Blob(["\uFEFF" + f.rows.map((r) => r.map(quote).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = f.filename;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" disabled={disabled} />}>
        <Download data-icon="inline-start" /> Export CSV <ChevronDown data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {files.map((f) => (
          <DropdownMenuItem key={f.label} disabled={f.rows.length < 2} onClick={() => download(f)} className="flex-col items-start gap-0.5 px-3 py-2.5">
            <span className="text-sm font-medium">{f.label}</span>
            <span className="text-xs text-muted-foreground">{f.rows.length < 2 ? "Nothing to export for this period" : f.hint}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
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
