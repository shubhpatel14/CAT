"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarRange,
  Check,
  Clock,
  Compass,
  FileText,
  GripVertical,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Target,
  Undo2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCommandCenter } from "@/components/providers/command-center-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GlobalSearchDialog } from "@/components/layout/global-search-dialog";
import { QuickAddDialog } from "@/components/layout/quick-add-dialog";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/weekly-planner", label: "Weekly Planner", icon: CalendarRange },
  { href: "/topics", label: "Topic Tracker", icon: BookOpen },
  { href: "/mocks", label: "Mock Tests", icon: Target },
  { href: "/mistakes", label: "Mistake Log", icon: AlertCircle },
  { href: "/revision", label: "Revision Center", icon: RotateCcw },
  { href: "/daily-log", label: "Daily Study Log", icon: Clock },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/resources", label: "Free Resources", icon: Library },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const NAV_STORAGE_KEY = "cat2027_nav_order";
const NAV_CHANGE_EVENT = "cat2027-nav-order-change";
const SIDEBAR_STORAGE_KEY = "cat2027_sidebar_collapsed";
const SIDEBAR_CHANGE_EVENT = "cat2027-sidebar-collapsed-change";
const DEFAULT_ORDER_JSON = JSON.stringify(NAV_ITEMS.map((i) => i.href));

function subscribeSidebarCollapsed(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIDEBAR_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function setSidebarCollapsedStorage(collapsed: boolean) {
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
  } catch {
    // ignore storage errors
  }
}

function subscribeNavOrder(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === NAV_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(NAV_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(NAV_CHANGE_EVENT, callback);
  };
}

function getNavOrderSnapshot(): string {
  try {
    return localStorage.getItem(NAV_STORAGE_KEY) || DEFAULT_ORDER_JSON;
  } catch {
    return DEFAULT_ORDER_JSON;
  }
}

function getNavOrderServerSnapshot(): string {
  return DEFAULT_ORDER_JSON;
}

function saveNavOrder(hrefs: string[]) {
  try {
    localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(hrefs));
    window.dispatchEvent(new Event(NAV_CHANGE_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { dataset, loading, error, mode, userEmail, refresh } =
    useCommandCenter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draggedHref, setDraggedHref] = useState<string | null>(null);
  const [dragOverHref, setDragOverHref] = useState<string | null>(null);

  const navOrderJson = useSyncExternalStore(
    subscribeNavOrder,
    getNavOrderSnapshot,
    getNavOrderServerSnapshot
  );

  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot
  );

  function toggleDesktopSidebar() {
    setSidebarCollapsedStorage(!sidebarCollapsed);
  }

  const orderedNavItems = useMemo(() => {
    let parsed: string[] = [];
    try {
      const raw = JSON.parse(navOrderJson);
      if (Array.isArray(raw)) {
        parsed = raw.filter((v): v is string => typeof v === "string");
      }
    } catch {
      parsed = [];
    }
    const byHref = new Map<string, (typeof NAV_ITEMS)[number]>(
      NAV_ITEMS.map((item) => [item.href, item])
    );
    const result: Array<(typeof NAV_ITEMS)[number]> = [];
    const seen = new Set<string>();
    for (const href of parsed) {
      const found = byHref.get(href);
      if (found && !seen.has(href)) {
        result.push(found);
        seen.add(href);
      }
    }
    for (const item of NAV_ITEMS) {
      if (!seen.has(item.href)) {
        result.push(item);
      }
    }
    return result;
  }, [navOrderJson]);

  const isCustomOrder =
    JSON.stringify(orderedNavItems.map((i) => i.href)) !== DEFAULT_ORDER_JSON;

  function moveNavItem(fromHref: string, toHref: string) {
    if (fromHref === toHref) return;
    const list: string[] = orderedNavItems.map((i) => i.href);
    const fromIdx = list.indexOf(fromHref);
    const toIdx = list.indexOf(toHref);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    saveNavOrder(list);
  }

  function stepNavItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= orderedNavItems.length) return;
    const list: string[] = orderedNavItems.map((i) => i.href);
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    saveNavOrder(list);
  }

  function resetNavOrder() {
    saveNavOrder(NAV_ITEMS.map((i) => i.href));
    toast.success("Sidebar menu order reset to default");
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setSidebarCollapsedStorage(!getSidebarCollapsedSnapshot());
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  async function handleSignOut() {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between gap-2 border-b border-border px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Compass className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-wider">
              CAT 2027
            </p>
            <p className="truncate text-[10px] text-muted-foreground">
              COMMAND CENTER
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {reordering && isCustomOrder && (
            <button
              type="button"
              onClick={resetNavOrder}
              title="Reset menu order"
              aria-label="Reset menu order"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setReordering((v) => !v)}
            title={reordering ? "Finish shuffling menu" : "Shuffle / reorder menu"}
            aria-label={reordering ? "Finish shuffling menu" : "Shuffle / reorder menu"}
            className={cn(
              "rounded-md p-1.5 transition-colors cursor-pointer",
              reordering
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {reordering ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {reordering && (
        <div className="flex items-center justify-between border-b border-border bg-primary/5 px-3 py-1.5 text-[11px] text-primary">
          <span>Drag items or use arrows</span>
          {isCustomOrder && (
            <button
              type="button"
              onClick={resetNavOrder}
              className="font-medium underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      )}

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
        {orderedNavItems.map((item, idx) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const isDragOver = dragOverHref === item.href && draggedHref !== item.href;

          return (
            <div
              key={item.href}
              draggable
              onDragStart={(e) => {
                setDraggedHref(item.href);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", item.href);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (dragOverHref !== item.href) setDragOverHref(item.href);
              }}
              onDragLeave={() => {
                if (dragOverHref === item.href) setDragOverHref(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const sourceHref =
                  draggedHref || e.dataTransfer.getData("text/plain");
                if (sourceHref) moveNavItem(sourceHref, item.href);
                setDraggedHref(null);
                setDragOverHref(null);
              }}
              onDragEnd={() => {
                setDraggedHref(null);
                setDragOverHref(null);
              }}
              className={cn(
                "group flex items-center gap-1 rounded-lg transition-all",
                isDragOver && "border-t-2 border-primary pt-0.5",
                draggedHref === item.href && "opacity-45"
              )}
            >
              <Link
                href={item.href}
                onClick={(e) => {
                  if (reordering) {
                    e.preventDefault();
                    return;
                  }
                  setMobileOpen(false);
                }}
                className={cn(
                  "flex flex-1 min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  reordering && "cursor-grab active:cursor-grabbing"
                )}
              >
                <GripVertical
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-opacity",
                    reordering
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-70"
                  )}
                />
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>

              {reordering && (
                <div className="flex items-center pr-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => stepNavItem(idx, -1)}
                    aria-label={`Move ${item.label} up`}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedNavItems.length - 1}
                    onClick={() => stepNavItem(idx, 1)}
                    aria-label={`Move ${item.label} down`}
                    className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-3 space-y-2">
        <div className="rounded-lg bg-muted/50 px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium truncate">
              {dataset?.settings.display_name || "CAT 2027 Aspirant"}
            </span>
            <Badge
              variant={mode === "supabase" ? "success" : "secondary"}
              className="text-[10px]"
            >
              {mode === "supabase" ? "Cloud DB" : "Local DB"}
            </Badge>
          </div>
          {userEmail && (
            <p className="truncate text-[10px] text-muted-foreground mt-0.5">
              {userEmail}
            </p>
          )}
        </div>
        {mode === "supabase" && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-xs text-muted-foreground"
            onClick={handleSignOut}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex lg:shrink-0 lg:flex-col bg-card sticky top-0 h-screen transition-all duration-200 ease-in-out overflow-hidden",
          sidebarCollapsed
            ? "lg:w-0 border-r-0"
            : "lg:w-60 border-r border-border"
        )}
      >
        <div className="w-60 h-full flex flex-col">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-card border-r border-border h-full">
            <button
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3.5 rounded-md p-1 text-muted-foreground hover:bg-accent"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/85 backdrop-blur-md px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden lg:inline-flex h-8 w-8"
              onClick={toggleDesktopSidebar}
              title={
                sidebarCollapsed
                  ? "Open sidebar (Ctrl+B)"
                  : "Close sidebar for more space (Ctrl+B)"
              }
              aria-label={
                sidebarCollapsed ? "Open sidebar" : "Close sidebar"
              }
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </Button>
            {sidebarCollapsed && (
              <Link
                href="/"
                className="hidden lg:flex items-center gap-2 pr-2 border-r border-border"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Compass className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs font-bold tracking-wider">
                  CAT 2027
                </span>
              </Link>
            )}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-colors w-48 sm:w-72 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">
                Search topics, weeks, mistakes...
              </span>
              <kbd className="hidden sm:inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setQuickAddOpen(true)}
              className="h-8 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick Add</span>
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              aria-label="Toggle theme"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-24 rounded-xl bg-muted/60" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-28 rounded-xl bg-muted/60" />
                ))}
              </div>
              <div className="h-72 rounded-xl bg-muted/60" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 text-center space-y-3 max-w-2xl mx-auto">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Could not load Command Center data: {error}
              </p>
              {(error.includes("42501") ||
                error.toLowerCase().includes("permission denied") ||
                error.includes("PGRST205")) && (
                <div className="text-left rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground space-y-1.5">
                  <p className="font-medium text-foreground">
                    Database setup action required in Supabase SQL Editor:
                  </p>
                  <p>
                    Run <code>supabase/migrations/001_initial_schema.sql</code>{" "}
                    (and <code>supabase/migrations/002_grants.sql</code> if you
                    already created the tables earlier) in your Supabase SQL
                    Editor, then click Retry.
                  </p>
                </div>
              )}
              <Button variant="outline" size="sm" onClick={() => void refresh()}>
                Retry
              </Button>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <QuickAddDialog open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </div>
  );
}
