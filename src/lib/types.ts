/**
 * Core domain types for the AI Governance Starter Kit.
 * The entire application state is a single `AppData` object persisted to localStorage.
 */

export const RISK_LEVELS = ["Low", "Moderate", "High", "Critical"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const APPROVAL_STATUSES = [
  "Draft",
  "Pending Review",
  "Approved",
  "Approved with Conditions",
  "Rejected",
  "Retired",
] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const DEPLOYMENT_TYPES = ["Internal", "Customer-facing", "Both"] as const;
export type DeploymentType = (typeof DEPLOYMENT_TYPES)[number];

export const DATA_SENSITIVITIES = [
  "Public",
  "Internal",
  "Confidential",
  "Restricted",
] as const;
export type DataSensitivity = (typeof DATA_SENSITIVITIES)[number];

export const TREATMENTS = ["Accept", "Mitigate", "Avoid", "Transfer/Share"] as const;
export type Treatment = (typeof TREATMENTS)[number];

export const REVIEW_INTERVALS = ["Monthly", "Quarterly", "Semiannual", "Annual"] as const;
export type ReviewInterval = (typeof REVIEW_INTERVALS)[number];

export const DATA_CATEGORIES = [
  "Public information",
  "Internal business information",
  "Customer data",
  "Employee data",
  "Financial data",
  "Health data",
  "Student/education data",
  "Credentials/secrets",
  "Other sensitive/restricted data",
] as const;
export type DataCategory = (typeof DATA_CATEGORIES)[number];

export const RISK_CATEGORIES = [
  "Privacy and data protection",
  "Security and access control",
  "Accuracy and reliability",
  "Bias and fairness",
  "Transparency and explainability",
  "Human oversight",
  "Vendor/third-party risk",
  "Legal/regulatory sensitivity",
] as const;
export type RiskCategory = (typeof RISK_CATEGORIES)[number];

export const CONTROL_CATEGORIES = [
  "Governance",
  "Privacy",
  "Security",
  "Human oversight",
  "Accuracy and quality",
  "Transparency",
  "Vendor management",
  "Monitoring and incident response",
] as const;
export type ControlCategory = (typeof CONTROL_CATEGORIES)[number];

export const CONTROL_STATUSES = [
  "Not Implemented",
  "Planned",
  "Partially Implemented",
  "Implemented",
  "Not Applicable",
] as const;
export type ControlStatus = (typeof CONTROL_STATUSES)[number];

export const REGISTER_STATUSES = [
  "Open",
  "In Progress",
  "Accepted",
  "Mitigated",
  "Closed",
] as const;
export type RegisterStatus = (typeof REGISTER_STATUSES)[number];

/** A single 1-5 rated risk category captured during the Measure step. */
export interface CategoryAssessment {
  category: RiskCategory;
  /** 1 (negligible) to 5 (severe). */
  score: number;
  riskDescription: string;
  existingControls: string;
  proposedControls: string;
  evidenceNotes: string;
  owner: string;
  targetDate: string; // ISO yyyy-mm-dd, may be empty
}

/** Step 2 — data and integration profile (NIST AI RMF: Map). */
export interface DataProfile {
  dataCategories: DataCategory[];
  leavesOrganization: boolean;
  vendorRetainsData: boolean;
  vendorMayTrainOnData: boolean;
  connectsToInternalSystems: boolean;
  enterprisePrivacySettingEnabled: boolean;
}

/** Step 3 — impact and decision-making profile (NIST AI RMF: Map). */
export interface ImpactProfile {
  influencesDecisionsAboutPeople: boolean;
  affectsProtectedDomains: boolean;
  customerFacing: boolean;
  canTakeAutonomousAction: boolean;
  humanReviewerBeforeDecisions: boolean;
  humanCanOverride: boolean;
}

/** A fully documented AI use case — the central record of the inventory. */
export interface AISystem {
  id: string;
  name: string;
  vendor: string;
  owner: string;
  department: string;
  purpose: string;
  deploymentType: DeploymentType;
  intendedUsers: string;
  peopleAffected: string;
  dataSensitivity: DataSensitivity;
  dataProfile: DataProfile;
  impactProfile: ImpactProfile;
  categories: CategoryAssessment[];

  /** Computed by the scoring engine (0-100) at save time. */
  inherentScore: number;
  inherentLevel: RiskLevel;
  /** Optional informed override of the residual score. */
  residualScore: number;
  residualLevel: RiskLevel;
  residualOverridden: boolean;
  residualJustification: string;

  treatment: Treatment;
  approvalStatus: ApprovalStatus;
  approver: string;
  decisionDate: string; // ISO yyyy-mm-dd
  conditions: string;
  reviewInterval: ReviewInterval;
  lastReviewDate: string; // ISO yyyy-mm-dd
  nextReviewDate: string; // ISO yyyy-mm-dd
  notes: string;
  linkedControlIds: string[];
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

/** A risk-register entry. Entries may be linked to a system or stand alone. */
export interface RiskEntry {
  id: string;
  riskId: string; // human readable, e.g. R-004
  systemId: string | null;
  category: RiskCategory;
  description: string;
  inherentLikelihood: number; // 1-5
  inherentImpact: number; // 1-5
  residualLikelihood: number; // 1-5
  residualImpact: number; // 1-5
  treatment: Treatment;
  owner: string;
  dueDate: string; // ISO yyyy-mm-dd
  status: RegisterStatus;
  notes: string;
  linkedControlIds: string[];
  createdAt: string;
  updatedAt: string;
}

/** A reusable control from the controls library. */
export interface Control {
  id: string; // e.g. GOV-01
  name: string;
  description: string;
  category: ControlCategory;
  applicability: string;
  status: ControlStatus;
  evidenceNotes: string;
  owner: string;
}

/** An editable policy template. */
export interface Policy {
  id: string;
  title: string;
  summary: string;
  content: string;
  owner: string;
  lastUpdated: string; // ISO datetime
  isCustomized: boolean;
}

/** Append-only governance activity feed entry. */
export interface ActivityEntry {
  id: string;
  timestamp: string; // ISO datetime
  action: string;
  entity: string;
  detail: string;
}

export interface RiskThresholds {
  /** Upper bound of Low, Moderate and High respectively. Critical is above `high`. */
  low: number;
  moderate: number;
  high: number;
}

export interface Settings {
  organizationName: string;
  policyOwner: string;
  thresholds: RiskThresholds;
  reviewIntervals: {
    Low: ReviewInterval;
    Moderate: ReviewInterval;
    High: ReviewInterval;
    Critical: ReviewInterval;
  };
}

export interface AppData {
  version: number;
  settings: Settings;
  systems: AISystem[];
  risks: RiskEntry[];
  controls: Control[];
  policies: Policy[];
  activity: ActivityEntry[];
}
