"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardCheck,
  Info,
  Save,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { RiskBadge } from "@/components/shared/badges";
import { InfoTip } from "@/components/shared/info-tip";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import {
  addMonths,
  buildAssessmentSummary,
  calculateInherentRisk,
  intervalToMonths,
  recommendedInterval,
  scoreToLevel,
} from "@/lib/scoring";
import {
  AISystem,
  APPROVAL_STATUSES,
  ApprovalStatus,
  CategoryAssessment,
  DATA_CATEGORIES,
  DATA_SENSITIVITIES,
  DEPLOYMENT_TYPES,
  DataCategory,
  DataSensitivity,
  DeploymentType,
  REVIEW_INTERVALS,
  RISK_CATEGORIES,
  ReviewInterval,
  TREATMENTS,
  Treatment,
} from "@/lib/types";
import { cn, nowISO, todayISO, uid } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Basic details", rmf: "Map", hint: "What the system is and who owns it" },
  { id: 2, title: "Data & integrations", rmf: "Map", hint: "What information it touches" },
  { id: 3, title: "Impact & decisions", rmf: "Map", hint: "Who it affects and how" },
  { id: 4, title: "Risk & controls", rmf: "Measure", hint: "Rate eight risk categories" },
  { id: 5, title: "Decision", rmf: "Manage", hint: "Score, treatment and approval" },
] as const;

function emptyCategories(owner: string): CategoryAssessment[] {
  return RISK_CATEGORIES.map((category) => ({
    category,
    score: 2,
    riskDescription: "",
    existingControls: "",
    proposedControls: "",
    evidenceNotes: "",
    owner,
    targetDate: "",
  }));
}

function blankSystem(): AISystem {
  return {
    id: uid("sys"),
    name: "",
    vendor: "",
    owner: "",
    department: "",
    purpose: "",
    deploymentType: "Internal",
    intendedUsers: "",
    peopleAffected: "",
    dataSensitivity: "Internal",
    dataProfile: {
      dataCategories: [],
      leavesOrganization: true,
      vendorRetainsData: false,
      vendorMayTrainOnData: false,
      connectsToInternalSystems: false,
      enterprisePrivacySettingEnabled: false,
    },
    impactProfile: {
      influencesDecisionsAboutPeople: false,
      affectsProtectedDomains: false,
      customerFacing: false,
      canTakeAutonomousAction: false,
      humanReviewerBeforeDecisions: true,
      humanCanOverride: true,
    },
    categories: emptyCategories(""),
    inherentScore: 0,
    inherentLevel: "Low",
    residualScore: 0,
    residualLevel: "Low",
    residualOverridden: false,
    residualJustification: "",
    treatment: "Mitigate",
    approvalStatus: "Draft",
    approver: "",
    decisionDate: "",
    conditions: "",
    reviewInterval: "Annual",
    lastReviewDate: todayISO(),
    nextReviewDate: "",
    notes: "",
    linkedControlIds: [],
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
}

function YesNoRow({
  id,
  label,
  hint,
  value,
  onChange,
  riskyWhen = true,
}: {
  id: string;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  riskyWhen?: boolean;
}) {
  const risky = value === riskyWhen;
  return (
    <div className="flex items-start justify-between gap-4 rounded-md border border-slate-200 p-3">
      <div className="min-w-0">
        <Label htmlFor={id} className="cursor-pointer text-sm">
          {label}
        </Label>
        {hint ? <p className="mt-1 text-xs leading-relaxed text-slate-500">{hint}</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {risky ? (
          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
            Raises risk
          </span>
        ) : null}
        <Switch id={id} checked={value} onCheckedChange={onChange} aria-label={label} />
        <span className="w-8 text-xs font-medium text-slate-600">{value ? "Yes" : "No"}</span>
      </div>
    </div>
  );
}

export function AssessmentWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const { data, addSystem, updateSystem, hydrated } = useStore();

  const editId = params.get("id");
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<AISystem>(() => blankSystem());
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  // Load an existing record for editing once store data is available.
  useEffect(() => {
    if (!hydrated || !editId || loadedId === editId) return;
    const existing = data.systems.find((s) => s.id === editId);
    if (existing) {
      setForm({ ...existing, categories: existing.categories.map((c) => ({ ...c })) });
      setLoadedId(editId);
    }
  }, [hydrated, editId, data.systems, loadedId]);

  const isEditing = Boolean(editId && loadedId === editId);

  const score = useMemo(
    () =>
      calculateInherentRisk({
        dataSensitivity: form.dataSensitivity,
        deploymentType: form.deploymentType,
        dataProfile: form.dataProfile,
        impactProfile: form.impactProfile,
        categories: form.categories,
        thresholds: data.settings.thresholds,
      }),
    [form, data.settings.thresholds],
  );

  const residualScore = form.residualOverridden ? form.residualScore : score.score;
  const residualLevel = scoreToLevel(residualScore, data.settings.thresholds);
  const suggestedInterval = recommendedInterval(residualLevel, data.settings);

  const set = <K extends keyof AISystem>(key: K, value: AISystem[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const setCategory = (index: number, patch: Partial<CategoryAssessment>) =>
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    }));

  const validateStep = (target: number): boolean => {
    const next: Record<string, string> = {};
    if (target >= 1) {
      if (!form.name.trim()) next.name = "A system or use case name is required.";
      if (!form.owner.trim()) next.owner = "Every AI use case needs a named business owner.";
      if (!form.purpose.trim()) next.purpose = "Describe the business purpose in a sentence or two.";
    }
    if (target >= 2 && form.dataProfile.dataCategories.length === 0) {
      next.dataCategories = "Select at least one data category, even if it is only public information.";
    }
    if (target >= 5) {
      const finalDecision =
        form.approvalStatus === "Approved" ||
        form.approvalStatus === "Approved with Conditions" ||
        form.approvalStatus === "Rejected";
      if (finalDecision && !form.approver.trim())
        next.approver = "An approver name is required for a final decision.";
      if (finalDecision && !form.decisionDate)
        next.decisionDate = "A decision date is required for a final decision.";
      if (form.approvalStatus === "Approved with Conditions" && !form.conditions.trim())
        next.conditions = "Record the conditions that must be met.";
      if (form.residualOverridden && !form.residualJustification.trim())
        next.residualJustification = "A written justification is required when overriding residual risk.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goTo = (target: number) => {
    // Validate everything up to the step being left, so users cannot skip required fields.
    if (target > step && !validateStep(step)) {
      toast.error("Please complete the highlighted fields before continuing.");
      return;
    }
    setStep(target);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSave = () => {
    if (!validateStep(5) || !validateStep(1)) {
      toast.error("Please fix the highlighted fields before saving.");
      return;
    }
    const interval = form.reviewInterval || suggestedInterval;
    const baseDate = form.lastReviewDate || todayISO();
    const record: AISystem = {
      ...form,
      inherentScore: score.score,
      inherentLevel: score.level,
      residualScore,
      residualLevel,
      reviewInterval: interval,
      lastReviewDate: baseDate,
      nextReviewDate: form.nextReviewDate || addMonths(baseDate, intervalToMonths(interval)),
      updatedAt: nowISO(),
    };
    if (isEditing) {
      updateSystem(record);
      toast.success(`Saved changes to "${record.name}".`);
    } else {
      addSystem(record);
      toast.success(`"${record.name}" added to the inventory.`);
    }
    setForm(record);
    setSaved(true);
    router.push(`/inventory/${record.id}`);
  };

  const stepProgress = (step / STEPS.length) * 100;

  return (
    <>
      <PageHeader
        title={isEditing ? `Edit assessment: ${form.name || "Untitled"}` : "New AI use case assessment"}
        description="A five-step assessment following the NIST AI RMF functions. Answers drive a transparent risk score, a treatment decision and a review cadence."
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory">Cancel</Link>
          </Button>
        }
      />

      {/* Progress indicator */}
      <nav aria-label="Assessment steps" className="mb-6">
        <Progress value={stepProgress} className="h-1.5" aria-label={`Step ${step} of ${STEPS.length}`} />
        <ol className="mt-3 grid gap-2 sm:grid-cols-5">
          {STEPS.map((s) => {
            const state = s.id < step ? "done" : s.id === step ? "current" : "todo";
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goTo(s.id)}
                  aria-current={state === "current" ? "step" : undefined}
                  className={cn(
                    "w-full rounded-md border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    state === "current" && "border-blue-600 bg-blue-50",
                    state === "done" && "border-emerald-300 bg-emerald-50/60 hover:bg-emerald-50",
                    state === "todo" && "border-slate-200 bg-white hover:bg-slate-50",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                        state === "current" && "bg-blue-600 text-white",
                        state === "done" && "bg-emerald-600 text-white",
                        state === "todo" && "bg-slate-200 text-slate-600",
                      )}
                      aria-hidden="true"
                    >
                      {state === "done" ? <Check className="h-3 w-3" /> : s.id}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-slate-800">{s.title}</span>
                      <span className="block truncate text-[11px] text-slate-500">{s.rmf} · {s.hint}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {step === 1 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle>Step 1 · Basic details</CardTitle>
                  <InfoTip term="Map" />
                </div>
                <CardDescription>
                  Establish what the system is, who owns it, and who it is for. Ownership is the
                  foundation of the Govern function.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="name"
                    label="System / use case name"
                    required
                    error={errors.name}
                    hint="For example: Customer Support Drafting Assistant"
                  >
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(e) => set("name", e.target.value)}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "name-error" : undefined}
                    />
                  </FormField>

                  <FormField id="vendor" label="Vendor / provider" hint="Or 'In-house build' with the model used">
                    <Input id="vendor" value={form.vendor} onChange={(e) => set("vendor", e.target.value)} />
                  </FormField>

                  <FormField id="owner" label="Internal business owner" required error={errors.owner}>
                    <Input
                      id="owner"
                      value={form.owner}
                      onChange={(e) => set("owner", e.target.value)}
                      aria-invalid={Boolean(errors.owner)}
                    />
                  </FormField>

                  <FormField id="department" label="Department">
                    <Input
                      id="department"
                      value={form.department}
                      onChange={(e) => set("department", e.target.value)}
                    />
                  </FormField>
                </div>

                <FormField id="purpose" label="Business purpose" required error={errors.purpose}>
                  <Textarea
                    id="purpose"
                    rows={3}
                    value={form.purpose}
                    onChange={(e) => set("purpose", e.target.value)}
                    placeholder="What does this system do, and what business problem does it solve?"
                    aria-invalid={Boolean(errors.purpose)}
                  />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="deployment" label="Deployment type" tip="Deployment type">
                    <Select
                      value={form.deploymentType}
                      onValueChange={(v) => set("deploymentType", v as DeploymentType)}
                    >
                      <SelectTrigger id="deployment">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DEPLOYMENT_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>

                  <FormField id="sensitivity" label="Overall data sensitivity" tip="Data sensitivity">
                    <Select
                      value={form.dataSensitivity}
                      onValueChange={(v) => set("dataSensitivity", v as DataSensitivity)}
                    >
                      <SelectTrigger id="sensitivity">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DATA_SENSITIVITIES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="users" label="Intended users" hint="Which roles or teams use it, and roughly how many">
                    <Input
                      id="users"
                      value={form.intendedUsers}
                      onChange={(e) => set("intendedUsers", e.target.value)}
                    />
                  </FormField>
                  <FormField
                    id="affected"
                    label="People affected"
                    hint="Whose interests could be affected by the output"
                  >
                    <Input
                      id="affected"
                      value={form.peopleAffected}
                      onChange={(e) => set("peopleAffected", e.target.value)}
                    />
                  </FormField>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 2 ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 2 · Data and integrations</CardTitle>
                <CardDescription>
                  Document what information the system touches and where that information goes.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <fieldset>
                  <legend className="text-sm font-medium text-slate-800">
                    Data categories used or processed
                  </legend>
                  <p className="mt-1 text-xs text-slate-500">
                    Select every category that applies. Sensitive categories increase the inherent risk score.
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {DATA_CATEGORIES.map((category) => {
                      const checked = form.dataProfile.dataCategories.includes(category);
                      const id = `cat-${category.replace(/\W+/g, "-").toLowerCase()}`;
                      return (
                        <div
                          key={category}
                          className={cn(
                            "flex items-center gap-2.5 rounded-md border p-2.5 transition-colors",
                            checked ? "border-blue-300 bg-blue-50/50" : "border-slate-200",
                          )}
                        >
                          <Checkbox
                            id={id}
                            checked={checked}
                            onCheckedChange={(value) => {
                              const on = value === true;
                              setForm((prev) => ({
                                ...prev,
                                dataProfile: {
                                  ...prev.dataProfile,
                                  dataCategories: on
                                    ? [...prev.dataProfile.dataCategories, category as DataCategory]
                                    : prev.dataProfile.dataCategories.filter((c) => c !== category),
                                },
                              }));
                            }}
                          />
                          <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
                            {category}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                  {errors.dataCategories ? (
                    <p className="mt-2 text-xs font-medium text-red-700">{errors.dataCategories}</p>
                  ) : null}
                </fieldset>

                <div className="space-y-2.5">
                  <YesNoRow
                    id="leaves-org"
                    label="Does information leave the organization?"
                    hint="Any third-party service processes data outside your own systems."
                    value={form.dataProfile.leavesOrganization}
                    onChange={(v) =>
                      setForm((p) => ({ ...p, dataProfile: { ...p.dataProfile, leavesOrganization: v } }))
                    }
                  />
                  <YesNoRow
                    id="retains"
                    label="Is data retained by the vendor?"
                    hint="Check the vendor's retention period for prompts, outputs and logs."
                    value={form.dataProfile.vendorRetainsData}
                    onChange={(v) =>
                      setForm((p) => ({ ...p, dataProfile: { ...p.dataProfile, vendorRetainsData: v } }))
                    }
                  />
                  <YesNoRow
                    id="training"
                    label="May data be used to train the vendor's model?"
                    hint="Consumer tiers often default to yes; enterprise tiers usually allow this to be disabled."
                    value={form.dataProfile.vendorMayTrainOnData}
                    onChange={(v) =>
                      setForm((p) => ({ ...p, dataProfile: { ...p.dataProfile, vendorMayTrainOnData: v } }))
                    }
                  />
                  <YesNoRow
                    id="integrations"
                    label="Does the tool connect to internal systems, files, APIs or CRMs?"
                    hint="Integrations widen the blast radius of a mistake or compromise."
                    value={form.dataProfile.connectsToInternalSystems}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        dataProfile: { ...p.dataProfile, connectsToInternalSystems: v },
                      }))
                    }
                  />
                  <YesNoRow
                    id="enterprise"
                    label="Is the vendor's enterprise / privacy setting enabled?"
                    hint="Enabling it reduces the vendor data-handling contribution to the score."
                    riskyWhen={false}
                    value={form.dataProfile.enterprisePrivacySettingEnabled}
                    onChange={(v) =>
                      setForm((p) => ({
                        ...p,
                        dataProfile: { ...p.dataProfile, enterprisePrivacySettingEnabled: v },
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 3 ? (
            <Card>
              <CardHeader>
                <CardTitle>Step 3 · Impact and decision-making</CardTitle>
                <CardDescription>
                  Establish whether the system affects people, whether it can act on its own, and what human
                  oversight exists.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <YesNoRow
                  id="influences"
                  label="Does the system influence decisions about people?"
                  hint="Including ranking, scoring, prioritising, screening or recommending."
                  value={form.impactProfile.influencesDecisionsAboutPeople}
                  onChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      impactProfile: { ...p.impactProfile, influencesDecisionsAboutPeople: v },
                    }))
                  }
                />
                <YesNoRow
                  id="domains"
                  label="Does it affect employment, education, housing, credit, insurance, healthcare, legal rights or access to services?"
                  hint="These consequential domains attract the highest scrutiny and often specific legal obligations."
                  value={form.impactProfile.affectsProtectedDomains}
                  onChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      impactProfile: { ...p.impactProfile, affectsProtectedDomains: v },
                    }))
                  }
                />
                <YesNoRow
                  id="customer-facing"
                  label="Is it customer-facing?"
                  hint="Output reaches customers or the public, directly or with light editing."
                  value={form.impactProfile.customerFacing}
                  onChange={(v) =>
                    setForm((p) => ({ ...p, impactProfile: { ...p.impactProfile, customerFacing: v } }))
                  }
                />
                <YesNoRow
                  id="autonomous"
                  label="Can it take an external action automatically?"
                  hint="Sending messages, updating records, making purchases or triggering workflows without a person."
                  value={form.impactProfile.canTakeAutonomousAction}
                  onChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      impactProfile: { ...p.impactProfile, canTakeAutonomousAction: v },
                    }))
                  }
                />
                <YesNoRow
                  id="reviewer"
                  label="Is there a qualified human reviewer before important decisions or actions?"
                  hint="A named role that reviews output and is competent to judge it."
                  riskyWhen={false}
                  value={form.impactProfile.humanReviewerBeforeDecisions}
                  onChange={(v) =>
                    setForm((p) => ({
                      ...p,
                      impactProfile: { ...p.impactProfile, humanReviewerBeforeDecisions: v },
                    }))
                  }
                />
                <YesNoRow
                  id="override"
                  label="Can a human override, stop or correct the system?"
                  hint="A practical mechanism staff know how to use, not just a theoretical one."
                  riskyWhen={false}
                  value={form.impactProfile.humanCanOverride}
                  onChange={(v) =>
                    setForm((p) => ({ ...p, impactProfile: { ...p.impactProfile, humanCanOverride: v } }))
                  }
                />

                {form.impactProfile.affectsProtectedDomains && !form.impactProfile.humanReviewerBeforeDecisions ? (
                  <div className="flex items-start gap-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p className="leading-relaxed">
                      This combination — a consequential decision about people with no qualified human
                      reviewer — is the highest-risk pattern in this framework. Document a reviewer before
                      approving, or treat the use case as one to avoid.
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {step === 4 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle>Step 4 · Risk and controls</CardTitle>
                  <InfoTip term="Measure" />
                </div>
                <CardDescription>
                  Rate each category from 1 (negligible) to 5 (severe), and record what is in place today
                  against what still needs to be done.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {form.categories.map((cat, index) => (
                  <details
                    key={cat.category}
                    className="group rounded-md border border-slate-200"
                    open={index === 0}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md px-4 py-3 hover:bg-slate-50">
                      <span className="text-sm font-semibold text-slate-800">{cat.category}</span>
                      <span className="flex items-center gap-2">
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
                        <span className="text-xs text-slate-400 group-open:hidden">Expand</span>
                        <span className="hidden text-xs text-slate-400 group-open:inline">Collapse</span>
                      </span>
                    </summary>

                    <div className="space-y-3 border-t border-slate-200 p-4">
                      <div>
                        <Label htmlFor={`score-${index}`} className="text-xs">
                          Rating (1 negligible – 5 severe)
                        </Label>
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            id={`score-${index}`}
                            type="range"
                            min={1}
                            max={5}
                            step={1}
                            value={cat.score}
                            onChange={(e) => setCategory(index, { score: Number(e.target.value) })}
                            className="h-2 w-full max-w-xs cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-700"
                            aria-valuetext={`${cat.score} of 5`}
                          />
                          <span className="w-6 text-sm font-semibold tabular-nums text-slate-800">
                            {cat.score}
                          </span>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label htmlFor={`desc-${index}`} className="text-xs">
                            Risk description
                          </Label>
                          <Textarea
                            id={`desc-${index}`}
                            rows={3}
                            className="mt-1"
                            value={cat.riskDescription}
                            onChange={(e) => setCategory(index, { riskDescription: e.target.value })}
                            placeholder="What could go wrong, concretely?"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`existing-${index}`} className="text-xs">
                            Existing controls
                          </Label>
                          <Textarea
                            id={`existing-${index}`}
                            rows={3}
                            className="mt-1"
                            value={cat.existingControls}
                            onChange={(e) => setCategory(index, { existingControls: e.target.value })}
                            placeholder="What is already in place today?"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`proposed-${index}`} className="text-xs">
                            Proposed controls
                          </Label>
                          <Textarea
                            id={`proposed-${index}`}
                            rows={3}
                            className="mt-1"
                            value={cat.proposedControls}
                            onChange={(e) => setCategory(index, { proposedControls: e.target.value })}
                            placeholder="What still needs to be done?"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`evidence-${index}`} className="text-xs">
                            Evidence or documentation notes
                          </Label>
                          <Textarea
                            id={`evidence-${index}`}
                            rows={3}
                            className="mt-1"
                            value={cat.evidenceNotes}
                            onChange={(e) => setCategory(index, { evidenceNotes: e.target.value })}
                            placeholder="Where is the supporting evidence held?"
                          />
                        </div>
                        <div>
                          <Label htmlFor={`owner-${index}`} className="text-xs">
                            Assigned owner
                          </Label>
                          <Input
                            id={`owner-${index}`}
                            className="mt-1"
                            value={cat.owner}
                            onChange={(e) => setCategory(index, { owner: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor={`target-${index}`} className="text-xs">
                            Target remediation date
                          </Label>
                          <Input
                            id={`target-${index}`}
                            type="date"
                            className="mt-1"
                            value={cat.targetDate}
                            onChange={(e) => setCategory(index, { targetDate: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  </details>
                ))}

                <div>
                  <Label className="text-sm">Linked controls from the library</Label>
                  <p className="mt-1 text-xs text-slate-500">
                    Select the catalogue controls that apply to this use case.
                  </p>
                  <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto rounded-md border border-slate-200 p-2">
                    {data.controls.map((control) => {
                      const checked = form.linkedControlIds.includes(control.id);
                      const id = `ctrl-${control.id}`;
                      return (
                        <div key={control.id} className="flex items-start gap-2.5 rounded p-1.5 hover:bg-slate-50">
                          <Checkbox
                            id={id}
                            className="mt-0.5"
                            checked={checked}
                            onCheckedChange={(value) => {
                              const on = value === true;
                              set(
                                "linkedControlIds",
                                on
                                  ? [...form.linkedControlIds, control.id]
                                  : form.linkedControlIds.filter((c) => c !== control.id),
                              );
                            }}
                          />
                          <Label htmlFor={id} className="cursor-pointer text-xs font-normal leading-relaxed">
                            <span className="font-mono text-slate-500">{control.id}</span> {control.name}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 5 ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CardTitle>Step 5 · Decision</CardTitle>
                  <InfoTip term="Manage" />
                </div>
                <CardDescription>
                  Confirm the score, choose a treatment, and record the approval decision and review cadence.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-500">Calculated inherent risk</p>
                      <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-900">
                        {score.score}
                        <span className="ml-1 text-base font-normal text-slate-500">/ 100</span>
                      </p>
                    </div>
                    <RiskBadge level={score.level} />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    {score.contextPoints} of 40 context points (data, exposure, impact, autonomy, oversight,
                    integrations, vendor handling) plus {score.categoryPoints} of 60 weighted category points.
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Label htmlFor="override" className="text-sm">
                        Adjust residual risk
                      </Label>
                      <p className="mt-1 text-xs text-slate-500">
                        Credit controls that genuinely reduce exposure. A written justification is required.
                      </p>
                    </div>
                    <Switch
                      id="override"
                      checked={form.residualOverridden}
                      onCheckedChange={(v) =>
                        setForm((p) => ({
                          ...p,
                          residualOverridden: v,
                          residualScore: v ? p.residualScore || score.score : score.score,
                        }))
                      }
                    />
                  </div>

                  {form.residualOverridden ? (
                    <div className="mt-4 space-y-3">
                      <div>
                        <Label htmlFor="residual-score" className="text-xs">
                          Residual score (0–100)
                        </Label>
                        <div className="mt-2 flex items-center gap-3">
                          <input
                            id="residual-score"
                            type="range"
                            min={0}
                            max={100}
                            value={form.residualScore}
                            onChange={(e) => set("residualScore", Number(e.target.value))}
                            className="h-2 w-full max-w-sm cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-700"
                          />
                          <span className="w-10 text-sm font-semibold tabular-nums">{form.residualScore}</span>
                          <RiskBadge level={residualLevel} />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="justification" className="text-xs">
                          Justification (required)
                        </Label>
                        <Textarea
                          id="justification"
                          rows={3}
                          className="mt-1"
                          value={form.residualJustification}
                          onChange={(e) => set("residualJustification", e.target.value)}
                          placeholder="Which controls reduce the exposure, and why is the adjusted level defensible?"
                          aria-invalid={Boolean(errors.residualJustification)}
                        />
                        {errors.residualJustification ? (
                          <p className="mt-1 text-xs font-medium text-red-700">
                            {errors.residualJustification}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">
                      Residual risk is held at the inherent score of {score.score} ({score.level}).
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="treatment" label="Risk treatment" tip="Risk treatment">
                    <Select value={form.treatment} onValueChange={(v) => set("treatment", v as Treatment)}>
                      <SelectTrigger id="treatment">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TREATMENTS.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>

                  <FormField id="status" label="Approval decision">
                    <Select
                      value={form.approvalStatus}
                      onValueChange={(v) => set("approvalStatus", v as ApprovalStatus)}
                    >
                      <SelectTrigger id="status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {APPROVAL_STATUSES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>

                  <FormField id="approver" label="Approver name" error={errors.approver}>
                    <Input
                      id="approver"
                      value={form.approver}
                      onChange={(e) => set("approver", e.target.value)}
                      aria-invalid={Boolean(errors.approver)}
                    />
                  </FormField>

                  <FormField id="decision-date" label="Decision date" error={errors.decisionDate}>
                    <Input
                      id="decision-date"
                      type="date"
                      value={form.decisionDate}
                      onChange={(e) => set("decisionDate", e.target.value)}
                      aria-invalid={Boolean(errors.decisionDate)}
                    />
                  </FormField>
                </div>

                {form.approvalStatus === "Approved with Conditions" ? (
                  <FormField id="conditions" label="Conditions of approval" required error={errors.conditions}>
                    <Textarea
                      id="conditions"
                      rows={3}
                      value={form.conditions}
                      onChange={(e) => set("conditions", e.target.value)}
                      placeholder="Number each condition, with an owner and a date."
                      aria-invalid={Boolean(errors.conditions)}
                    />
                  </FormField>
                ) : null}

                <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-blue-900">
                        Recommended review cadence: {suggestedInterval}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-blue-800">
                        Based on a {residualLevel} residual risk level and your configured review intervals.
                        {residualLevel === "Critical"
                          ? " Critical systems should be reviewed monthly or held out of deployment until risk is reduced."
                          : ""}
                      </p>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <div>
                          <Label htmlFor="interval" className="text-xs">
                            Review interval
                          </Label>
                          <Select
                            value={form.reviewInterval}
                            onValueChange={(v) => {
                              const interval = v as ReviewInterval;
                              const base = form.lastReviewDate || todayISO();
                              setForm((p) => ({
                                ...p,
                                reviewInterval: interval,
                                nextReviewDate: addMonths(base, intervalToMonths(interval)),
                              }));
                            }}
                          >
                            <SelectTrigger id="interval" className="mt-1 bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {REVIEW_INTERVALS.map((t) => (
                                <SelectItem key={t} value={t}>
                                  {t}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="last-review" className="text-xs">
                            Last review date
                          </Label>
                          <Input
                            id="last-review"
                            type="date"
                            className="mt-1 bg-white"
                            value={form.lastReviewDate}
                            onChange={(e) => {
                              const value = e.target.value;
                              setForm((p) => ({
                                ...p,
                                lastReviewDate: value,
                                nextReviewDate: addMonths(value, intervalToMonths(p.reviewInterval)),
                              }));
                            }}
                          />
                        </div>
                        <div>
                          <Label htmlFor="next-review" className="text-xs">
                            Next review date
                          </Label>
                          <Input
                            id="next-review"
                            type="date"
                            className="mt-1 bg-white"
                            value={form.nextReviewDate}
                            onChange={(e) => set("nextReviewDate", e.target.value)}
                          />
                        </div>
                      </div>
                      {form.reviewInterval !== suggestedInterval ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-2"
                          onClick={() => {
                            const base = form.lastReviewDate || todayISO();
                            setForm((p) => ({
                              ...p,
                              reviewInterval: suggestedInterval,
                              nextReviewDate: addMonths(base, intervalToMonths(suggestedInterval)),
                            }));
                          }}
                        >
                          Use the recommended {suggestedInterval} cadence
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <FormField id="notes" label="Assessment notes">
                  <Textarea
                    id="notes"
                    rows={3}
                    value={form.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    placeholder="Anything a future reviewer should know."
                  />
                </FormField>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-800">Generated assessment summary</p>
                  <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-4">
                    {buildAssessmentSummary(
                      { ...form, inherentScore: score.score, inherentLevel: score.level, residualScore, residualLevel },
                      score,
                    )
                      .split("\n\n")
                      .map((para, i) => (
                        <p key={i} className="text-sm leading-relaxed text-slate-700">
                          {para}
                        </p>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={() => goTo(Math.max(1, step - 1))} disabled={step === 1}>
              <ArrowLeft aria-hidden="true" />
              Previous
            </Button>
            <div className="flex items-center gap-2">
              {step === STEPS.length ? (
                <Button onClick={handleSave}>
                  <Save aria-hidden="true" />
                  {isEditing ? "Save changes" : "Save to inventory"}
                </Button>
              ) : (
                <Button onClick={() => goTo(step + 1)}>
                  Next
                  <ArrowRight aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          {saved ? (
            <p className="mt-3 text-sm text-emerald-700" role="status">
              Assessment saved.
            </p>
          ) : null}
        </div>

        {/* Live scoring sidebar */}
        <aside className="space-y-4">
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <CardTitle>Live risk score</CardTitle>
              </div>
              <CardDescription>Updates as you answer.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <p className="text-4xl font-semibold tabular-nums text-slate-900">{score.score}</p>
                <p className="text-xs text-slate-500">inherent, out of 100</p>
                <RiskBadge level={score.level} className="mt-2" />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Context factors</span>
                  <span className="tabular-nums">{score.contextPoints} / 40</span>
                </div>
                <Progress value={(score.contextPoints / 40) * 100} className="h-1.5" />
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Category ratings</span>
                  <span className="tabular-nums">{score.categoryPoints} / 60</span>
                </div>
                <Progress value={(score.categoryPoints / 60) * 100} className="h-1.5" />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Main drivers
                </p>
                {score.topDrivers.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No significant drivers yet. Answer the data and impact questions to see them.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {score.topDrivers.map((driver) => (
                      <li key={driver.label} className="rounded bg-slate-50 p-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-800">{driver.label}</span>
                          <span className="shrink-0 font-mono text-[11px] text-slate-500">
                            {driver.points}/{driver.maxPoints}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                          {driver.explanation}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-md bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
                Thresholds: Low ≤ {data.settings.thresholds.low}, Moderate ≤{" "}
                {data.settings.thresholds.moderate}, High ≤ {data.settings.thresholds.high}, Critical
                above. Change them in Settings.
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}

function FormField({
  id,
  label,
  required,
  hint,
  error,
  tip,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  tip?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id}>
          {label}
          {required ? (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          ) : null}
        </Label>
        {tip ? <InfoTip term={tip} /> : null}
      </div>
      <div className="mt-1.5">{children}</div>
      {hint && !error ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
