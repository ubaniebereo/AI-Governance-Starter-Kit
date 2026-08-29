"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck, X } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { DisclaimerFooter } from "./disclaimer";
import { LoadingShell } from "./loading-shell";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function SidebarContent({ onNavigate, navLabel = "Primary" }: { onNavigate?: () => void; navLabel?: string }) {
  const pathname = usePathname();
  const { data } = useStore();

  return (
    <div className="flex h-full flex-col bg-navy-950 text-slate-200">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <span className="rounded-md bg-blue-600/90 p-2 text-white" aria-hidden="true">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">AI Governance</p>
          <p className="truncate text-xs text-slate-400">Starter Kit</p>
        </div>
      </div>

      <nav aria-label={navLabel} className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-start gap-3 rounded-md px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400",
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block font-medium">{item.label}</span>
                    <span
                      className={cn(
                        "block text-xs leading-snug",
                        active ? "text-blue-100" : "text-slate-500 group-hover:text-slate-400",
                      )}
                    >
                      {item.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Organization</p>
        <p className="mt-1 text-sm text-slate-200">{data.settings.organizationName}</p>
        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          Data is stored in this browser only. No account or server is used.
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { hydrated } = useStore();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[110] focus:rounded-md focus:bg-navy-950 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block print:hidden">
        <SidebarContent />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden">
          <div
            className="absolute inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative h-full w-72 max-w-[85vw] shadow-xl">
            <SidebarContent onNavigate={() => setMobileOpen(false)} navLabel="Primary (mobile)" />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden print:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            AI Governance Starter Kit
          </span>
        </header>

        <main id="main-content" className="print-container mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* All records live in localStorage, so page content renders only after hydration. */}
          {hydrated ? children : <LoadingShell />}
          {!hydrated ? (
            <p className="sr-only" role="status">
              Loading governance data from this browser.
            </p>
          ) : null}
        </main>

        <DisclaimerFooter />
      </div>
    </div>
  );
}
