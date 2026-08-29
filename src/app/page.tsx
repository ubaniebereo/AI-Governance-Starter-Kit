"use client";

import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  Layers,
  Plus,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { RiskBadge, StatusBadge } from "@/components/shared/badges";
import { InfoTip } from "@/components/shared/info-tip";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { computeMetrics, openRisks } from "@/lib/analytics";
import { useStore } from "@/lib/store";
import { cn, daysUntil, formatDate, formatDateTime, isOverdue, riskSolid } from "@/lib/utils";

function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
  hint,
  href,
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  tone?: "default" | "positive" | "warning" | "danger";
  hint?: string;
  href?: string;
}) {
  const tones = {
    default: "text-slate-600 bg-slate-100",
    positive: "text-emerald-700 bg-emerald-50",
    warning: "text-amber-700 bg-amber-50",
    danger: "text-red-700 bg-red-50",
  } as const;

  const body = (
    <Card className={cn("h-full transition-shadow", href && "hover:shadow-md")}>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-slate-900">{value}</p>
          {hint ? <p className="mt-1.5 text-xs leading-snug text-slate-500">{hint}</p> : null}
        </div>
        <span className={cn("shrink-0 rounded-md p-2", tones[tone])} aria-hidden="true">
          <Icon className="h-5 w-5" />
        </span>
      </CardContent>
    </Card>
  );

  return href ? (
    <Link href={href} className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
      {body}
    </Link>
  ) : (
    body
  );
}

export default function DashboardPage() {
  const { data } = useStore();
  const metrics = computeMetrics(data);
  const open = openRisks(data.risks);
  const maxCount = Math.max(1, ...metrics.distribution.map((d) => d.count));

  return (
    <>
      <PageHeader
        title="Governance dashboard"
        description={`AI oversight posture for ${data.settings.organizationName}. Figures cover every AI system in the inventory that has not been retired.`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/reports">
                <ClipboardList aria-hidden="true" />
                View report
              </Link>
            </Button>
            <Button asChild>
              <Link href="/assessment">
                <Plus aria-hidden="true" />
                Add AI use case
              </Link>
            </Button>
          </>
        }
      />

      <section aria-labelledby="metrics-heading" className="mb-8">
        <h2 id="metrics-heading" className="sr-only">
          Key metrics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="AI systems & workflows"
            value={metrics.active}
            icon={Layers}
            hint={`${metrics.total} total records including retired systems`}
            href="/inventory"
          />
          <StatCard
            label="Approved"
            value={metrics.approved}
            icon={CheckCircle2}
            tone="positive"
            hint="Approved without outstanding conditions"
            href="/inventory?status=Approved"
          />
          <StatCard
            label="Pending review"
            value={metrics.pendingReview + metrics.drafts}
            icon={Clock}
            tone="warning"
            hint={`${metrics.pendingReview} pending review · ${metrics.drafts} draft`}
            href="/inventory?status=Pending%20Review"
          />
          <StatCard
            label="High & critical risk"
            value={metrics.highRisk + metrics.criticalRisk}
            icon={ShieldAlert}
            tone="danger"
            hint={`${metrics.highRisk} high · ${metrics.criticalRisk} critical`}
            href="/inventory?risk=High"
          />
          <StatCard
            label="Overdue reviews"
            value={metrics.overdueReviews}
            icon={CalendarClock}
            tone={metrics.overdueReviews > 0 ? "danger" : "positive"}
            hint="Scheduled review date has passed"
            href="/inventory?due=overdue"
          />
          <StatCard
            label="Open remediation actions"
            value={metrics.openActions}
            icon={FileWarning}
            tone={metrics.overdueActions > 0 ? "danger" : "warning"}
            hint={`${metrics.overdueActions} past their due date`}
            href="/risks?status=Open"
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>Residual risk distribution</CardTitle>
              <InfoTip term="Residual risk" />
            </div>
            <CardDescription>
              Active AI systems grouped by their current residual risk level.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.active === 0 ? (
              <EmptyState
                title="No AI systems recorded yet"
                description="Add your first AI use case to see the risk distribution."
                action={
                  <Button asChild size="sm">
                    <Link href="/assessment">Start an assessment</Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-4">
                {metrics.distribution.map((entry) => (
                  <li key={entry.level}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{entry.level}</span>
                      <span className="tabular-nums text-slate-500">
                        {entry.count} {entry.count === 1 ? "system" : "systems"}
                      </span>
                    </div>
                    <div
                      className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
                      role="img"
                      aria-label={`${entry.count} systems at ${entry.level} residual risk`}
                    >
                      <div
                        className={cn("h-full rounded-full transition-all", riskSolid[entry.level])}
                        style={{ width: `${(entry.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Control implementation
              </p>
              <div className="mt-2 flex items-center gap-3">
                <Progress
                  value={metrics.controlProgress.percent}
                  className="h-2.5"
                  aria-label={`Control implementation progress ${metrics.controlProgress.percent} percent`}
                />
                <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-800">
                  {metrics.controlProgress.percent}%
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {metrics.controlProgress.implemented} implemented ·{" "}
                {metrics.controlProgress.partial} partial · {metrics.controlProgress.planned} planned ·{" "}
                {metrics.controlProgress.notImplemented} not implemented. Partial implementation counts
                as half credit.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>Reviews needing attention</CardTitle>
              <InfoTip term="Review interval" />
            </div>
            <CardDescription>Overdue reviews first, then those due within 30 days.</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.overdue.length === 0 && metrics.dueSoon.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-600" />}
                title="No reviews due"
                description="Nothing is overdue and no review falls within the next 30 days."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {[...metrics.overdue, ...metrics.dueSoon].map((system) => {
                  const days = daysUntil(system.nextReviewDate);
                  const late = isOverdue(system.nextReviewDate);
                  return (
                    <li key={system.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/inventory/${system.id}`}
                        className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-800 group-hover:text-blue-700">
                              {system.name}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {system.owner} · {system.department}
                            </p>
                          </div>
                          <RiskBadge level={system.residualLevel} />
                        </div>
                        <p
                          className={cn(
                            "mt-1.5 text-xs font-medium",
                            late ? "text-red-700" : "text-amber-700",
                          )}
                        >
                          {late
                            ? `Overdue by ${Math.abs(days ?? 0)} ${Math.abs(days ?? 0) === 1 ? "day" : "days"}`
                            : `Due in ${days} ${days === 1 ? "day" : "days"}`}{" "}
                          · {formatDate(system.nextReviewDate)}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Open remediation actions</CardTitle>
            <CardDescription>
              Risk register entries that are open or in progress, most urgent first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {open.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-600" />}
                title="No open actions"
                description="Every risk in the register is accepted, mitigated or closed."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {[...open]
                  .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
                  .slice(0, 6)
                  .map((risk) => {
                    const system = data.systems.find((s) => s.id === risk.systemId);
                    const late = isOverdue(risk.dueDate);
                    return (
                      <li key={risk.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href="/risks"
                          className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-sm font-medium text-slate-800 group-hover:text-blue-700">
                              <span className="font-mono text-xs text-slate-500">{risk.riskId}</span>{" "}
                              {risk.category}
                            </p>
                            <StatusBadge status={risk.status} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {risk.description}
                          </p>
                          <p
                            className={cn(
                              "mt-1.5 text-xs",
                              late ? "font-medium text-red-700" : "text-slate-500",
                            )}
                          >
                            {system ? `${system.name} · ` : "Organization-wide · "}
                            {risk.owner || "Unassigned"} · due {formatDate(risk.dueDate)}
                            {late ? " (overdue)" : ""}
                          </p>
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <CardTitle>Recent governance activity</CardTitle>
            </div>
            <CardDescription>
              Actions recorded in this browser, newest first.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.activity.length === 0 ? (
              <EmptyState
                title="No activity recorded"
                description="Assessments, approvals, risk updates and data changes will appear here."
              />
            ) : (
              <ol className="space-y-4">
                {data.activity.slice(0, 8).map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800">
                        {entry.action}
                        <span className="font-normal text-slate-500"> · {entry.entity}</span>
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{entry.detail}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDateTime(entry.timestamp)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      {metrics.criticalRisk > 0 || metrics.overdueActions > 0 ? (
        <div className="mt-6 flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="font-semibold">Attention required.</strong>{" "}
            {metrics.criticalRisk > 0
              ? `${metrics.criticalRisk} system${metrics.criticalRisk === 1 ? " is" : "s are"} at Critical residual risk. `
              : ""}
            {metrics.overdueActions > 0
              ? `${metrics.overdueActions} remediation action${metrics.overdueActions === 1 ? " is" : "s are"} past the agreed due date.`
              : ""}
          </p>
        </div>
      ) : null}
    </>
  );
}
