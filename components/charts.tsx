import { cn } from "@/lib/utils";

type Fmt = (n: number) => string;
const plain: Fmt = (n) => n.toLocaleString("en-US");

// Hover tooltip shared by every bar row; named group so a hovered parent card does not open them all.
function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute -top-8 left-0 z-10 hidden rounded-sm bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background shadow group-hover/bar:block">
      {children}
    </span>
  );
}

// One series as horizontal bars, largest first, value at the tip.
export function BarList({ rows, color, format = plain, empty = "No data for this period.", share = false }: { rows: [string, number][]; color: string; format?: Fmt; empty?: string; share?: boolean }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...rows.map(([, v]) => v), 1);
  const total = rows.reduce((t, [, v]) => t + v, 0);
  return (
    <div className="grid gap-2.5">
      {rows.map(([label, value]) => (
        <div key={label} className="group/bar relative grid grid-cols-[minmax(6rem,9rem)_1fr] items-center gap-3">
          <span className="truncate text-sm text-muted-foreground">{label}</span>
          <div className="flex items-center gap-2">
            <div className={cn("h-5 rounded-r-[4px]", color)} style={{ width: `${Math.max((value / max) * 85, value ? 1.5 : 0)}%` }} />
            <span className="text-sm font-medium whitespace-nowrap tabular-nums">
              {format(value)}
              {share && total > 0 && <span className="font-normal text-muted-foreground"> · {Math.round((value / total) * 100)}%</span>}
            </span>
          </div>
          <Tip>
            {label}: {format(value)}{total ? ` (${Math.round((value / total) * 100)}% of total)` : ""}
          </Tip>
        </div>
      ))}
    </div>
  );
}

// Two series stacked per row, with a legend, e.g. active and completed projects per team.
export function StackedBarList({ rows, series }: { rows: [string, number, number][]; series: [{ name: string; color: string }, { name: string; color: string }] }) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No data for this period.</p>;
  const max = Math.max(...rows.map(([, a, b]) => a + b), 1);
  return (
    <div className="grid gap-3">
      <div className="flex gap-4 text-xs text-muted-foreground">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-sm", s.color)} /> {s.name}
          </span>
        ))}
      </div>
      {rows.map(([label, a, b]) => (
        <div key={label} className="group/bar relative grid grid-cols-[minmax(6rem,9rem)_1fr] items-center gap-3">
          <span className="truncate text-sm text-muted-foreground">{label}</span>
          <div className="flex items-center gap-2">
            <div className="flex h-5 gap-0.5" style={{ width: `${((a + b) / max) * 85}%` }}>
              {a > 0 && <div className={cn("h-full", series[0].color, b === 0 && "rounded-r-[4px]")} style={{ flexGrow: a }} />}
              {b > 0 && <div className={cn("h-full rounded-r-[4px]", series[1].color)} style={{ flexGrow: b }} />}
            </div>
            <span className="text-sm font-medium tabular-nums">{a + b}</span>
          </div>
          <Tip>
            {label}: {a} {series[0].name.toLowerCase()}, {b} {series[1].name.toLowerCase()}
          </Tip>
        </div>
      ))}
    </div>
  );
}

// A thin whole split into two parts, e.g. hires vs exits.
export function SplitBar({ a, b, colorA, colorB }: { a: number; b: number; colorA: string; colorB: string }) {
  if (a + b === 0) return <div className="h-2 rounded-full bg-muted" />;
  return (
    <div className="flex h-2 gap-0.5">
      {a > 0 && <div className={cn("h-full rounded-full", colorA)} style={{ flexGrow: a }} />}
      {b > 0 && <div className={cn("h-full rounded-full", colorB)} style={{ flexGrow: b }} />}
    </div>
  );
}

// Small columns for the overview cards; the label row underneath names each column.
export function MiniColumns({ rows, color, format = plain }: { rows: [string, number][]; color: string; format?: Fmt }) {
  if (!rows.length) return <div className="flex h-16 items-end text-xs text-muted-foreground">No data</div>;
  const max = Math.max(...rows.map(([, v]) => v), 1);
  return (
    <div className="flex h-16 items-end gap-1.5">
      {rows.map(([label, v]) => (
        <div key={label} className="group/bar relative flex h-full flex-1 items-end">
          <div className={cn("w-full rounded-t-[4px]", color)} style={{ height: `${Math.max((v / max) * 100, v ? 4 : 0)}%` }} />
          <Tip>
            {label}: {format(v)}
          </Tip>
        </div>
      ))}
    </div>
  );
}
