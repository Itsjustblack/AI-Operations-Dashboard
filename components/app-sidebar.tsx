import Link from "next/link";
import { AlertTriangle, Briefcase, History, LayoutGrid, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export const NAV = [
  { key: "overview", href: "/", label: "Overview", icon: LayoutGrid },
  { key: "sales", href: "/sales", label: "Sales", icon: TrendingUp },
  { key: "projects", href: "/projects", label: "Project Delivery", icon: Briefcase },
  { key: "people", href: "/people", label: "People Ops", icon: Users },
  { key: "data-quality", href: "/data-quality", label: "Data Quality", icon: AlertTriangle },
  { key: "history", href: "/history", label: "History", icon: History },
] as const;

export type PageKey = (typeof NAV)[number]["key"];

// Left nav; every link keeps the selected period in its query string.
export function AppSidebar({ active, query, badges }: { active: PageKey; query: string; badges: Partial<Record<PageKey, number>> }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-sidebar px-3 py-4 md:flex print:hidden">
      <div className="mb-6 flex items-center gap-2.5 px-2">
        <div className="flex size-8 items-center justify-center rounded-lg bg-sales text-sm font-semibold text-white">K</div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Koya Talent</p>
          <p className="text-xs text-muted-foreground">AI Ops Reporting</p>
        </div>
      </div>
      <nav className="grid gap-0.5">
        {NAV.map(({ key, href, label, icon: Icon }) => (
          <Link
            key={key}
            href={`${href}${query}`}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
              active === key && "bg-sidebar-accent font-medium text-foreground",
            )}
          >
            <Icon className="size-4" />
            <span className="flex-1">{label}</span>
            {!!badges[key] && <span className="rounded-full bg-projects px-1.5 text-xs font-medium text-white">{badges[key]}</span>}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

// Same links as a scrolling row for small screens.
export function MobileNav({ active, query }: { active: PageKey; query: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b px-4 py-2 md:hidden print:hidden">
      {NAV.map(({ key, href, label }) => (
        <Link key={key} href={`${href}${query}`} className={cn("rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap text-muted-foreground", active === key && "bg-muted font-medium text-foreground")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
