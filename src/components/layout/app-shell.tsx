"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Header } from "./header";
import { SidebarNav } from "./app-sidebar";
import { Sheet, SheetContent } from "@/components/ui/sheet";

/**
 * App shell for authenticated pages: slim FedEx top bar + a left sidebar nav
 * (static on desktop, off-canvas Sheet on mobile) + a scrollable main area.
 * No marketing footer. `headerActions` is forwarded into the header's toggle
 * slot (e.g. the estimator's layout switcher).
 */
export function AppShell({
  children,
  headerActions,
}: {
  children: ReactNode;
  headerActions?: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen flex-col">
      <div className="shrink-0">
        <Header hideNav tweaksToggle={headerActions} />
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Static sidebar (desktop) */}
        <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-surface-border bg-white lg:block">
          <SidebarNav />
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          {/* Mobile menu bar */}
          <div className="flex items-center gap-2 border-b border-surface-border bg-white px-4 py-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-gray-1 hover:text-text-primary"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-text-secondary">Menu</span>
          </div>

          <main className="flex-1">{children}</main>
        </div>
      </div>

      {/* Off-canvas sidebar (mobile) */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  );
}
