"use client";

import { use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  FileText,
  Pencil,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { RiskBadge, StatusBadge } from "@/components/shared/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { InfoTip } from "@/components/shared/info-tip";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { calculateInherentRisk, buildAssessmentSummary } from "@/lib/scoring";
import { controlsForSystem, risksForSystem } from "@/lib/analytics";
import { cn, formatDate, isOverdue } from "@/lib/utils";

function Field({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-800">{value || <span className="text-slate-400">Not recorded</span>}</dd>
      {hint ? <p className="mt-0.5 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

function YesNo({ value }: { value: boolean }) {
  return (
    <Badge className={value ? "border-blue-300 bg-blue-50 text-blue-800" : "border-slate-300 bg-slate-100 text-slate-600"}>
      {value ? "Yes" : "No"}
    </Badge>
  );
}

export default function SystemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data } = useStore();
  const system = data.systems.find((s) => s.id === id);

  if (!system) {
    return (
      <>
        <PageHeader title="System not found" description="This record is not in the inventory stored in this browser." />
        <EmptyState
          title="Record unavailable"
          description="The system may have been deleted, or this link was created in a different browser. Browser-local data does not follow you between devices."
          action={
            <Button asChild size="sm" variant="outline">
              <Link href="/inventory">Back to inventory</Link>
            </Button>
          }
        />
      </>
    );
  }

  const result = calculateInherentRisk({
    dataSensitivity: system.dataSensitivity,
    deploymentType: system.deploymentType,
    dataProfile: system.dataProfile,
    impactProfile: system.impactProfile,
    categories: system.categories,
    thresholds: data.settings.thresholds,
  });
  const linkedControls = controlsForSystem(data.controls, system);
  const linkedRisks = risksForSystem(data.risks, system.id);
  const summary = buildAssessmentSummary(system, result);

  return (
    <>
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/inventory">
            <ArrowLeft aria-hidden="true" />
            Back to inventory
          </Link>
        </Button>
      </div>

      <PageHeader
        title={system.name}
        description={system.purpose}
        actions={
          <Button asChild>
            <Link href={`/assessment?id=${system.id}`}>
              <Pencil aria-hidden="true" />
              Edit assessment
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <StatusBadge status={system.approvalStatus} />
        <RiskBadge level={system.residualLevel} score={system.residualScore} />
        <Badge variant="outline">{system.deploymentType}</Badge>
        <Badge variant="outline">{system.dataSensitivity} data</Badge>
        <Badge variant="outline">{system.treatment}</Badge>
        <Badge variant="outline">{system.reviewInterval} review</Badge>
        {isOverdue(system.nextReviewDate) && system.approvalStatus !== "Retired" ? (
          <Badge className="border-red-300 bg-red-50 text-red-800">Review overdue</Badge>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Assessment summary</CardTitle>
              </div>
              <CardDescription>Generated from the recorded assessment answers.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                {summary.split("\n\n").map((para, i) => (
                  <p key={i} className="text-sm leading-relaxed text-slate-700">
                    {para}
                  </p>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Risk category ratings</CardTitle>
              <CardDescription>
                Each category is rated 1 (negligible) to 5 (severe), with the controls and evidence recorded
                during the Measure step.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {system.categories.map((cat) => (
                <div key={cat.category} className="rounded-md border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{cat.category}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">Rating</span>
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 items-center justify-center rounded text-xs font-semibold text-white",
                          cat.score >= 5
                            ? "bg-red-700"
                            : cat.score === 4
                              ? "bg-orange-600"
                              : cat.score === 3
                                ? "bg-amber-500"
                                : "bg-emerald-600",
                        )}
                      >
                        {cat.score}
                      </span>
                    </div>
                  </div>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field label="Risk description" value={cat.riskDescription} />
                    <Field label="Existing controls" value={cat.existingControls} />
                    <Field label="Proposed controls" value={cat.proposedControls} />
                    <Field label="Evidence notes" value={cat.evidenceNotes} />
                    <Field label="Owner" value={cat.owner} />
                    <Field
                      label="Target date"
                      value={
                        cat.targetDate ? (
                          <span className={cn(isOverdue(cat.targetDate) && "font-semibold text-red-700")}>
                            {formatDate(cat.targetDate)}
                            {isOverdue(cat.targetDate) ? " (overdue)" : ""}
                          </span>
                        ) : (
                          ""
                        )
                      }
                    />
                  </dl>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Linked risk register entries</CardTitle>
              <CardDescription>Risks recorded against this system.</CardDescription>
            </CardHeader>
            <CardContent>
              {linkedRisks.length === 0 ? (
                <EmptyState
                  title="No linked risks"
                  description="Add an entry from the risk register to track remediation for this system."
                  action={
                    <Button asChild size="sm" variant="outline">
                      <Link href="/risks">Open risk register</Link>
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {linkedRisks.map((risk) => (
                    <li key={risk.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-800">
                          <span className="font-mono text-xs text-slate-500">{risk.riskId}</span>{" "}
                          {risk.category}
                        </p>
                        <StatusBadge status={risk.status} />
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{risk.description}</p>
                      <p className={cn("mt-1 text-xs", isOverdue(risk.dueDate) && risk.status !== "Closed" ? "font-medium text-red-700" : "text-slate-500")}>
                        {risk.owner || "Unassigned"} · due {formatDate(risk.dueDate)} · {risk.treatment}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Risk scoring</CardTitle>
                <InfoTip term="Inherent risk" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-slate-200 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Inherent</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {system.inherentScore}
                  </p>
                  <RiskBadge level={system.inherentLevel} className="mt-1.5" />
                </div>
                <div className="rounded-md border border-slate-200 p-3">
                  <p className="text-xs uppercase tracking-wide text-slate-500">Residual</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {system.residualScore}
                  </p>
                  <RiskBadge level={system.residualLevel} className="mt-1.5" />
                </div>
              </div>

              {system.residualOverridden ? (
                <div className="rounded-md border border-blue-200 bg-blue-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                    Residual override justification
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-blue-900">
                    {system.residualJustification}
                  </p>
                </div>
              ) : null}

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Main risk drivers
                </p>
                <ul className="space-y-2">
                  {result.topDrivers.map((driver) => (
                    <li key={driver.label} className="rounded-md bg-slate-50 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800">{driver.label}</span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">
                          {driver.points}/{driver.maxPoints}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{driver.explanation}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Ownership & context</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <Field label="Vendor / provider" value={system.vendor} />
                <Field label="Business owner" value={system.owner} />
                <Field label="Department" value={system.department} />
                <Field label="Intended users" value={system.intendedUsers} />
                <Field label="People affected" value={system.peopleAffected} />
                <Field label="Notes" value={system.notes} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data & integrations</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <Field
                  label="Data categories"
                  value={
                    system.dataProfile.dataCategories.length ? (
                      <span className="flex flex-wrap gap-1.5">
                        {system.dataProfile.dataCategories.map((c) => (
                          <Badge key={c} variant="outline">
                            {c}
                          </Badge>
                        ))}
                      </span>
                    ) : (
                      ""
                    )
                  }
                />
                <Field label="Information leaves the organization" value={<YesNo value={system.dataProfile.leavesOrganization} />} />
                <Field label="Vendor retains data" value={<YesNo value={system.dataProfile.vendorRetainsData} />} />
                <Field label="Data may train vendor model" value={<YesNo value={system.dataProfile.vendorMayTrainOnData} />} />
                <Field label="Connects to internal systems" value={<YesNo value={system.dataProfile.connectsToInternalSystems} />} />
                <Field label="Enterprise/privacy setting enabled" value={<YesNo value={system.dataProfile.enterprisePrivacySettingEnabled} />} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Impact & oversight</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <Field label="Influences decisions about people" value={<YesNo value={system.impactProfile.influencesDecisionsAboutPeople} />} />
                <Field label="Affects consequential domains" value={<YesNo value={system.impactProfile.affectsProtectedDomains} />} />
                <Field label="Customer-facing" value={<YesNo value={system.impactProfile.customerFacing} />} />
                <Field label="Can act autonomously" value={<YesNo value={system.impactProfile.canTakeAutonomousAction} />} />
                <Field label="Human reviewer before decisions" value={<YesNo value={system.impactProfile.humanReviewerBeforeDecisions} />} />
                <Field label="Human can override or stop" value={<YesNo value={system.impactProfile.humanCanOverride} />} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Decision & review</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                <Field label="Approval status" value={<StatusBadge status={system.approvalStatus} />} />
                <Field label="Approver" value={system.approver} />
                <Field label="Decision date" value={formatDate(system.decisionDate)} />
                <Field label="Conditions" value={system.conditions} />
                <Field label="Review interval" value={system.reviewInterval} />
                <Field label="Last review" value={formatDate(system.lastReviewDate)} />
                <Field
                  label="Next review"
                  value={
                    <span className={cn(isOverdue(system.nextReviewDate) && system.approvalStatus !== "Retired" && "font-semibold text-red-700")}>
                      {formatDate(system.nextReviewDate)}
                    </span>
                  }
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Linked controls</CardTitle>
              </div>
              <CardDescription>{linkedControls.length} control(s) assigned.</CardDescription>
            </CardHeader>
            <CardContent>
              {linkedControls.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No controls linked yet. Assign controls from the assessment wizard.
                </p>
              ) : (
                <ul className="space-y-2">
                  {linkedControls.map((control) => (
                    <li key={control.id} className="rounded-md border border-slate-200 p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-slate-800">
                          <span className="font-mono text-slate-500">{control.id}</span> {control.name}
                        </p>
                        <StatusBadge status={control.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
