import { Co2Backdrop } from "@/components/Co2Backdrop";
import { LogoMark } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  BarChart3,
  CalendarClock,
  ChevronDown,
  FileUp,
  LayoutGrid,
  LineChart,
  LogOut,
  NotebookText,
  Radar,
  ShieldCheck,
  SquareTerminal,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";

export function Wordmark() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="CarbonQi home">
      <LogoMark className="size-8 transition-transform group-hover:scale-105" />
      <span className="text-lg font-bold tracking-tight">
        Carbon<span className="text-[var(--block-lime)]">Qi</span>
      </span>
    </Link>
  );
}

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { to: "/catalog", label: "Markets", icon: LineChart },
  { to: "/ledgers", label: "Ledgers", icon: NotebookText },
  { to: "/terminal", label: "Terminal", icon: SquareTerminal },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/scan", label: "Scan", icon: Radar },
  { to: "/submit", label: "Post content", icon: FileUp },
  { to: "/book", label: "Book a call", icon: CalendarClock },
];

function AccountMenu() {
  const { isAuthenticated, isLoading, user, signOut } = useAuth();
  const navigate = useNavigate();

  if (isLoading) {
    return <span className="mono-label text-muted-foreground">…</span>;
  }

  if (!isAuthenticated) {
    return (
      <Button asChild size="sm" className="px-5 font-semibold">
        <Link to="/auth">Sign in</Link>
      </Button>
    );
  }

  const isAdmin = user?.role === "admin";
  const displayName = user?.name ?? user?.email ?? "Account";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className="gap-2 border border-border pl-1.5 pr-3"
        >
          <span className="grid size-6 place-items-center rounded-full bg-[var(--block-lime)] text-[11px] font-bold text-black">
            {initial}
          </span>
          <span className="max-w-28 truncate">{displayName}</span>
          <ChevronDown className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-2xl border-border">
        <DropdownMenuLabel className="mono-label text-muted-foreground">
          Signed in
        </DropdownMenuLabel>
        <p className="truncate px-2 pb-2 font-mono text-xs">
          {user?.email ?? "guest session"}
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/dashboard")}>
          My dashboard
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/catalog")}>
          Browse markets
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/submit")}>
          Post content
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/admin")}>
            <ShieldCheck className="size-4" />
            Admin area
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer text-destructive focus:text-destructive"
          onClick={async () => {
            await signOut();
            navigate("/");
          }}
        >
          <LogOut className="size-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const items = isAdmin
    ? [...NAV_ITEMS, { to: "/admin", label: "Admin", icon: ShieldCheck }]
    : NAV_ITEMS;
  return (
    <>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              isActive &&
                "bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]",
            )
          }
        >
          <item.icon className="size-4 shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </>
  );
}

/** Marketing header — pill nav, used on the landing page. */
export function AppNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <Wordmark />
        <nav className="order-3 flex w-full flex-wrap items-center gap-1 md:order-2 md:w-auto">
          {NAV_ITEMS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  isActive &&
                    "bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]",
                )
              }
            >
              {l.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                cn(
                  "rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  isActive &&
                    "bg-[var(--block-lime)] font-semibold text-black hover:bg-[var(--block-lime)]",
                )
              }
            >
              Admin
            </NavLink>
          )}
        </nav>
        <div className="order-2 md:order-3">
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

export function AppFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Wordmark />
          <p className="text-sm text-muted-foreground">
            AI-powered carbon credit financial intelligence: risk scores,
            risk-adjusted fair value, and evidence-linked decisions.
          </p>
        </div>
        <div>
          <p className="mono-label mb-3 text-muted-foreground">Product</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/catalog" className="hover:text-[var(--block-lime)]">Browse the catalog</Link></li>
            <li><Link to="/ledgers" className="hover:text-[var(--block-lime)]">Ledgers &amp; holdings</Link></li>
            <li><Link to="/terminal" className="hover:text-[var(--block-lime)]">Analyst terminal</Link></li>
            <li><Link to="/analytics" className="hover:text-[var(--block-lime)]">Market analytics</Link></li>
            <li><Link to="/scan" className="hover:text-[var(--block-lime)]">Scan a credit</Link></li>
          </ul>
        </div>
        <div>
          <p className="mono-label mb-3 text-muted-foreground">Scope</p>
          <p className="text-sm leading-6 text-muted-foreground">
            CarbonQi is decision support. It does not replace accredited carbon
            verification, certify environmental claims, provide legal or
            regulatory advice, or guarantee investment returns. Every BUY / HOLD /
            AVOID / NEGOTIATE output is conditional on evidence, assumptions and
            the analysis timestamp.
          </p>
        </div>
        <div>
          <p className="mono-label mb-3 text-muted-foreground">Data &amp; payments</p>
          <p className="text-sm leading-6 text-muted-foreground">
            Registry, market and policy figures are curated by CarbonQi — no
            live feed is connected. Payments are processed securely by Stripe,
            and comments, posts, bookings and orders are stored in your Convex
            project database.
          </p>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] tracking-wider text-muted-foreground">
          <span>© 2026 CARBONQI · DECISION SUPPORT — NOT ACCREDITED VERIFICATION</span>
          <span>METHOD carbonqi-risk-v1.0.0 · DEMO BUILD</span>
        </div>
      </div>
    </footer>
  );
}

/**
 * App shell.
 *
 * - `variant="app"` (default): dashboard-style layout — fixed left sidebar,
 *   slim topbar with account, mobile pill nav, disclaimer bar.
 * - `variant="marketing"`: top navigation + footer (landing page).
 */
export function AppShell({
  children,
  variant = "app",
}: {
  children: ReactNode;
  variant?: "app" | "marketing";
}) {
  if (variant === "marketing") {
    return (
      <div className="relative flex min-h-screen flex-col">
        <Co2Backdrop />
        <AppNav />
        <main className="flex-1">{children}</main>
        <AppFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Co2Backdrop />
      {/* sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-[var(--sidebar)] lg:flex">
        <div className="px-5 py-5">
          <Wordmark />
        </div>
        <nav className="flex flex-1 flex-col gap-1.5 px-3">
          <SidebarNav />
        </nav>

        {/* promo card */}
        <div className="mx-3 mb-4 rounded-2xl border border-[var(--block-lime)]/30 bg-gradient-to-b from-[var(--block-lime)]/20 to-transparent p-4">
          <p className="text-sm font-bold leading-snug">
            Score smarter with CarbonQi
          </p>
          <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
            Risk scores, fair value and stress tests on every credit in the
            catalog.
          </p>
          <Link
            to="/book"
            className="mt-3 block rounded-full bg-white px-4 py-2 text-center text-sm font-semibold text-black transition-transform hover:-translate-y-0.5"
          >
            Book an analyst
          </Link>
        </div>

        <p className="mono-label px-4 pb-4 text-[9px] leading-4 text-muted-foreground">
          DECISION SUPPORT · NOT ACCREDITED VERIFICATION
        </p>
      </aside>

      {/* content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-8">
            <div className="lg:hidden">
              <Wordmark />
            </div>
            <div className="hidden lg:block">
              <span className="mono-label text-muted-foreground">
                CARBONQI TERMINAL
              </span>
            </div>
            <AccountMenu />
          </div>
          {/* mobile nav */}
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
            <SidebarNav />
          </nav>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>

        <div className="border-t border-border px-4 py-3 lg:px-8">
          <p className="mono-label text-muted-foreground">
            © 2026 CARBONQI · DECISION SUPPORT — NOT ACCREDITED VERIFICATION
          </p>
        </div>
      </div>
    </div>
  );
}
