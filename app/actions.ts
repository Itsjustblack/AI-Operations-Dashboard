"use server";

import { refresh } from "next/cache";
import { isDate, PRESETS } from "@/lib/period";

export type RunState = { ok: boolean; message: string } | null;

// Asks the n8n webhook to build the report for one period, then re-renders the page.
export async function runReport(_prev: RunState, form: FormData): Promise<RunState> {
  const url = process.env.N8N_WEBHOOK_URL;
  if (!url) return { ok: false, message: "N8N_WEBHOOK_URL is not set in .env.local." };

  const period = String(form.get("period") ?? "");
  const start = form.get("start_date");
  const end = form.get("end_date");
  const custom = period === "custom";
  if (!custom && !(period in PRESETS)) return { ok: false, message: `Unknown period "${period}".` };
  if (custom && (!isDate(start) || !isDate(end))) return { ok: false, message: "A custom period needs a real start and end date." };

  const body = {
    period,
    start_date: custom ? start : null,
    end_date: custom ? end : null,
    force_refresh: form.get("force_refresh") === "true",
  };

  let res: Response;
  try {
    // The workflow answers once the run ends, so allow it time.
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (e) {
    return { ok: false, message: `Could not reach n8n: ${e instanceof Error ? e.message : String(e)}` };
  }

  const text = await res.text();
  let detail = text;
  try {
    const json = JSON.parse(text);
    detail = json.message ?? (Array.isArray(json.errors) ? json.errors.join("; ") : json.error) ?? text;
  } catch {}

  refresh();
  if (res.status === 409) return { ok: false, message: "A run for this period is already in progress. Try again in a minute." };
  if (!res.ok) return { ok: false, message: `n8n returned ${res.status}${detail ? `: ${detail}` : ""}` };
  return { ok: true, message: detail || "Report updated." };
}
