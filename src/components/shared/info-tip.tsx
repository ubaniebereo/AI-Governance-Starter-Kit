"use client";

import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { GLOSSARY } from "@/lib/glossary";

/** Small keyboard-focusable help icon that explains a governance term. */
export function InfoTip({ term, text }: { term?: string; text?: string }) {
  const body = text ?? (term ? GLOSSARY[term] : undefined);
  if (!body) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
          aria-label={term ? `What does "${term}" mean?` : "More information"}
        >
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{body}</TooltipContent>
    </Tooltip>
  );
}
