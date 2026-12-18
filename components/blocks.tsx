import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Action, Department, DqWarning, Insights, Risk } from "@/lib/data";
import { cn } from "@/lib/utils";

export const DEPT_LABEL: Record<Department, string> = { sales: "Sales", project_delivery: "Project Delivery", people_ops: "People Ops" };

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</div>;
}

export function Section({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function DeptTag({ d }: { d: Department | null }) {
  return d ? <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{DEPT_LABEL[d]}</span> : null;
}

export function RiskList({ risks, empty = "Claude found no meaningful risks in this period." }: { risks: Risk[]; empty?: string }) {
  if (!risks.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="grid gap-2.5">
      {risks.map((r, i) => (
        <div key={i} className="rounded-lg border bg-muted/30 p-3">
          <p className="text-sm font-medium">
            <DeptTag d={r.department} />
            {r.title}
          </p>
          {r.evidence && <p className="mt-1 text-xs text-muted-foreground">Evidence: {r.evidence}</p>}
        </div>
      ))}
    </div>
  );
}

const PRIORITY_DOT = { high: "bg-status-critical", medium: "bg-status-warning", low: "bg-status-good" } as const;

export function ActionList({ actions, empty = "No actions needed for this period." }: { actions: Action[]; empty?: string }) {
  if (!actions.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  // High priority first; items with no priority last.
  const order = { high: 0, medium: 1, low: 2 };
  const sorted = [...actions].sort((a, b) => (a.priority ? order[a.priority] : 3) - (b.priority ? order[b.priority] : 3));
  return (
    <ul className="grid gap-2.5">
      {sorted.map((a, i) => (
        <li key={i} className="flex gap-2.5 text-sm">
          <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.priority ? PRIORITY_DOT[a.priority] : "bg-muted-foreground/40")} />
          <span>
            <DeptTag d={a.department} />
            {a.action}
            {a.priority && <span className="ml-1.5 text-xs text-muted-foreground">({a.priority} priority)</span>}
          </span>
        </li>
      ))}
    </ul>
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
        <div className="grid gap-2.5">
          {warnings.map((w, i) => (
            <div key={i} className="flex gap-2.5 rounded-lg border bg-muted/30 p-3">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-status-warning" />
              <div className="grid gap-1">
                <p className="text-sm font-medium">
                  <DeptTag d={w.department} />
                  {w.issue}
                </p>
                {w.impact && <p className="text-xs text-muted-foreground">Impact: {w.impact}</p>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Claude flagged no data quality issues for this period.</p>
      )}
    </Section>
  );
}
