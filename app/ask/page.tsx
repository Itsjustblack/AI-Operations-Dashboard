import { Suspense } from "react";
import { AskTester } from "@/components/ask-tester";
import { Shell, ShellFallback } from "@/components/shell";
import { fmtTime } from "@/lib/format";

export default function Page({ searchParams }: PageProps<"/ask">) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <Shell searchParams={searchParams} active="ask">
        {({ report, period }) =>
          report.run && <AskTester key={report.run.run_id} runId={report.run.run_id} periodLabel={period.label} generatedAt={fmtTime(report.run.finished_at ?? report.run.started_at)} />
        }
      </Shell>
    </Suspense>
  );
}
