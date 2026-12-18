import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PRESETS, REFERENCE_DATE } from "@/lib/period";
import { cn } from "@/lib/utils";

// Preset links plus a plain GET form for a custom range; the URL holds the selected period.
export function PeriodPicker({ active, start, end }: { active: string; start?: string; end?: string }) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(PRESETS).map(([key, p]) => (
          <Link key={key} href={`/?period=${key}`} className={cn(buttonVariants({ variant: active === key ? "default" : "outline" }))}>
            {p.label}
          </Link>
        ))}
      </div>
      <form action="/" className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="period" value="custom" />
        <div className="grid gap-1">
          <Label htmlFor="start">From</Label>
          <Input id="start" name="start" type="date" required min="2025-01-01" max={REFERENCE_DATE} defaultValue={start} className="w-40" />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="end">To</Label>
          <Input id="end" name="end" type="date" required min="2025-01-01" max={REFERENCE_DATE} defaultValue={end} className="w-40" />
        </div>
        <button type="submit" className={cn(buttonVariants({ variant: active === "custom" ? "default" : "outline" }))}>
          Custom range
        </button>
      </form>
    </div>
  );
}
