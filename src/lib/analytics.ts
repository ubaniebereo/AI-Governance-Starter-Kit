import { matrixScore, scoreToLevel } from "./scoring";
import {
  AISystem,
  AppData,
  Control,
  RISK_LEVELS,
  RiskEntry,
  RiskLevel,
} from "./types";
import { daysUntil, isOverdue } from "./utils";

export interface DashboardMetrics {
  total: number;
  active: number;
  approved: number;
  pendingReview: number;
  drafts: number;
  highRisk: number;
  criticalRisk: number;
  overdueReviews: number;
  openActions: number;
  overdueActions: number;
  distribution: { level: RiskLevel; count: number }[];
  dueSoon: AISystem[];
  overdue: AISystem[];
  controlProgress: { implemented: number; partial: number; planned: number; notImplemented: number; notApplicable: number; percent: number };
}

/** Systems that still count towards live governance obligations. */
export function activeSystems(systems: AISystem[]): AISystem[] {
  return systems.filter((s) => s.approvalStatus !== "Retired");
}

export function openRisks(risks: RiskEntry[]): RiskEntry[] {
  return risks.filter((r) => r.status === "Open" || r.status === "In Progress");
}

export function computeMetrics(data: AppData): DashboardMetrics {
  const active = activeSystems(data.systems);
  const distribution = RISK_LEVELS.map((level) => ({
    level,
    count: active.filter((s) => s.residualLevel === level).length,
  }));

  const dueSoon = active
    .filter((s) => {
      const d = daysUntil(s.nextReviewDate);
      return d !== null && d >= 0 && d <= 30;
    })
    .sort((a, b) => (a.nextReviewDate > b.nextReviewDate ? 1 : -1));

  const overdue = active
    .filter((s) => isOverdue(s.nextReviewDate))
    .sort((a, b) => (a.nextReviewDate > b.nextReviewDate ? 1 : -1));

  const open = openRisks(data.risks);

  const counts = {
    implemented: data.controls.filter((c) => c.status === "Implemented").length,
    partial: data.controls.filter((c) => c.status === "Partially Implemented").length,
    planned: data.controls.filter((c) => c.status === "Planned").length,
    notImplemented: data.controls.filter((c) => c.status === "Not Implemented").length,
    notApplicable: data.controls.filter((c) => c.status === "Not Applicable").length,
  };
  const inScope = data.controls.length - counts.notApplicable;
  // Partial implementation counts as half credit so progress moves as work lands.
  const percent = inScope > 0 ? Math.round(((counts.implemented + counts.partial * 0.5) / inScope) * 100) : 0;

  return {
    total: data.systems.length,
    active: active.length,
    approved: active.filter((s) => s.approvalStatus === "Approved").length,
    pendingReview: active.filter((s) => s.approvalStatus === "Pending Review").length,
    drafts: active.filter((s) => s.approvalStatus === "Draft").length,
    highRisk: active.filter((s) => s.residualLevel === "High").length,
    criticalRisk: active.filter((s) => s.residualLevel === "Critical").length,
    overdueReviews: overdue.length,
    openActions: open.length,
    overdueActions: open.filter((r) => isOverdue(r.dueDate)).length,
    distribution,
    dueSoon,
    overdue,
    controlProgress: { ...counts, percent },
  };
}

export function riskSeverity(risk: RiskEntry, thresholds = { low: 25, moderate: 50, high: 75 }): RiskLevel {
  return scoreToLevel(matrixScore(risk.residualLikelihood, risk.residualImpact), thresholds);
}

/** 5x5 likelihood-by-impact grid used for the heatmap. */
export function buildHeatmap(risks: RiskEntry[]): { likelihood: number; impact: number; risks: RiskEntry[] }[] {
  const cells: { likelihood: number; impact: number; risks: RiskEntry[] }[] = [];
  for (let likelihood = 5; likelihood >= 1; likelihood--) {
    for (let impact = 1; impact <= 5; impact++) {
      cells.push({
        likelihood,
        impact,
        risks: risks.filter(
          (r) => r.residualLikelihood === likelihood && r.residualImpact === impact,
        ),
      });
    }
  }
  return cells;
}

export function controlsForSystem(controls: Control[], system: AISystem): Control[] {
  return controls.filter((c) => system.linkedControlIds.includes(c.id));
}

export function risksForSystem(risks: RiskEntry[], systemId: string): RiskEntry[] {
  return risks.filter((r) => r.systemId === systemId);
}

export function uniqueValues(systems: AISystem[], key: "department" | "vendor" | "owner"): string[] {
  return Array.from(new Set(systems.map((s) => s[key]).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  );
}
