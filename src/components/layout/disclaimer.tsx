import { Info } from "lucide-react";

export const DISCLAIMER_TEXT =
  "This tool supports operational AI governance and risk documentation. It does not provide legal advice, certify compliance, or guarantee compliance with any law, regulation, standard, or contractual obligation.";

export function DisclaimerFooter() {
  return (
    <footer className="mt-8 border-t border-slate-200 bg-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-3 text-xs text-slate-600 md:flex-row md:items-start md:justify-between">
        <p className="max-w-3xl leading-relaxed">
          <strong className="font-semibold text-slate-800">Disclaimer.</strong> {DISCLAIMER_TEXT}
        </p>
        <p className="shrink-0 text-slate-400">
          AI Governance Starter Kit · v1 · NIST AI RMF-inspired · Browser-local data
        </p>
      </div>
    </footer>
  );
}

/** Inline callout used on report and policy pages. */
export function DisclaimerBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 ${className}`}
      role="note"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed">{DISCLAIMER_TEXT}</p>
    </div>
  );
}
