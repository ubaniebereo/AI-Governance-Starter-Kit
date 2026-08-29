import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { StoreProvider } from "@/lib/store";
import { ToastProvider } from "@/components/shared/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "AI Governance Starter Kit",
  description:
    "A practical AI governance and risk documentation workspace for small and midsize businesses, structured around the NIST AI RMF functions: Govern, Map, Measure and Manage.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <StoreProvider>
          <ToastProvider>
            <TooltipProvider delayDuration={200}>
              <AppShell>{children}</AppShell>
            </TooltipProvider>
          </ToastProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
