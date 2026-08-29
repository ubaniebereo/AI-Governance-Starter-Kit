import { calculateInherentRisk, scoreToLevel } from "./scoring";
import {
  AISystem,
  APPROVAL_STATUSES,
  ApprovalStatus,
  DATA_SENSITIVITIES,
  DEPLOYMENT_TYPES,
  DataSensitivity,
  DeploymentType,
  RISK_CATEGORIES,
  RiskEntry,
  RiskThresholds,
} from "./types";
import { nowISO, parseCSV, toCSV, todayISO, uid } from "./utils";

export const INVENTORY_CSV_HEADERS = [
  "Name",
  "Vendor",
  "Owner",
  "Department",
  "Purpose",
  "Deployment Type",
  "Data Sensitivity",
  "Residual Risk Level",
  "Residual Risk Score",
  "Inherent Risk Level",
  "Inherent Risk Score",
  "Approval Status",
  "Approver",
  "Decision Date",
  "Treatment",
  "Review Interval",
  "Last Review Date",
  "Next Review Date",
  "Intended Users",
  "People Affected",
  "Conditions",
  "Notes",
];

export function systemsToCSV(systems: AISystem[]): string {
  return toCSV(
    INVENTORY_CSV_HEADERS,
    systems.map((s) => [
      s.name,
      s.vendor,
      s.owner,
      s.department,
      s.purpose,
      s.deploymentType,
      s.dataSensitivity,
      s.residualLevel,
      s.residualScore,
      s.inherentLevel,
      s.inherentScore,
      s.approvalStatus,
      s.approver,
      s.decisionDate,
      s.treatment,
      s.reviewInterval,
      s.lastReviewDate,
      s.nextReviewDate,
      s.intendedUsers,
      s.peopleAffected,
      s.conditions,
      s.notes,
    ]),
  );
}

export const RISK_CSV_HEADERS = [
  "Risk ID",
  "System",
  "Category",
  "Description",
  "Inherent Likelihood",
  "Inherent Impact",
  "Inherent Score",
  "Residual Likelihood",
  "Residual Impact",
  "Residual Score",
  "Treatment",
  "Owner",
  "Due Date",
  "Status",
  "Notes",
];

export function risksToCSV(risks: RiskEntry[], systemName: (id: string | null) => string): string {
  return toCSV(
    RISK_CSV_HEADERS,
    risks.map((r) => [
      r.riskId,
      systemName(r.systemId),
      r.category,
      r.description,
      r.inherentLikelihood,
      r.inherentImpact,
      Math.round((r.inherentLikelihood * r.inherentImpact * 100) / 25),
      r.residualLikelihood,
      r.residualImpact,
      Math.round((r.residualLikelihood * r.residualImpact * 100) / 25),
      r.treatment,
      r.owner,
      r.dueDate,
      r.status,
      r.notes,
    ]),
  );
}

/** Minimal template a user can fill in and import back. */
export const SAMPLE_IMPORT_CSV = toCSV(
  [
    "Name",
    "Vendor",
    "Owner",
    "Department",
    "Purpose",
    "Deployment Type",
    "Data Sensitivity",
    "Approval Status",
    "Notes",
  ],
  [
    [
      "Meeting Notes Summarizer",
      "Otter.ai",
      "Jordan Reyes",
      "Operations",
      "Summarize internal meeting recordings into action lists.",
      "Internal",
      "Confidential",
      "Draft",
      "Imported from spreadsheet; assessment not yet completed.",
    ],
    [
      "Sales Email Assistant",
      "HubSpot AI",
      "Taylor Brooks",
      "Sales",
      "Draft outbound follow-up emails from CRM context.",
      "Customer-facing",
      "Internal",
      "Pending Review",
      "Needs Measure step ratings before approval.",
    ],
  ],
);

export interface ImportResult {
  systems: AISystem[];
  imported: number;
  skipped: number;
  errors: string[];
}

function coerce<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  const match = allowed.find((a) => a.toLowerCase() === value.trim().toLowerCase());
  return match ?? fallback;
}

/**
 * Import inventory rows from the documented CSV format.
 * Only the Map-level fields are imported; risk ratings default to a neutral 2 of 5
 * so that imported records must still go through an assessment.
 */
export function csvToSystems(text: string, thresholds: RiskThresholds): ImportResult {
  const rows = parseCSV(text);
  const errors: string[] = [];
  if (rows.length < 2) {
    return { systems: [], imported: 0, skipped: 0, errors: ["The file has no data rows."] };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name.toLowerCase());
  const nameIdx = idx("Name");
  if (nameIdx === -1) {
    return {
      systems: [],
      imported: 0,
      skipped: 0,
      errors: ['The file must include a "Name" column. Download the sample CSV for the expected format.'],
    };
  }

  const systems: AISystem[] = [];
  let skipped = 0;

  rows.slice(1).forEach((row, i) => {
    const get = (col: string) => {
      const at = idx(col);
      return at === -1 ? "" : (row[at] ?? "").trim();
    };
    const name = get("Name");
    if (!name) {
      skipped++;
      errors.push(`Row ${i + 2} skipped: the Name column is empty.`);
      return;
    }

    const deploymentType = coerce<DeploymentType>(
      get("Deployment Type"),
      DEPLOYMENT_TYPES,
      "Internal",
    );
    const dataSensitivity = coerce<DataSensitivity>(
      get("Data Sensitivity"),
      DATA_SENSITIVITIES,
      "Internal",
    );
    const approvalStatus = coerce<ApprovalStatus>(
      get("Approval Status"),
      APPROVAL_STATUSES,
      "Draft",
    );

    const categories = RISK_CATEGORIES.map((category) => ({
      category,
      score: 2,
      riskDescription: "",
      existingControls: "",
      proposedControls: "",
      evidenceNotes: "",
      owner: get("Owner"),
      targetDate: "",
    }));

    const dataProfile = {
      dataCategories: [] as AISystem["dataProfile"]["dataCategories"],
      leavesOrganization: true,
      vendorRetainsData: false,
      vendorMayTrainOnData: false,
      connectsToInternalSystems: false,
      enterprisePrivacySettingEnabled: false,
    };
    const impactProfile = {
      influencesDecisionsAboutPeople: false,
      affectsProtectedDomains: false,
      customerFacing: deploymentType !== "Internal",
      canTakeAutonomousAction: false,
      humanReviewerBeforeDecisions: true,
      humanCanOverride: true,
    };

    const result = calculateInherentRisk({
      dataSensitivity,
      deploymentType,
      dataProfile,
      impactProfile,
      categories,
      thresholds,
    });

    systems.push({
      id: uid("sys"),
      name,
      vendor: get("Vendor") || "Not recorded",
      owner: get("Owner") || "Unassigned",
      department: get("Department") || "Not recorded",
      purpose: get("Purpose"),
      deploymentType,
      intendedUsers: get("Intended Users"),
      peopleAffected: get("People Affected"),
      dataSensitivity,
      dataProfile,
      impactProfile,
      categories,
      inherentScore: result.score,
      inherentLevel: result.level,
      residualScore: result.score,
      residualLevel: scoreToLevel(result.score, thresholds),
      residualOverridden: false,
      residualJustification: "",
      treatment: "Mitigate",
      approvalStatus,
      approver: get("Approver"),
      decisionDate: get("Decision Date"),
      conditions: "",
      reviewInterval: "Annual",
      lastReviewDate: get("Last Review Date"),
      nextReviewDate: get("Next Review Date"),
      notes:
        get("Notes") ||
        "Imported from CSV. Complete the assessment wizard to record data, impact and category ratings.",
      linkedControlIds: [],
      createdAt: nowISO(),
      updatedAt: nowISO(),
    });
  });

  return { systems, imported: systems.length, skipped, errors };
}

export function defaultReportFileName(prefix: string): string {
  return `${prefix}-${todayISO()}`;
}
