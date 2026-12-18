import { AlertTriangle, Flag } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Action, Department, DqWarning, Insights, Risk } from "@/lib/data";
import { cn } from "@/lib/utils";

export const DEPT_LABEL: Record<Department, string> = { sales: "Sales", project_delivery: "Project Delivery", people_ops: "People Ops", cross_department: "Cross-department" };
const DEPT_ORDER: (Department | null)[] = ["sales", "project_delivery", "people_ops", "cross_department", null];
const DEPT_DOT: Record<Department, string> = { sales: "bg-sales", project_delivery: "bg-projects", people_ops: "bg-people", cross_department: "bg-muted-foreground" };

// Department colours: Sales blue, Project Delivery orange, People Ops pink.
export const DEPT_VAR: Record<"sales" | "project_delivery" | "people_ops", string> = { sales: "var(--color-sales)", project_delivery: "var(--color-projects)", people_ops: "var(--color-people)" };

// Sets --dept for everything inside, so stat cards and sections pick up the department colour.
export function DeptScope({ dept, children }: { dept: keyof typeof DEPT_VAR; children: React.ReactNode }) {
  return <div className="contents" style={{ "--dept": DEPT_VAR[dept] } as React.CSSProperties}>{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-sm bg-card p-5 ring-1 ring-foreground/10">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

// Shown when a metrics row was saved but no source records fell inside the period.
export function EmptyPeriod({ source }: { source: string }) {
  return <p className="rounded-sm border bg-muted/30 p-3 text-sm text-muted-foreground">No {source} records fell inside this period, so every figure below is zero or n/a.</p>;
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

export function Section({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("text-sm [--card-spacing:--spacing(5)]", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription className="text-sm">{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}


// Flat list for a single department page, so no department tag.
export function RiskList({ risks, empty = "Claude found no meaningful risks in this period." }: { risks: Risk[]; empty?: string }) {
  if (!risks.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="grid gap-2.5">
      {sortRisks(risks).map((r, i) => (
        <RiskItem key={i} r={r} />
      ))}
    </div>
  );
}

function RiskItem({ r }: { r: Risk }) {
  return (
    <div className="flex gap-2.5 rounded-sm border bg-muted/30 p-3">
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", r.severity ? LEVEL_DOT[r.severity] : "bg-muted-foreground/40")} />
      <div>
        <p className="text-sm font-medium">
          {r.title}
          {r.severity && <span className="ml-1.5 text-xs font-normal text-muted-foreground">({r.severity} severity)</span>}
        </p>
        {r.detail && <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>}
      </div>
    </div>
  );
}

// One heading per department (with a count), then that department's items, so the department is named once.
function DeptGroups<T extends { department: Department | null }>({ items, render }: { items: T[]; render: (item: T, i: number) => React.ReactNode }) {
  const groups = DEPT_ORDER.map((d) => [d, items.filter((x) => x.department === d)] as const).filter(([, list]) => list.length);
  return (
    <div className="grid gap-5">
      {groups.map(([d, list]) => (
        <div key={d ?? "general"} className="grid gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className={cn("size-2 rounded-full", d ? DEPT_DOT[d] : "bg-muted-foreground")} />
            {d ? DEPT_LABEL[d] : "General"}
            <span className="text-xs font-normal text-muted-foreground">{list.length}</span>
          </p>
          {list.map(render)}
        </div>
      ))}
    </div>
  );
}

export function GroupedRiskList({ risks, empty = "Claude found no meaningful risks in this period." }: { risks: Risk[]; empty?: string }) {
  if (!risks.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return <DeptGroups items={sortRisks(risks)} render={(r, i) => <RiskItem key={i} r={r} />} />;
}

export function GroupedActionList({ actions, empty = "No actions needed for this period." }: { actions: Action[]; empty?: string }) {
  if (!actions.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return <DeptGroups items={sortActions(actions)} render={(a, i) => <ActionItem key={i} a={a} />} />;
}

// Executive summary as one line per sentence, with the figures in bold so they stand out.
export function ExecutiveSummary({ text }: { text: string }) {
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter(Boolean);
  const bold = (s: string) =>
    s.split(/((?<![\w-])(?:\d{1,2} [A-Z][a-z]{2} \d{4}|[+-]?\d(?:[\d,]*\d)?(?:\.\d+)?%?)(?![\w-]))/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part));
  return (
    <ul className="grid gap-2.5">
      {sentences.map((s, i) => (
        <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-foreground/80">
          <span className="mt-2.5 h-px w-3 shrink-0 bg-border" />
          <span>{bold(s)}</span>
        </li>
      ))}
    </ul>
  );
}

const LEVEL_DOT = { high: "bg-status-critical", medium: "bg-status-warning", low: "bg-status-good" } as const;
const LEVEL_ORDER = { high: 0, medium: 1, low: 2 };

// High first; items with no level last.
function sortActions(actions: Action[]) {
  return [...actions].sort((a, b) => (a.priority ? LEVEL_ORDER[a.priority] : 3) - (b.priority ? LEVEL_ORDER[b.priority] : 3));
}
function sortRisks(risks: Risk[]) {
  return [...risks].sort((a, b) => (a.severity ? LEVEL_ORDER[a.severity] : 3) - (b.severity ? LEVEL_ORDER[b.severity] : 3));
}

function ActionItem({ a }: { a: Action }) {
  return (
    <div className="flex gap-2.5 rounded-sm border bg-muted/30 p-3 text-sm">
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.priority ? LEVEL_DOT[a.priority] : "bg-muted-foreground/40")} />
      <div>
        <p>
          {a.action}
          {a.priority && <span className="ml-1.5 text-xs text-muted-foreground">({a.priority} priority)</span>}
        </p>
        {a.reason && <p className="mt-1 text-sm text-muted-foreground">{a.reason}</p>}
      </div>
    </div>
  );
}

// Flat list for a single department page.
export function ActionList({ actions, empty = "No actions needed for this period." }: { actions: Action[]; empty?: string }) {
  if (!actions.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="grid gap-2.5">
      {sortActions(actions).map((a, i) => (
        <ActionItem key={i} a={a} />
      ))}
    </div>
  );
}

export function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid list-disc gap-1.5 pl-5 text-sm">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

// Claude's risks and actions for one department, used on the department pages.
export function DeptInsights({ insights, department }: { insights: Insights | null; department: Department }) {
  if (!insights) return null;
  const risks = insights.risks.filter((r) => r.department === department);
  const actions = insights.recommended_actions.filter((a) => a.department === department);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="AI risks and anomalies" description={`What Claude flagged for ${DEPT_LABEL[department]}`}>
        <RiskList risks={risks} empty={`No ${DEPT_LABEL[department]} risks flagged.`} />
      </Section>
      <Section title="Recommended actions" description="Highest priority first">
        <ActionList actions={actions} empty={`No ${DEPT_LABEL[department]} actions suggested.`} />
      </Section>
    </div>
  );
}

export function WarningsCard({ title, warnings }: { title: string; warnings: string[] }) {
  return (
    <Section title={title} description={warnings.length ? `${warnings.length} issue(s) that lower confidence in these numbers` : undefined}>
      {warnings.length ? (
        <ul className="grid gap-2">
          {warnings.map((w, i) => (
            <li key={i} className="flex gap-2 text-sm">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-warning" />
              {w}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No data quality issues for this period.</p>
      )}
    </Section>
  );
}

// Claude's data quality notes: what is wrong, then how it affects the numbers.
export function AiWarningsCard({ warnings }: { warnings: DqWarning[] }) {
  return (
    <Section title="Flagged by Claude" description={warnings.length ? `${warnings.length} issue(s) Claude says lower confidence in this report` : undefined}>
      {warnings.length ? (
        <DeptGroups
          items={warnings}
          render={(w, i) => (
            <div key={i} className="flex gap-2.5 rounded-sm border bg-muted/30 p-3">
              <Flag className="mt-0.5 size-4 shrink-0 fill-status-critical text-status-critical" />
              <div className="grid gap-1">
                <p className="text-sm font-medium">{w.issue}</p>
                {w.impact && <p className="text-sm text-muted-foreground">Impact: {w.impact}</p>}
              </div>
            </div>
          )}
        />
      ) : (
        <p className="text-sm text-muted-foreground">Claude flagged no data quality issues for this period.</p>
      )}
    </Section>
  );
}
