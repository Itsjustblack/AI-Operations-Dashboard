// Mirrors calculate_reporting_period.js in n8n, so the dashboard looks up the same idempotency_key.

export const REFERENCE_DATE = "2026-06-30";

export const PRESETS = {
  last_30_days: { label: "Last 30 days", start: "2026-05-31" },
  last_90_days: { label: "Last 90 days", start: "2026-04-01" },
  ytd: { label: "Year to date", start: "2026-01-01" },
} as const;

export type PeriodKey = keyof typeof PRESETS | "custom";

export type Period = {
  period: PeriodKey;
  label: string;
  start_date: string;
  end_date: string;
  idempotency_key: string;
};

// True only for a real YYYY-MM-DD date (rejects 2026-02-30).
export function isDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// Returns the period from the URL, or an error message for a bad custom range.
export function parsePeriod(params: Record<string, string | string[] | undefined>): { period: Period } | { error: string } {
  const key = (one(params.period) ?? "ytd").toLowerCase();

  if (key === "custom") {
    const start = one(params.start);
    const end = one(params.end);
    if (!isDate(start) || !isDate(end)) return { error: "A custom period needs a real start and end date." };
    if (start > end) return { error: "The end date must be on or after the start date." };
    return { period: { period: "custom", label: "Custom range", start_date: start, end_date: end, idempotency_key: `${start}_${end}` } };
  }

  if (!(key in PRESETS)) return { error: `Unknown period "${key}".` };
  const preset = PRESETS[key as keyof typeof PRESETS];
  return {
    period: {
      period: key as PeriodKey,
      label: preset.label,
      start_date: preset.start,
      end_date: REFERENCE_DATE,
      idempotency_key: `${preset.start}_${REFERENCE_DATE}`,
    },
  };
}

// Query string that reopens a period, e.g. "?period=ytd" or "?period=custom&start=...&end=...".
export function periodQuery(p: { period: string; start_date: string; end_date: string }) {
  return p.period === "custom" || !(p.period in PRESETS) ? `?period=custom&start=${p.start_date}&end=${p.end_date}` : `?period=${p.period}`;
}
