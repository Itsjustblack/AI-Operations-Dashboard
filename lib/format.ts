// Amounts have no stated currency, so no symbol: 189450 -> "189,450", 287.76 -> "287.76".
export const money = (n: number | null) => (n === null ? "n/a" : Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }));
export const pct = (n: number | null) => (n === null ? "n/a" : `${Math.round(Number(n) * 100)}%`);
export const days = (n: number | null) => (n === null ? "n/a" : `${Number(n).toFixed(1)} days`);
export const count = (n: number | null) => (n === null ? "n/a" : Number(n).toLocaleString("en-US"));
export const fmtDate = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const fmtTime = (t: string) => new Date(t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

// Sorted [key, value] pairs from a jsonb object, largest first.
export const entries = (o: Record<string, number> | null | undefined): [string, number][] =>
  Object.entries(o ?? {}).map(([k, v]): [string, number] => [k, Number(v)]).sort((a, b) => b[1] - a[1]);
