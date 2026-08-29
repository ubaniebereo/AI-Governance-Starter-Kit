import {
  AISystem,
  CategoryAssessment,
  DataProfile,
  DataSensitivity,
  DeploymentType,
  ImpactProfile,
  RISK_CATEGORIES,
  ReviewInterval,
  RiskLevel,
  RiskThresholds,
  Settings,
} from "./types";

export const DEFAULT_THRESHOLDS: RiskThresholds = { low: 25, moderate: 50, high: 75 };

/**
 * Contribution of a single factor to the inherent risk score.
 * Kept explicit so the UI can explain the calculation in plain English.
 */
export interface ScoreDriver {
  label: string;
  points: number;
  maxPoints: number;
  explanation: string;
}

export interface ScoreResult {
  score: number; // 0-100
  level: RiskLevel;
  contextPoints: number; // 0-40
  categoryPoints: number; // 0-60
  drivers: ScoreDriver[];
  topDrivers: ScoreDriver[];
}

const SENSITIVITY_POINTS: Record<DataSensitivity, number> = {
  Public: 0,
  Internal: 3,
  Confidential: 7,
  Restricted: 10,
};

const HIGH_RISK_DATA = new Set<string>([
  "Health data",
  "Student/education data",
  "Credentials/secrets",
  "Other sensitive/restricted data",
  "Financial data",
  "Employee data",
]);

/**
 * Deterministic inherent-risk model.
 *
 * The score is out of 100 and made of two transparent halves:
 *  - Context factors (0-40): data sensitivity, exposure, impact on people,
 *    autonomy, human oversight, integrations and vendor data handling.
 *  - Category ratings (0-60): the eight 1-5 ratings captured in the Measure step,
 *    weighted so that privacy, security, bias and oversight carry more weight.
 */
export function calculateInherentRisk(input: {
  dataSensitivity: DataSensitivity;
  deploymentType: DeploymentType;
  dataProfile: DataProfile;
  impactProfile: ImpactProfile;
  categories: CategoryAssessment[];
  thresholds?: RiskThresholds;
}): ScoreResult {
  const { dataSensitivity, deploymentType, dataProfile, impactProfile } = input;
  const thresholds = input.thresholds ?? DEFAULT_THRESHOLDS;
  const drivers: ScoreDriver[] = [];

  // 1. Data sensitivity (0-10)
  const sensitivityPts = SENSITIVITY_POINTS[dataSensitivity];
  drivers.push({
    label: "Data sensitivity",
    points: sensitivityPts,
    maxPoints: 10,
    explanation: `Data classified as ${dataSensitivity}.`,
  });

  // 2. Sensitive data categories (0-6): 2 points per high-risk category, capped.
  const sensitiveCats = dataProfile.dataCategories.filter((c) => HIGH_RISK_DATA.has(c));
  const sensitiveCatPts = Math.min(6, sensitiveCats.length * 2);
  drivers.push({
    label: "Sensitive data categories",
    points: sensitiveCatPts,
    maxPoints: 6,
    explanation: sensitiveCats.length
      ? `Processes ${sensitiveCats.length} sensitive data ${
          sensitiveCats.length === 1 ? "category" : "categories"
        }: ${sensitiveCats.join(", ")}.`
      : "No elevated-sensitivity data categories selected.",
  });

  // 3. Customer-facing exposure (0-5)
  const exposurePts =
    deploymentType === "Both" || impactProfile.customerFacing
      ? 5
      : deploymentType === "Customer-facing"
        ? 4
        : 0;
  drivers.push({
    label: "External exposure",
    points: exposurePts,
    maxPoints: 5,
    explanation:
      exposurePts > 0
        ? `Deployment type is ${deploymentType}${
            impactProfile.customerFacing ? " and the system is customer-facing" : ""
          }.`
        : "Internal use only — no direct external exposure.",
  });

  // 4. Impact on individuals (0-8)
  let impactPts = 0;
  if (impactProfile.influencesDecisionsAboutPeople) impactPts += 3;
  if (impactProfile.affectsProtectedDomains) impactPts += 5;
  drivers.push({
    label: "Impact on individuals",
    points: impactPts,
    maxPoints: 8,
    explanation: impactProfile.affectsProtectedDomains
      ? "Affects consequential domains such as employment, credit, housing, healthcare or access to services."
      : impactProfile.influencesDecisionsAboutPeople
        ? "Influences decisions about people but not in a legally consequential domain."
        : "Does not influence decisions about individuals.",
  });

  // 5. Autonomy (0-5)
  const autonomyPts = impactProfile.canTakeAutonomousAction ? 5 : 0;
  drivers.push({
    label: "Autonomous action",
    points: autonomyPts,
    maxPoints: 5,
    explanation: autonomyPts
      ? "The system can take an external action without a person triggering it."
      : "The system only produces output for a person to use.",
  });

  // 6. Absence of human oversight (0-6)
  let oversightPts = 0;
  if (!impactProfile.humanReviewerBeforeDecisions) oversightPts += 4;
  if (!impactProfile.humanCanOverride) oversightPts += 2;
  drivers.push({
    label: "Human oversight gaps",
    points: oversightPts,
    maxPoints: 6,
    explanation:
      oversightPts === 0
        ? "A qualified reviewer checks important outputs and can override the system."
        : [
            !impactProfile.humanReviewerBeforeDecisions
              ? "No qualified human reviewer before important decisions or actions"
              : null,
            !impactProfile.humanCanOverride ? "No practical way to override or stop the system" : null,
          ]
            .filter(Boolean)
            .join("; ") + ".",
  });

  // 7. Integrations (0-4)
  const integrationPts = dataProfile.connectsToInternalSystems ? 4 : 0;
  drivers.push({
    label: "Internal integrations",
    points: integrationPts,
    maxPoints: 4,
    explanation: integrationPts
      ? "Connected to internal systems, files, APIs or a CRM, widening the blast radius."
      : "No connection to internal systems or data stores.",
  });

  // 8. Vendor data handling (0-6)
  let vendorPts = 0;
  if (dataProfile.leavesOrganization) vendorPts += 1;
  if (dataProfile.vendorRetainsData) vendorPts += 2;
  if (dataProfile.vendorMayTrainOnData) vendorPts += 3;
  if (dataProfile.enterprisePrivacySettingEnabled) vendorPts = Math.max(0, vendorPts - 2);
  vendorPts = Math.min(6, vendorPts);
  drivers.push({
    label: "Vendor data handling",
    points: vendorPts,
    maxPoints: 6,
    explanation: [
      dataProfile.leavesOrganization
        ? "Information leaves the organization"
        : "Information stays inside the organization",
      dataProfile.vendorRetainsData ? "vendor retains data" : "vendor does not retain data",
      dataProfile.vendorMayTrainOnData
        ? "data may be used to train the vendor's model"
        : "data is excluded from vendor model training",
      dataProfile.enterprisePrivacySettingEnabled
        ? "enterprise/privacy setting enabled (-2)"
        : "enterprise/privacy setting not enabled",
    ].join("; ") + ".",
  });

  const contextPoints = drivers.reduce((sum, d) => sum + d.points, 0); // max 50 -> scaled below
  const contextMax = drivers.reduce((sum, d) => sum + d.maxPoints, 0); // 50
  const scaledContext = (contextPoints / contextMax) * 40;

  // Category ratings (0-60), weighted.
  const weights: Record<string, number> = {
    "Privacy and data protection": 1.25,
    "Security and access control": 1.25,
    "Accuracy and reliability": 1,
    "Bias and fairness": 1.25,
    "Transparency and explainability": 0.75,
    "Human oversight": 1.25,
    "Vendor/third-party risk": 1,
    "Legal/regulatory sensitivity": 1.25,
  };
  const byCategory = new Map(input.categories.map((c) => [c.category, c]));
  let weighted = 0;
  let weightTotal = 0;
  for (const category of RISK_CATEGORIES) {
    const w = weights[category] ?? 1;
    const raw = byCategory.get(category)?.score ?? 1;
    const clamped = Math.min(5, Math.max(1, raw));
    weighted += ((clamped - 1) / 4) * w;
    weightTotal += w;
  }
  const categoryPoints = weightTotal > 0 ? (weighted / weightTotal) * 60 : 0;

  // Highest-rated categories become named drivers too.
  const categoryDrivers: ScoreDriver[] = [...input.categories]
    .filter((c) => c.score >= 4)
    .sort((a, b) => b.score - a.score)
    .map((c) => ({
      label: c.category,
      points: c.score,
      maxPoints: 5,
      explanation:
        c.riskDescription?.trim() ||
        `Rated ${c.score}/5 during the Measure step.`,
    }));

  const score = Math.round(Math.min(100, scaledContext + categoryPoints));
  const allDrivers = [...drivers, ...categoryDrivers];
  const topDrivers = [...allDrivers]
    .filter((d) => d.points > 0)
    .sort((a, b) => b.points / b.maxPoints - a.points / a.maxPoints)
    .slice(0, 4);

  return {
    score,
    level: scoreToLevel(score, thresholds),
    contextPoints: Math.round(scaledContext),
    categoryPoints: Math.round(categoryPoints),
    drivers: allDrivers,
    topDrivers,
  };
}

export function scoreToLevel(
  score: number,
  thresholds: RiskThresholds = DEFAULT_THRESHOLDS,
): RiskLevel {
  if (score <= thresholds.low) return "Low";
  if (score <= thresholds.moderate) return "Moderate";
  if (score <= thresholds.high) return "High";
  return "Critical";
}

export function recommendedInterval(level: RiskLevel, settings?: Settings): ReviewInterval {
  if (settings) return settings.reviewIntervals[level];
  const fallback: Record<RiskLevel, ReviewInterval> = {
    Low: "Annual",
    Moderate: "Semiannual",
    High: "Quarterly",
    Critical: "Monthly",
  };
  return fallback[level];
}

export function intervalToMonths(interval: ReviewInterval): number {
  switch (interval) {
    case "Monthly":
      return 1;
    case "Quarterly":
      return 3;
    case "Semiannual":
      return 6;
    default:
      return 12;
  }
}

export function addMonths(isoDate: string, months: number): string {
  const base = isoDate ? new Date(isoDate + "T00:00:00") : new Date();
  const d = new Date(base.getTime());
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** Risk-register cell score: likelihood x impact, mapped onto the 0-100 scale. */
export function matrixScore(likelihood: number, impact: number): number {
  return Math.round((likelihood * impact * 100) / 25);
}

export function matrixLevel(
  likelihood: number,
  impact: number,
  thresholds: RiskThresholds = DEFAULT_THRESHOLDS,
): RiskLevel {
  return scoreToLevel(matrixScore(likelihood, impact), thresholds);
}

/** Human-readable narrative summary shown at the end of the assessment wizard. */
export function buildAssessmentSummary(system: AISystem, result: ScoreResult): string {
  const sensitive = system.dataProfile.dataCategories.join(", ") || "no data categories recorded";
  const oversight = system.impactProfile.humanReviewerBeforeDecisions
    ? "A qualified human reviews important outputs before they are used."
    : "No qualified human review is documented before important outputs are used.";
  const drivers = result.topDrivers.map((d) => d.label.toLowerCase()).join(", ");
  const residual =
    system.residualOverridden && system.residualScore !== system.inherentScore
      ? ` Residual risk was adjusted to ${system.residualScore}/100 (${system.residualLevel}) with the justification: "${system.residualJustification}".`
      : ` Residual risk is held at the inherent score of ${system.inherentScore}/100 (${system.inherentLevel}) because no risk-reducing controls have been credited yet.`;

  return [
    `${system.name} is a ${system.deploymentType.toLowerCase()} AI use case provided by ${system.vendor}, owned by ${system.owner} in ${system.department}.`,
    `Business purpose: ${system.purpose}`,
    `It processes ${sensitive}, classified overall as ${system.dataSensitivity}. ${oversight}`,
    `Inherent risk scores ${result.score}/100 (${result.level}), composed of ${result.contextPoints}/40 context points and ${result.categoryPoints}/60 category-rating points. Main drivers: ${drivers || "none above threshold"}.`,
    `${residual.trim()}`,
    `Risk treatment: ${system.treatment}. Decision: ${system.approvalStatus}${
      system.approver ? ` by ${system.approver}` : ""
    }${system.decisionDate ? ` on ${system.decisionDate}` : ""}. Review cadence: ${system.reviewInterval} (next review ${system.nextReviewDate || "not scheduled"}).`,
  ].join("\n\n");
}
