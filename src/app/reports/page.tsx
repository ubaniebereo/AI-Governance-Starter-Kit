"use client";

import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DisclaimerBanner, DISCLAIMER_TEXT } from "@/components/layout/disclaimer";
import { RiskBadge, StatusBadge } from "@/components/shared/badges";
import { useToast } from "@/components/shared/toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore } from "@/lib/store";
import { activeSystems, computeMetrics, openRisks } from "@/lib/analytics";
import { matrixScore, scoreToLevel } from "@/lib/scoring";
import { cn, downloadFile, formatDate, isOverdue, riskSolid, todayISO } from "@/lib/utils";

function monthsAgo(n: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d.toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const toast = useToast();
  const { data } = useStore();
  const [from, setFrom] = useState(monthsAgo(6));
  const [to, setTo] = useState(todayISO());

  const metrics = computeMetrics(data);
  const active = activeSystems(data.systems);
  const open = openRisks(data.risks);

  const activityInRange = useMemo(
    () =>
      data.activity.filter((a) => {
        const day = a.timestamp.slice(0, 10);
        return day >= from && day <= to;
      }),
    [data.activity, from, to],
  );

  const decisionsInRange = useMemo(
    () => active.filter((s) => s.decisionDate && s.decisionDate >= from && s.decisionDate <= to),
    [active, from, to],
  );

  const highRiskSystems = active
    .filter((s) => s.residualLevel === "High" || s.residualLevel === "Critical")
    .sort((a, b) => b.residualScore - a.residualScore);

  const upcoming = active
    .filter((s) => {
      const due = s.nextReviewDate;
      if (!due) return false;
      const days = (new Date(due + "T00:00:00").getTime() - Date.now()) / 86_400_000;
      return days >= 0 && days <= 90;
    })
    .sort((a, b) => a.nextReviewDate.localeCompare(b.nextReviewDate));

  const recommendations = useMemo(() => {
    const items: string[] = [];
    if (metrics.overdueReviews > 0)
      items.push(
        `Complete the ${metrics.overdueReviews} overdue system review${metrics.overdueReviews === 1 ? "" : "s"} and record the outcome and next review date for each.`,
      );
    if (metrics.overdueActions > 0)
      items.push(
        `Bring the ${metrics.overdueActions} overdue remediation action${metrics.overdueActions === 1 ? "" : "s"} back on schedule, or renegotiate the due date with the accountable owner.`,
      );
    if (metrics.criticalRisk > 0)
      items.push(
        `Review the ${metrics.criticalRisk} system${metrics.criticalRisk === 1 ? "" : "s"} at Critical residual risk. Reduce exposure with controls or hold deployment until the risk is treated.`,
      );
    const noReviewer = active.filter(
      (s) => s.impactProfile.affectsProtectedDomains && !s.impactProfile.humanReviewerBeforeDecisions,
    );
    if (noReviewer.length > 0)
      items.push(
        `Document a qualified human reviewer for ${noReviewer.map((s) => s.name).join(", ")}, which affect${noReviewer.length === 1 ? "s" : ""} consequential decisions about people without one.`,
      );
    const training = active.filter((s) => s.dataProfile.vendorMayTrainOnData);
    if (training.length > 0)
      items.push(
        `Disable vendor model training for ${training.map((s) => s.name).join(", ")}, or restrict those tools to non-sensitive data.`,
      );
    if (metrics.pendingReview > 0)
      items.push(
        `Bring the ${metrics.pendingReview} use case${metrics.pendingReview === 1 ? "" : "s"} pending review to a decision so no system operates without a recorded approval.`,
      );
    if (metrics.controlProgress.percent < 80)
      items.push(
        `Control implementation stands at ${metrics.controlProgress.percent}%. Prioritise the ${metrics.controlProgress.notImplemented} not-implemented control${metrics.controlProgress.notImplemented === 1 ? "" : "s"} that apply to high-risk systems.`,
      );
    if (items.length === 0)
      items.push(
        "No overdue reviews, overdue actions or critical systems were identified. Maintain the current review cadence and reassess after any material change to a system, vendor or data flow.",
      );
    return items;
  }, [metrics, active]);

  const exportHtml = () => {
    const rows = active
      .map(
        (s) =>
          `<tr><td>${escapeHtml(s.name)}</td><td>${escapeHtml(s.vendor)}</td><td>${escapeHtml(s.owner)}</td><td>${s.residualLevel} (${s.residualScore})</td><td>${escapeHtml(s.approvalStatus)}</td><td>${s.nextReviewDate || "—"}</td></tr>`,
      )
      .join("");
    const riskRows = open
      .map(
        (r) =>
          `<tr><td>${escapeHtml(r.riskId)}</td><td>${escapeHtml(r.category)}</td><td>${escapeHtml(r.description)}</td><td>${escapeHtml(r.owner)}</td><td>${r.dueDate || "—"}</td><td>${escapeHtml(r.status)}</td></tr>`,
      )
      .join("");
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>AI Governance Report — ${escapeHtml(data.settings.organizationName)}</title>
<style>
body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e293b;margin:2rem;line-height:1.55}
h1{font-size:1.6rem;margin-bottom:.25rem}h2{font-size:1.1rem;margin-top:2rem;border-bottom:1px solid #e2e8f0;padding-bottom:.35rem}
table{border-collapse:collapse;width:100%;margin-top:.75rem;font-size:.85rem}
th,td{border:1px solid #e2e8f0;padding:.45rem .6rem;text-align:left;vertical-align:top}
th{background:#f8fafc}
.meta{color:#64748b;font-size:.85rem}
.metrics{display:flex;flex-wrap:wrap;gap:.75rem;margin-top:1rem}
.metric{border:1px solid #e2e8f0;border-radius:.5rem;padding:.75rem 1rem;min-width:9rem}
.metric b{display:block;font-size:1.5rem}
.disclaimer{margin-top:2.5rem;border:1px solid #fcd34d;background:#fffbeb;padding:1rem;border-radius:.5rem;font-size:.8rem}
ul{padding-left:1.2rem}
</style></head><body>
<h1>AI Governance Report</h1>
<p class="meta">${escapeHtml(data.settings.organizationName)} · Period ${from} to ${to} · Generated ${todayISO()}</p>
<h2>Executive summary</h2>
<p>${escapeHtml(summaryText(data.settings.organizationName, metrics, from, to))}</p>
<div class="metrics">
<div class="metric"><b>${metrics.active}</b>Active AI systems</div>
<div class="metric"><b>${metrics.approved}</b>Approved</div>
<div class="metric"><b>${metrics.pendingReview}</b>Pending review</div>
<div class="metric"><b>${metrics.highRisk + metrics.criticalRisk}</b>High or critical</div>
<div class="metric"><b>${metrics.overdueReviews}</b>Overdue reviews</div>
<div class="metric"><b>${metrics.openActions}</b>Open actions</div>
<div class="metric"><b>${metrics.controlProgress.percent}%</b>Control progress</div>
</div>
<h2>AI systems inventory</h2>
<table><thead><tr><th>System</th><th>Vendor</th><th>Owner</th><th>Residual risk</th><th>Status</th><th>Next review</th></tr></thead><tbody>${rows}</tbody></table>
<h2>Open remediation actions</h2>
<table><thead><tr><th>ID</th><th>Category</th><th>Description</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${riskRows}</tbody></table>
<h2>Governance recommendations</h2>
<ul>${recommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>
<div class="disclaimer"><strong>Disclaimer.</strong> ${escapeHtml(DISCLAIMER_TEXT)}</div>
</body></html>`;
    downloadFile(`ai-governance-report-${todayISO()}.html`, html, "text/html;charset=utf-8");
    toast.success("Report exported as a standalone HTML file.");
  };

  return (
    <>
      <PageHeader
        title="Governance report"
        description="A printable summary of AI governance posture for leadership, auditors or clients."
        actions={
          <>
            <Button variant="outline" onClick={exportHtml}>
              <Download aria-hidden="true" />
              Export HTML
            </Button>
            <Button onClick={() => window.print()}>
              <Printer aria-hidden="true" />
              Print / save as PDF
            </Button>
          </>
        }
      />

      <Card className="mb-6 print:hidden">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div>
            <Label htmlFor="from" className="text-xs text-slate-600">
              Period from
            </Label>
            <Input id="from" type="date" className="mt-1" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="to" className="text-xs text-slate-600">
              Period to
            </Label>
            <Input id="to" type="date" className="mt-1" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <p className="text-xs leading-relaxed text-slate-500 sm:ml-4 sm:max-w-md">
            The date range filters the activity log and approval decisions shown below. Inventory,
            risk and control figures always reflect the current state.
          </p>
        </CardContent>
      </Card>

      <article className="space-y-6">
        <header className="rounded-lg border border-slate-200 bg-white p-6 print-break">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            AI governance report
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-900">
            {data.settings.organizationName}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Reporting period {formatDate(from)} – {formatDate(to)} · Generated {formatDate(todayISO())}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate-700">
            {summaryText(data.settings.organizationName, metrics, from, to)}
          </p>
        </header>

        <section className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4 print-break">
          {[
            { label: "Active AI systems", value: metrics.active },
            { label: "Approved", value: metrics.approved },
            { label: "Approved w/ conditions", value: active.filter((s) => s.approvalStatus === "Approved with Conditions").length },
            { label: "Pending review", value: metrics.pendingReview },
            { label: "High risk", value: metrics.highRisk },
            { label: "Critical risk", value: metrics.criticalRisk },
            { label: "Overdue reviews", value: metrics.overdueReviews },
            { label: "Open actions", value: metrics.openActions },
          ].map((m) => (
            <div key={m.label} className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-2xl font-semibold tabular-nums text-slate-900">{m.value}</p>
              <p className="mt-0.5 text-xs text-slate-500">{m.label}</p>
            </div>
          ))}
        </section>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Risk distribution</CardTitle>
            <CardDescription>Active systems by residual risk level.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {metrics.distribution.map((d) => (
                <div key={d.level}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-700">{d.level}</span>
                    <span className="tabular-nums text-slate-500">{d.count}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn("h-full rounded-full", riskSolid[d.level])}
                      style={{
                        width: `${metrics.active ? (d.count / metrics.active) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>High and critical risk systems</CardTitle>
            <CardDescription>
              Systems that warrant senior attention and a shortened review cadence.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {highRiskSystems.length === 0 ? (
              <p className="text-sm text-slate-500">
                No system currently sits at High or Critical residual risk.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="gov-table">
                  <thead>
                    <tr>
                      <th scope="col">System</th>
                      <th scope="col">Owner</th>
                      <th scope="col">Residual risk</th>
                      <th scope="col">Status</th>
                      <th scope="col">Treatment</th>
                      <th scope="col">Next review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {highRiskSystems.map((s) => (
                      <tr key={s.id}>
                        <td className="text-xs font-medium text-slate-800">{s.name}</td>
                        <td className="text-xs">{s.owner}</td>
                        <td>
                          <RiskBadge level={s.residualLevel} score={s.residualScore} />
                        </td>
                        <td>
                          <StatusBadge status={s.approvalStatus} />
                        </td>
                        <td className="text-xs">{s.treatment}</td>
                        <td className={cn("text-xs", isOverdue(s.nextReviewDate) && "font-semibold text-red-700")}>
                          {formatDate(s.nextReviewDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Overdue reviews</CardTitle>
            <CardDescription>Systems whose scheduled review date has passed.</CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.overdue.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews are overdue.</p>
            ) : (
              <ul className="space-y-2">
                {metrics.overdue.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2">
                    <span className="text-sm font-medium text-slate-800">{s.name}</span>
                    <span className="text-xs text-red-800">
                      Due {formatDate(s.nextReviewDate)} · owner {s.owner}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Open remediation actions</CardTitle>
            <CardDescription>
              {open.length} open or in-progress risk register entries, {metrics.overdueActions} of them
              overdue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {open.length === 0 ? (
              <p className="text-sm text-slate-500">No open remediation actions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="gov-table">
                  <thead>
                    <tr>
                      <th scope="col">ID</th>
                      <th scope="col">System</th>
                      <th scope="col">Category</th>
                      <th scope="col">Description</th>
                      <th scope="col">Severity</th>
                      <th scope="col">Owner</th>
                      <th scope="col">Due</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {open.map((r) => {
                      const level = scoreToLevel(
                        matrixScore(r.residualLikelihood, r.residualImpact),
                        data.settings.thresholds,
                      );
                      return (
                        <tr key={r.id}>
                          <td className="font-mono text-xs">{r.riskId}</td>
                          <td className="text-xs">
                            {data.systems.find((s) => s.id === r.systemId)?.name ?? "Organization-wide"}
                          </td>
                          <td className="text-xs">{r.category}</td>
                          <td className="max-w-[20rem] text-xs">{r.description}</td>
                          <td>
                            <RiskBadge level={level} />
                          </td>
                          <td className="text-xs">{r.owner || "—"}</td>
                          <td className={cn("text-xs", isOverdue(r.dueDate) && "font-semibold text-red-700")}>
                            {formatDate(r.dueDate)}
                          </td>
                          <td>
                            <StatusBadge status={r.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Control implementation progress</CardTitle>
            <CardDescription>
              {metrics.controlProgress.percent}% of applicable controls implemented, counting partial
              implementation as half credit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-5">
              {[
                { label: "Implemented", value: metrics.controlProgress.implemented },
                { label: "Partial", value: metrics.controlProgress.partial },
                { label: "Planned", value: metrics.controlProgress.planned },
                { label: "Not implemented", value: metrics.controlProgress.notImplemented },
                { label: "Not applicable", value: metrics.controlProgress.notApplicable },
              ].map((c) => (
                <div key={c.label} className="rounded-md border border-slate-200 p-3">
                  <p className="text-xl font-semibold tabular-nums text-slate-900">{c.value}</p>
                  <p className="text-xs text-slate-500">{c.label}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Upcoming reviews (next 90 days)</CardTitle>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews fall due in the next 90 days.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 px-3 py-2"
                  >
                    <span className="text-sm text-slate-800">{s.name}</span>
                    <span className="text-xs text-slate-500">
                      {formatDate(s.nextReviewDate)} · {s.reviewInterval} cadence · {s.owner}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Decisions and activity in the reporting period</CardTitle>
            <CardDescription>
              {decisionsInRange.length} approval decision(s) and {activityInRange.length} logged action(s)
              between {formatDate(from)} and {formatDate(to)}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {decisionsInRange.length > 0 ? (
              <ul className="space-y-2">
                {decisionsInRange.map((s) => (
                  <li key={s.id} className="rounded-md border border-slate-200 px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800">{s.name}</span>
                      <StatusBadge status={s.approvalStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {s.approver || "Approver not recorded"} · {formatDate(s.decisionDate)}
                    </p>
                    {s.conditions ? (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{s.conditions}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No approval decisions were recorded in this period.</p>
            )}

            {activityInRange.length > 0 ? (
              <ol className="space-y-2 border-t border-slate-100 pt-4">
                {activityInRange.slice(0, 20).map((a) => (
                  <li key={a.id} className="text-xs text-slate-600">
                    <span className="font-medium text-slate-800">{a.action}</span> · {a.entity} —{" "}
                    {a.detail}{" "}
                    <span className="text-slate-400">({formatDate(a.timestamp.slice(0, 10))})</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </CardContent>
        </Card>

        <Card className="print-break">
          <CardHeader>
            <CardTitle>Governance recommendations</CardTitle>
            <CardDescription>
              Generated from the current inventory, risk register and control statuses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed text-slate-700">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800">
                    {i + 1}
                  </span>
                  {rec}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <DisclaimerBanner />
      </article>
    </>
  );
}

function summaryText(
  org: string,
  metrics: ReturnType<typeof computeMetrics>,
  from: string,
  to: string,
): string {
  return `${org} has ${metrics.active} active AI system${metrics.active === 1 ? "" : "s"} recorded in its inventory for the period ${formatDate(from)} to ${formatDate(to)}. ${metrics.approved} ${metrics.approved === 1 ? "is" : "are"} approved outright and ${metrics.pendingReview} ${metrics.pendingReview === 1 ? "is" : "are"} pending a decision. ${metrics.highRisk + metrics.criticalRisk} system${metrics.highRisk + metrics.criticalRisk === 1 ? "" : "s"} sit at High or Critical residual risk. There ${metrics.overdueReviews === 1 ? "is" : "are"} ${metrics.overdueReviews} overdue review${metrics.overdueReviews === 1 ? "" : "s"} and ${metrics.openActions} open remediation action${metrics.openActions === 1 ? "" : "s"}, of which ${metrics.overdueActions} ${metrics.overdueActions === 1 ? "is" : "are"} past the agreed due date. Applicable controls are ${metrics.controlProgress.percent}% implemented.`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
