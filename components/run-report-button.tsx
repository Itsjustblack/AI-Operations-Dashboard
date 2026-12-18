"use client";

import { useActionState } from "react";
import { runReport, type RunState } from "@/app/actions";
import { Button } from "@/components/ui/button";

// Starts the n8n run for the selected period and shows what n8n answered.
export function RunReportButton({ period, start, end, hasReport }: { period: string; start: string; end: string; hasReport: boolean }) {
  const [state, action, pending] = useActionState<RunState, FormData>(runReport, null);

  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="period" value={period} />
      <input type="hidden" name="start_date" value={start} />
      <input type="hidden" name="end_date" value={end} />
      {/* A stored report is reused by n8n unless we ask for a fresh one. */}
      <input type="hidden" name="force_refresh" value={hasReport ? "true" : "false"} />
      <Button type="submit" disabled={pending}>
        {pending ? "Running report..." : hasReport ? "Refresh report" : "Run report"}
      </Button>
      {state && <p className={state.ok ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>{state.message}</p>}
    </form>
  );
}
