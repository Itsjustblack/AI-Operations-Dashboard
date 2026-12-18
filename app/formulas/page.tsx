import { Suspense } from "react";
import { DeptScope, Section } from "@/components/blocks";
import { Shell, ShellFallback } from "@/components/shell";
import { FORMULAS } from "@/lib/formulas";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Collect", text: "Pull records from Google Sheets (Sales), Airtable (Project Delivery) and the People Ops API." },
  { title: "Filter", text: "Keep valid records whose dates fall inside the period you pick. Rows with bad data are skipped and flagged." },
  { title: "Calculate", text: "Apply the formulas below. A result shows n/a when its formula would divide by zero." },
];

function Header() {
  return (
    <div className="grid gap-5">
      <div>
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Reference</p>
        <h1 className="text-2xl font-semibold tracking-tight">How each metric is calculated</h1>
        <p className="mt-1 text-base text-muted-foreground">Every figure on the department pages goes through these three steps, then one of the formulas below.</p>
      </div>
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-3 rounded-sm bg-card p-4 ring-1 ring-foreground/10">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
            <div>
              <p className="text-base font-semibold">{step.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Formulas() {
  return (
    <>
      {FORMULAS.map((dept) => (
        <DeptScope key={dept.title} dept={dept.dept}>
        <Section title={dept.title}>
          <div className="divide-y">
            {dept.items.map((f) => (
              <div key={f.metric} className="grid gap-1 py-4 first:pt-0 last:pb-0 md:grid-cols-[14rem_1fr] md:gap-6">
                <p className="flex items-center gap-2 text-base font-medium text-muted-foreground">
                  <span className={cn("size-2 shrink-0 rounded-full", dept.color)} />
                  {f.metric}
                </p>
                <div>
                  <p className="text-lg leading-snug font-bold">{f.formula}</p>
                  {f.note && <p className="mt-1 text-[15px] text-muted-foreground">{f.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </Section>
        </DeptScope>
      ))}
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/formulas">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="formulas" needsReport={false} header={<Header />}>
        {() => <Formulas />}
      </Shell>
    </Suspense>
  );
}
