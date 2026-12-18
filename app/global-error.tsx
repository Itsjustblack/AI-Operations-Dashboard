"use client";

import "./globals.css";
import { ErrorScreen } from "@/components/error-screen";

// Catches crashes in the root layout itself, so it brings its own html and body.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <ErrorScreen error={error} retry={retry} />
      </body>
    </html>
  );
}
