// Amounts have no stated currency, so no symbol: 189450 -> "189,450", 287.76 -> "287.76".
export const money = (n: number | null) => (n === null ? "n/a" : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }));
// One decimal only when it matters: 0.6 -> "60%", 0.0556 -> "5.6%".
export const pct = (n: number | null) => (n === null ? "n/a" : `${Number((Number(n) * 100).toFixed(1))}%`);
// 5 -> "5 days", 29.33 -> "29.3 days", 1 -> "1 day".
export const days = (n: number | null) => (n === null ? "n/a" : `${Number(Number(n).toFixed(1))} ${Number(Number(n).toFixed(1)) === 1 ? "day" : "days"}`);
export const count = (n: number | null) => (n === null ? "n/a" : Number(n).toLocaleString("en-US"));
export const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const fmtTime = (t: string) => new Date(t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

// Sorted [key, value] pairs from a jsonb object, largest first.
export const entries = (o: Record<string, number> | null | undefined): [string, number][] =>
  Object.entries(o ?? {}).map(([k, v]): [string, number] => [k, Number(v)]).sort((a, b) => b[1] - a[1]);
// AI cost in USD; tiny amounts keep 4 decimals: 0.00132 -> "$0.0013", 0.00001 -> "under $0.0001".
export const usd = (n: number | null) => (n === null ? "not recorded" : n > 0 && n < 0.0001 ? "under $0.0001" : `$${n.toFixed(n < 1 ? 4 : 2)}`);

// Tidies numbers in Claude's text: "189450" -> "189,450", valid "2026-01-01" -> "1 Jan 2026"; leaves years and ids like PROJ-2001 alone.
export const tidyNumbers = (t: string) =>
  t
    .replace(/(?<![\w-])(\d{4})-(\d{2})-(\d{2})(?![\w-])/g, (m, y, mo, d) => {
      const date = new Date(`${m}T00:00:00Z`);
      return !isNaN(date.getTime()) && date.toISOString().startsWith(m) ? fmtDate(m) : m;
    })
    .replace(/(?<![\w.,\-/])(\d{4,})(\.\d+)?(?![\w\-/]|,\d)/g, (m, int: string, dec = "") =>
      int.length === 4 && !dec && /^(19|20)\d\d$/.test(int) ? m : Number(int).toLocaleString("en-US") + dec);

// Run length from two timestamps: 42 s, "1 min 5 s", "2 h 3 min"; null when unfinished or the times don't make sense.
export const duration = (from: string, to: string | null) => {
  if (!to) return null;
  const secs = Math.round((Date.parse(to) - Date.parse(from)) / 1000);
  if (!Number.isFinite(secs) || secs < 0) return null;
  if (secs < 60) return `${secs} s`;
  if (secs < 3600) return `${Math.floor(secs / 60)} min${secs % 60 ? ` ${secs % 60} s` : ""}`;
  return `${Math.floor(secs / 3600)} h${Math.floor((secs % 3600) / 60) ? ` ${Math.floor((secs % 3600) / 60)} min` : ""}`;
};
