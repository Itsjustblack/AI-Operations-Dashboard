"use server";

import { refresh } from "next/cache";
import { customRangeError, PRESETS } from "@/lib/period";
import { cleanQuestion } from "@/lib/sanitize";

export type RunState = { ok: boolean; message: string } | null;

// Asks the n8n webhook to build the report for one period, then re-renders the page.
export async function runReport(_prev: RunState, form: FormData): Promise<RunState> {
  const url = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url) return { ok: false, message: "N8N_WEBHOOK_URL is not set in .env.local." };
  if (!secret) return { ok: false, message: "N8N_WEBHOOK_SECRET is not set in .env.local." };

  const period = String(form.get("period") ?? "");
  const start = form.get("start_date");
  const end = form.get("end_date");
  const custom = period === "custom";
  if (!custom && !(period in PRESETS)) return { ok: false, message: `Unknown period "${period}".` };
  const rangeError = custom ? customRangeError(start, end) : null;
  if (rangeError) return { ok: false, message: rangeError };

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
      headers: { "Content-Type": "application/json", "X-Webhook-Secret": secret },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    });
  } catch (e) {
    return { ok: false, message: `Could not reach n8n: ${e instanceof Error ? e.message : String(e)}` };
  }

  const text = await res.text();
  let json: { cached?: boolean; error?: string | { message?: string; details?: unknown[] } | null } | null = null;
  try {
    json = JSON.parse(text);
  } catch {}

  // A failed run sends error as a string; bad requests and crashes send { message, details }.
  const err = json?.error;
  const detail =
    typeof err === "string"
      ? err
      : err
        ? [err.message, ...(Array.isArray(err.details) ? err.details : [])].filter(Boolean).join(": ")
        : json
          ? ""
          : text;

  refresh();
  if (res.status === 401 || res.status === 403) return { ok: false, message: "n8n rejected the webhook secret. Check N8N_WEBHOOK_SECRET matches the n8n credential." };
  if (res.status === 409) return { ok: false, message: "A run for this period is already in progress. Try again in a minute." };
  if (!res.ok) return { ok: false, message: `n8n returned ${res.status}${detail ? `: ${detail}` : ""}` };
  return { ok: true, message: json?.cached ? "Loaded the saved report for this period." : "Report generated." };
}

export type AskState = { ok: boolean; question: string; answer: string | null; message: string | null; truncated: boolean } | null;

const MAX_QUESTION_LENGTH = 500;

// Sends one question about a stored run to the "Ask Report" n8n webhook and returns Claude's answer.
export async function askReport(_prev: AskState, form: FormData): Promise<AskState> {
  const question = cleanQuestion(form.get("question"));
  const runId = String(form.get("run_id") ?? "");
  const fail = (message: string): AskState => ({ ok: false, question, answer: null, message, truncated: false });

  const url = process.env.N8N_ASK_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url) return fail("N8N_ASK_WEBHOOK_URL is not set in .env.local.");
  if (!secret) return fail("N8N_WEBHOOK_SECRET is not set in .env.local.");
  if (!question) return fail("Type a question first.");
  if (question.length > MAX_QUESTION_LENGTH) return fail(`Keep the question under ${MAX_QUESTION_LENGTH} characters.`);
  if (!runId) return fail("There is no finished report for this period to ask about.");

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Webhook-Secret": secret },
      body: JSON.stringify({ run_id: runId, question }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (e) {
    return fail(`Could not reach n8n: ${e instanceof Error ? e.message : String(e)}`);
  }

  const text = await res.text();
  let json: { answer?: string | null; truncated?: boolean; error?: { message?: string; details?: unknown[] } | null } | null = null;
  try {
    json = JSON.parse(text);
  } catch {}

  if (res.status === 401 || res.status === 403) return fail("n8n rejected the webhook secret. Check N8N_WEBHOOK_SECRET matches the n8n credential.");
  if (res.status === 404 && !json) return fail("The Ask Report workflow isn't published in n8n.");
  if (!res.ok || !json?.answer) {
    const err = json?.error;
    const detail = err ? [err.message, ...(Array.isArray(err.details) ? err.details : [])].filter(Boolean).join(": ") : text.slice(0, 200);
    return fail(`n8n returned ${res.status}${detail ? `: ${detail}` : ""}`);
  }
  return { ok: true, question, answer: json.answer, message: null, truncated: !!json.truncated };
}
