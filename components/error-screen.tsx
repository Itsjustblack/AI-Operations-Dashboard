"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

const REDIRECT_SECONDS = 5;

// Shown on any page crash; sends the user back to "/" after a short countdown.
export function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  // Redirecting "/" to itself would loop, so on "/" we only offer a retry.
  const onHome = pathname === "/";
  const [seconds, setSeconds] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (onHome) return;
    if (seconds <= 0) {
      window.location.replace("/");
      return;
    }
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds, onHome]);

  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6">
      <div className="grid max-w-md gap-4 rounded-sm bg-card p-6 ring-1 ring-foreground/10">
        <p className="text-xs font-medium tracking-wide text-destructive uppercase">Error</p>
        <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-base text-muted-foreground">
          {onHome ? "The dashboard could not load. Try again in a moment." : `Taking you back to the dashboard in ${Math.max(seconds, 0)}s.`}
        </p>
        {digest && <p className="font-mono text-xs text-muted-foreground">Ref: {digest}</p>}
        <div className="flex gap-2">
          {onHome ? (
            <Button onClick={() => retry()}>Try again</Button>
          ) : (
            <Button onClick={() => window.location.replace("/")}>Go to dashboard now</Button>
          )}
        </div>
      </div>
    </main>
  );
}
