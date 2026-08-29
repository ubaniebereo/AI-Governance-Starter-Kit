"use client";

import { Suspense } from "react";
import { AssessmentWizard } from "./wizard";

export default function AssessmentPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading assessment…</p>}>
      <AssessmentWizard />
    </Suspense>
  );
}
