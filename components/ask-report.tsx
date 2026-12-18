"use client";

import { useActionState, useState } from "react";
import { MessageCircleQuestion, Send } from "lucide-react";
import { askReport, type AskState } from "@/app/actions";
import { AnswerMarkdown } from "@/components/answer-markdown";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const SUGGESTIONS = ["Which lead source brought in the most revenue?", "Which team has the most active projects?", "Are exits concentrated in one department?"];

// Question box: Claude answers from this run's stored metrics and insights only.
export function AskReport({ runId }: { runId: string }) {
  const [state, action, pending] = useActionState<AskState, FormData>(askReport, null);
  const [question, setQuestion] = useState("");

  return (
    <Card className="text-sm [--card-spacing:--spacing(5)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageCircleQuestion className="size-4" /> Ask about this report
        </CardTitle>
        <CardDescription className="text-sm">Claude answers from this period&apos;s metrics and insights only, not the raw rows.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        <form action={action} className="flex gap-2">
          <input type="hidden" name="run_id" value={runId} />
          <Input name="question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} placeholder="e.g. Why is the on-time rate low?" aria-label="Question about this report" className="h-9 text-sm md:text-sm" />
          <Button type="submit" disabled={pending || !question.trim()} className="h-9">
            <Send data-icon="inline-start" /> {pending ? "Asking..." : "Ask"}
          </Button>
        </form>

        {!state && !pending && (
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <Button key={s} type="button" size="sm" variant="outline" onClick={() => setQuestion(s)}>
                {s}
              </Button>
            ))}
          </div>
        )}

        <div aria-live="polite">
          {pending && <p className="text-muted-foreground">Claude is reading the report...</p>}
          {!pending && state && (
            <div className="grid gap-1.5 rounded-sm border bg-muted/40 p-4">
              <p className="text-xs font-medium text-muted-foreground">{state.question}</p>
              {state.ok ? (
                <>
                  <AnswerMarkdown text={state.answer ?? ""} />
                  {state.truncated && <p className="text-xs text-muted-foreground">The answer was cut off. Try a narrower question.</p>}
                </>
              ) : (
                <p className="text-destructive">{state.message}</p>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
