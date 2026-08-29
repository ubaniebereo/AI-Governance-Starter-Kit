import { calculateInherentRisk, DEFAULT_THRESHOLDS, scoreToLevel } from "./scoring";
import { SEED_CONTROLS } from "./seed-controls";
import { SEED_POLICIES } from "./seed-policies";
import {
  AISystem,
  ActivityEntry,
  AppData,
  CategoryAssessment,
  RISK_CATEGORIES,
  RiskCategory,
  RiskEntry,
  Settings,
} from "./types";
import { nowISO, uid } from "./utils";

export const DATA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  organizationName: "Northbridge Logistics & Services",
  policyOwner: "Priya Raman, Operations Director",
  thresholds: DEFAULT_THRESHOLDS,
  reviewIntervals: {
    Low: "Annual",
    Moderate: "Semiannual",
    High: "Quarterly",
    Critical: "Monthly",
  },
};

/** Date helper: offset from today in days, returned as yyyy-mm-dd. */
function offsetDate(days: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

type CategorySeed = Partial<Record<RiskCategory, Partial<CategoryAssessment>>>;

function buildCategories(seed: CategorySeed, defaultOwner: string): CategoryAssessment[] {
  return RISK_CATEGORIES.map((category) => {
    const s = seed[category] ?? {};
    return {
      category,
      score: s.score ?? 2,
      riskDescription: s.riskDescription ?? "",
      existingControls: s.existingControls ?? "",
      proposedControls: s.proposedControls ?? "",
      evidenceNotes: s.evidenceNotes ?? "",
      owner: s.owner ?? defaultOwner,
      targetDate: s.targetDate ?? "",
    };
  });
}

type SystemSeed = Omit<
  AISystem,
  "id" | "inherentScore" | "inherentLevel" | "residualLevel" | "createdAt" | "updatedAt"
> & { residualScore: number };

function finalize(seed: SystemSeed): AISystem {
  const result = calculateInherentRisk({
    dataSensitivity: seed.dataSensitivity,
    deploymentType: seed.deploymentType,
    dataProfile: seed.dataProfile,
    impactProfile: seed.impactProfile,
    categories: seed.categories,
  });
  const residualScore = seed.residualOverridden ? seed.residualScore : result.score;
  return {
    ...seed,
    id: uid("sys"),
    inherentScore: result.score,
    inherentLevel: result.level,
    residualScore,
    residualLevel: scoreToLevel(residualScore, DEFAULT_THRESHOLDS),
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
}

function seedSystems(): AISystem[] {
  return [
    finalize({
      name: "Internal Marketing Copy Assistant",
      vendor: "OpenAI (ChatGPT Team)",
      owner: "Sofia Marchetti",
      department: "Marketing",
      purpose:
        "Draft internal marketing copy, email subject lines, and social captions from approved product messaging. All output is edited by a marketer before publication.",
      deploymentType: "Internal",
      intendedUsers: "Marketing team (4 users)",
      peopleAffected: "No individuals are assessed or decided about; output is reviewed before it reaches an audience.",
      dataSensitivity: "Internal",
      dataProfile: {
        dataCategories: ["Public information", "Internal business information"],
        leavesOrganization: true,
        vendorRetainsData: true,
        vendorMayTrainOnData: false,
        connectsToInternalSystems: false,
        enterprisePrivacySettingEnabled: true,
      },
      impactProfile: {
        influencesDecisionsAboutPeople: false,
        affectsProtectedDomains: false,
        customerFacing: false,
        canTakeAutonomousAction: false,
        humanReviewerBeforeDecisions: true,
        humanCanOverride: true,
      },
      categories: buildCategories(
        {
          "Privacy and data protection": {
            score: 2,
            riskDescription:
              "Staff could paste unreleased campaign details or customer names into prompts out of habit.",
            existingControls:
              "Team workspace with training excluded; written guidance on what may be pasted.",
            proposedControls: "Add a quarterly reminder in the marketing stand-up.",
            evidenceNotes: "Workspace settings screenshot filed 2 months ago.",
          },
          "Security and access control": {
            score: 2,
            riskDescription: "Shared logins would break attribution of activity.",
            existingControls: "Named seats provisioned by IT; SSO enabled.",
          },
          "Accuracy and reliability": {
            score: 2,
            riskDescription:
              "Model may invent product claims, statistics, or availability dates.",
            existingControls:
              "Marketer edits and fact-checks every draft against the approved messaging sheet.",
          },
          "Bias and fairness": {
            score: 1,
            riskDescription: "Low exposure; copy is reviewed and no decisions about people are made.",
            existingControls: "Editorial review before publication.",
          },
          "Transparency and explainability": {
            score: 1,
            riskDescription: "Internal drafting only; no audience-facing AI interaction.",
            existingControls: "Not applicable to internal drafting.",
          },
          "Human oversight": {
            score: 1,
            existingControls: "100% of output is human-edited before use.",
          },
          "Vendor/third-party risk": {
            score: 2,
            riskDescription: "Vendor retains conversation history under the team plan.",
            existingControls: "Vendor terms reviewed; training use disabled.",
          },
          "Legal/regulatory sensitivity": {
            score: 2,
            riskDescription: "Advertising claims must remain substantiated.",
            existingControls: "Claims checked against the approved messaging sheet.",
          },
        },
        "Sofia Marchetti",
      ),
      residualScore: 0,
      residualOverridden: false,
      residualJustification: "",
      treatment: "Accept",
      approvalStatus: "Approved",
      approver: "Priya Raman",
      decisionDate: offsetDate(-120),
      conditions: "",
      reviewInterval: "Annual",
      lastReviewDate: offsetDate(-120),
      nextReviewDate: offsetDate(245),
      notes:
        "Low-risk drafting use case. Renewal review should confirm the workspace training-exclusion setting is still enabled.",
      linkedControlIds: ["GOV-01", "GOV-02", "PRI-03", "SEC-02", "ACC-01", "TRA-03"],
    }),

    finalize({
      name: "Customer Support Drafting Assistant",
      vendor: "Zendesk AI (Advanced Suite)",
      owner: "Alicia Gomez",
      department: "Customer Support",
      purpose:
        "Suggest reply drafts for inbound support tickets using past resolved tickets and the help centre. Agents edit and send; the assistant never sends on its own.",
      deploymentType: "Both",
      intendedUsers: "Support agents and team leads (11 users)",
      peopleAffected:
        "Customers who contact support. Drafts may reference their account details and prior tickets.",
      dataSensitivity: "Confidential",
      dataProfile: {
        dataCategories: [
          "Internal business information",
          "Customer data",
        ],
        leavesOrganization: true,
        vendorRetainsData: true,
        vendorMayTrainOnData: false,
        connectsToInternalSystems: true,
        enterprisePrivacySettingEnabled: true,
      },
      impactProfile: {
        influencesDecisionsAboutPeople: true,
        affectsProtectedDomains: false,
        customerFacing: true,
        canTakeAutonomousAction: false,
        humanReviewerBeforeDecisions: true,
        humanCanOverride: true,
      },
      categories: buildCategories(
        {
          "Privacy and data protection": {
            score: 4,
            riskDescription:
              "Ticket context includes customer names, order history, and occasional payment references pasted by customers.",
            existingControls:
              "Enterprise tenancy with training disabled; agents instructed to redact card references.",
            proposedControls:
              "Automated redaction of card-like patterns before ticket text reaches the assistant.",
            evidenceNotes: "DPA on file; redaction rule specification drafted.",
            owner: "Marcus Lee",
            targetDate: offsetDate(45),
          },
          "Security and access control": {
            score: 3,
            riskDescription: "Assistant reads the full ticket corpus, including closed VIP accounts.",
            existingControls: "SSO with MFA; role-based agent permissions; audit log retained 12 months.",
          },
          "Accuracy and reliability": {
            score: 3,
            riskDescription:
              "Drafts have quoted outdated refund windows from superseded help-centre articles.",
            existingControls:
              "Agents must edit and approve every draft; 50-ticket pre-launch accuracy test completed.",
            proposedControls: "Monthly 20-ticket output sampling with defect tracking.",
            owner: "Alicia Gomez",
            targetDate: offsetDate(20),
          },
          "Bias and fairness": {
            score: 2,
            riskDescription:
              "Tone or thoroughness could vary with customer name or language patterns.",
            existingControls: "Standard reply templates for common scenarios; team-lead spot checks.",
          },
          "Transparency and explainability": {
            score: 3,
            riskDescription:
              "Customers are not told that replies are AI-assisted; agents cannot see why a draft was suggested.",
            existingControls: "Internal usage note describes the assistant's sources.",
            proposedControls:
              "Decide and document an AI-assistance disclosure position with the leadership team.",
            owner: "Sofia Marchetti",
            targetDate: offsetDate(60),
          },
          "Human oversight": {
            score: 2,
            existingControls:
              "Draft-only mode; auto-send disabled at the tenant level; agents can disable suggestions.",
          },
          "Vendor/third-party risk": {
            score: 3,
            riskDescription:
              "Underlying model provider may change without direct notice to us.",
            existingControls: "SOC 2 Type II report on file; annual vendor review completed.",
            proposedControls: "Subscribe the ops mailbox to vendor model change notices.",
            owner: "Priya Raman",
            targetDate: offsetDate(75),
          },
          "Legal/regulatory sensitivity": {
            score: 3,
            riskDescription:
              "Incorrect statements about refunds or cancellation rights could create commitments.",
            existingControls: "Agents apply the published refund policy; escalation path for disputes.",
          },
        },
        "Alicia Gomez",
      ),
      residualScore: 42,
      residualOverridden: true,
      residualJustification:
        "Draft-only operation with mandatory agent review, tenant-level auto-send disablement, and enterprise data settings materially reduce exposure relative to the inherent profile. Residual remains Moderate pending automated redaction and disclosure decision.",
      treatment: "Mitigate",
      approvalStatus: "Approved with Conditions",
      approver: "Priya Raman",
      decisionDate: offsetDate(-95),
      conditions:
        "1) Auto-send must remain disabled. 2) Automated payment-data redaction implemented within 60 days. 3) Monthly output sampling started. 4) Disclosure position documented before any customer-visible autonomous replies.",
      reviewInterval: "Semiannual",
      lastReviewDate: offsetDate(-95),
      nextReviewDate: offsetDate(22),
      notes:
        "Highest-volume AI use case in the business. Conditions are tracked as risk register entries R-002 and R-003.",
      linkedControlIds: [
        "GOV-02",
        "GOV-03",
        "PRI-01",
        "PRI-02",
        "PRI-03",
        "SEC-01",
        "SEC-02",
        "HUM-01",
        "HUM-02",
        "ACC-01",
        "ACC-02",
        "TRA-02",
        "VEN-01",
        "VEN-02",
      ],
    }),

    finalize({
      name: "Resume Screening Prototype",
      vendor: "In-house build on Anthropic Claude API",
      owner: "Dana Whitfield",
      department: "Human Resources",
      purpose:
        "Prototype that ranks inbound applications for warehouse supervisor roles against a structured requirements rubric to shorten the initial screening queue.",
      deploymentType: "Internal",
      intendedUsers: "HR recruiting coordinators (2 users, sandbox only)",
      peopleAffected:
        "Job applicants. Ranking could influence who receives an interview, including applicants in protected classes.",
      dataSensitivity: "Restricted",
      dataProfile: {
        dataCategories: [
          "Employee data",
          "Other sensitive/restricted data",
          "Internal business information",
        ],
        leavesOrganization: true,
        vendorRetainsData: false,
        vendorMayTrainOnData: false,
        connectsToInternalSystems: true,
        enterprisePrivacySettingEnabled: true,
      },
      impactProfile: {
        influencesDecisionsAboutPeople: true,
        affectsProtectedDomains: true,
        customerFacing: false,
        canTakeAutonomousAction: false,
        humanReviewerBeforeDecisions: true,
        humanCanOverride: true,
      },
      categories: buildCategories(
        {
          "Privacy and data protection": {
            score: 4,
            riskDescription:
              "Resumes contain names, addresses, dates that imply age, and sometimes health or immigration details volunteered by applicants.",
            existingControls:
              "Sandbox environment; API configured with zero-retention; access limited to two coordinators.",
            proposedControls:
              "Strip identifying fields before scoring and retain only rubric-relevant extracts.",
            owner: "Dana Whitfield",
            targetDate: offsetDate(30),
          },
          "Security and access control": {
            score: 3,
            riskDescription: "Prototype pulls resumes from the shared recruiting drive.",
            existingControls: "Read-only scoped service account; keys held in the shared vault.",
            proposedControls: "Separate the prototype's credentials from the production integration key.",
            owner: "Marcus Lee",
            targetDate: offsetDate(30),
          },
          "Accuracy and reliability": {
            score: 4,
            riskDescription:
              "Rubric scoring is inconsistent for non-linear career histories and non-US qualifications.",
            existingControls: "Manual comparison against coordinator shortlists on 40 historic applications.",
            proposedControls: "Define an accuracy acceptance threshold before any production use.",
            owner: "Dana Whitfield",
            targetDate: offsetDate(40),
          },
          "Bias and fairness": {
            score: 5,
            riskDescription:
              "Screening for employment is a consequential decision. Proxy signals such as school, employment gaps, or name-derived inferences could produce disparate impact across protected groups.",
            existingControls:
              "No production use; every ranking is compared against a human shortlist and discarded.",
            proposedControls:
              "Documented disparate-impact evaluation across available demographic proxies, reviewed by counsel, before any production decision. Consider abandoning ranking in favour of requirements checklisting.",
            evidenceNotes: "No fairness testing completed to date. This is the principal blocker.",
            owner: "Dana Whitfield",
            targetDate: offsetDate(-12),
          },
          "Transparency and explainability": {
            score: 4,
            riskDescription:
              "Applicants are not informed that an automated tool is used, and rankings have no usable explanation.",
            proposedControls:
              "Applicant notice and an explanation of factors considered, if the prototype proceeds.",
            owner: "Dana Whitfield",
            targetDate: offsetDate(55),
          },
          "Human oversight": {
            score: 3,
            riskDescription:
              "Coordinators may anchor on the ranking order even when told it is advisory.",
            existingControls: "Sandbox only; no ranking is used to reject an applicant.",
            proposedControls: "Blind comparison protocol so reviewers score before seeing the ranking.",
            owner: "Dana Whitfield",
            targetDate: offsetDate(40),
          },
          "Vendor/third-party risk": {
            score: 2,
            existingControls: "Zero-retention API configuration; commercial terms reviewed.",
          },
          "Legal/regulatory sensitivity": {
            score: 5,
            riskDescription:
              "Automated employment decision tools are subject to specific obligations in several jurisdictions, including notice, bias auditing, and record-keeping requirements.",
            existingControls: "Prototype held out of production pending legal review.",
            proposedControls:
              "Obtain qualified employment-law review of applicable jurisdictional requirements before deployment.",
            evidenceNotes: "External counsel engagement not yet scheduled.",
            owner: "Priya Raman",
            targetDate: offsetDate(-5),
          },
        },
        "Dana Whitfield",
      ),
      residualScore: 0,
      residualOverridden: false,
      residualJustification: "",
      treatment: "Mitigate",
      approvalStatus: "Pending Review",
      approver: "",
      decisionDate: "",
      conditions: "",
      reviewInterval: "Quarterly",
      lastReviewDate: offsetDate(-40),
      nextReviewDate: offsetDate(-8),
      notes:
        "Do not deploy. Fairness evaluation and employment-law review are both outstanding and both overdue. Recommend keeping the prototype in the sandbox or replacing ranking with a non-scoring requirements checklist.",
      linkedControlIds: [
        "GOV-02",
        "GOV-03",
        "PRI-01",
        "PRI-02",
        "SEC-03",
        "SEC-04",
        "HUM-02",
        "ACC-01",
        "ACC-03",
        "TRA-01",
        "TRA-03",
      ],
    }),

    finalize({
      name: "Accounts Payable Document Summarizer",
      vendor: "Microsoft 365 Copilot + Power Automate",
      owner: "Marcus Lee",
      department: "Finance",
      purpose:
        "Extract supplier, invoice number, amount, and due date from inbound invoices and pre-populate entries in the accounting system for review before posting.",
      deploymentType: "Internal",
      intendedUsers: "Accounts payable clerks and the finance manager (5 users)",
      peopleAffected:
        "Suppliers and their contact staff. Errors could delay payment or route funds incorrectly.",
      dataSensitivity: "Restricted",
      dataProfile: {
        dataCategories: [
          "Financial data",
          "Internal business information",
          "Customer data",
        ],
        leavesOrganization: true,
        vendorRetainsData: true,
        vendorMayTrainOnData: false,
        connectsToInternalSystems: true,
        enterprisePrivacySettingEnabled: true,
      },
      impactProfile: {
        influencesDecisionsAboutPeople: false,
        affectsProtectedDomains: false,
        customerFacing: false,
        canTakeAutonomousAction: true,
        humanReviewerBeforeDecisions: true,
        humanCanOverride: true,
      },
      categories: buildCategories(
        {
          "Privacy and data protection": {
            score: 4,
            riskDescription:
              "Invoices carry supplier bank account and routing details alongside named contacts, which is why the use case is classified Restricted.",
            existingControls: "Tenant data boundary; documents remain in the Microsoft 365 tenant.",
            proposedControls:
              "Restrict the document library to the AP team and remove standing access for the wider finance group.",
            owner: "Marcus Lee",
            targetDate: offsetDate(40),
          },
          "Security and access control": {
            score: 5,
            riskDescription:
              "The automation flow runs under a broadly permissioned account that can write to the accounting system.",
            existingControls: "MFA enforced; flow restricted to the finance site.",
            proposedControls:
              "Replace the shared account with a least-privilege service account limited to draft entries.",
            evidenceNotes: "Service account request raised with IT.",
            owner: "Marcus Lee",
            targetDate: offsetDate(-3),
          },
          "Accuracy and reliability": {
            score: 4,
            riskDescription:
              "Extraction errors on scanned or multi-page invoices have produced incorrect amounts and duplicate entries.",
            existingControls: "Clerk reviews every entry against the source document before posting.",
            proposedControls:
              "Confidence threshold that routes low-confidence extractions to manual entry, plus duplicate-invoice detection.",
            owner: "Marcus Lee",
            targetDate: offsetDate(25),
          },
          "Bias and fairness": {
            score: 1,
            existingControls: "No decisions about individuals are made by this system.",
          },
          "Transparency and explainability": {
            score: 3,
            riskDescription:
              "Extracted fields are not marked as AI-generated in the accounting record, so downstream reviewers cannot tell.",
            proposedControls: "Tag AI-populated entries and retain the extraction log with the record.",
            owner: "Marcus Lee",
            targetDate: offsetDate(35),
          },
          "Human oversight": {
            score: 4,
            riskDescription:
              "The flow writes to the accounting system on its own, and volume pressure at month-end encourages rapid approval without full comparison against the source document.",
            existingControls: "Two-person approval above a payment threshold; nothing pays automatically.",
            proposedControls: "Month-end sampling by the finance manager.",
            owner: "Marcus Lee",
            targetDate: offsetDate(35),
          },
          "Vendor/third-party risk": {
            score: 2,
            existingControls: "Existing enterprise agreement; data stays within the tenant boundary.",
          },
          "Legal/regulatory sensitivity": {
            score: 4,
            riskDescription:
              "Financial record accuracy, retention and audit-trail expectations apply to posted entries, and payment-detail errors carry fraud exposure.",
            existingControls: "Source documents retained; approvals logged in the accounting system.",
          },
        },
        "Marcus Lee",
      ),
      residualScore: 0,
      residualOverridden: false,
      residualJustification: "",
      treatment: "Mitigate",
      approvalStatus: "Approved with Conditions",
      approver: "Priya Raman",
      decisionDate: offsetDate(-60),
      conditions:
        "1) Least-privilege service account replaces the shared account (overdue). 2) Confidence threshold and duplicate detection implemented. 3) Nothing may be paid without human approval.",
      reviewInterval: "Quarterly",
      lastReviewDate: offsetDate(-60),
      nextReviewDate: offsetDate(-2),
      notes:
        "Remediation is behind schedule: the service account change is past its target date and the quarterly review is overdue.",
      linkedControlIds: [
        "GOV-02",
        "GOV-03",
        "SEC-01",
        "SEC-03",
        "SEC-04",
        "HUM-01",
        "HUM-02",
        "HUM-03",
        "ACC-01",
        "ACC-02",
        "TRA-02",
        "MON-02",
      ],
    }),

    finalize({
      name: "Public Website FAQ Chatbot",
      vendor: "Intercom Fin",
      owner: "Sofia Marchetti",
      department: "Marketing",
      purpose:
        "Answer common questions about services, coverage areas, and delivery timelines on the public website, and hand off to a live agent when it cannot answer.",
      deploymentType: "Customer-facing",
      intendedUsers: "Website visitors and prospective customers",
      peopleAffected:
        "Members of the public, including prospective customers who may share contact details in chat.",
      dataSensitivity: "Internal",
      dataProfile: {
        dataCategories: ["Public information", "Customer data"],
        leavesOrganization: true,
        vendorRetainsData: true,
        vendorMayTrainOnData: false,
        connectsToInternalSystems: false,
        enterprisePrivacySettingEnabled: true,
      },
      impactProfile: {
        influencesDecisionsAboutPeople: false,
        affectsProtectedDomains: false,
        customerFacing: true,
        canTakeAutonomousAction: true,
        humanReviewerBeforeDecisions: false,
        humanCanOverride: true,
      },
      categories: buildCategories(
        {
          "Privacy and data protection": {
            score: 3,
            riskDescription:
              "Visitors sometimes paste order numbers, addresses, and phone numbers into the chat window.",
            existingControls:
              "Chat notice discourages sharing sensitive details; transcripts retained 90 days.",
            proposedControls: "Add a pre-chat privacy notice linking to the privacy policy.",
            owner: "Sofia Marchetti",
            targetDate: offsetDate(50),
          },
          "Security and access control": {
            score: 2,
            existingControls: "No connection to internal systems; admin console restricted to two staff.",
          },
          "Accuracy and reliability": {
            score: 4,
            riskDescription:
              "The bot answers unprompted and has previously stated a coverage area we do not serve.",
            existingControls:
              "Answers restricted to the curated help-centre content; fallback to human handoff.",
            proposedControls:
              "Weekly review of unanswered and low-confidence conversations; content corrections logged.",
            owner: "Sofia Marchetti",
            targetDate: offsetDate(18),
          },
          "Bias and fairness": {
            score: 2,
            riskDescription: "Response quality may degrade for non-English phrasing.",
            existingControls: "Handoff to a human agent when confidence is low.",
          },
          "Transparency and explainability": {
            score: 2,
            existingControls:
              "The widget identifies itself as an automated assistant and offers a live-agent option in every conversation.",
          },
          "Human oversight": {
            score: 4,
            riskDescription:
              "The bot replies to the public without prior human review of each response.",
            existingControls:
              "Curated answer set, confidence-based handoff, and an immediate disable switch held by the owner.",
            proposedControls: "Daily transcript sampling during the first hour of each business day.",
            owner: "Sofia Marchetti",
            targetDate: offsetDate(18),
          },
          "Vendor/third-party risk": {
            score: 3,
            riskDescription: "Vendor retains transcripts and may change the underlying model.",
            existingControls: "Terms reviewed; training on our content disabled.",
          },
          "Legal/regulatory sensitivity": {
            score: 3,
            riskDescription:
              "Statements about pricing, service coverage, or timelines could be read as commitments.",
            existingControls:
              "Answers limited to published content; site terms state that quotes are confirmed by a person.",
          },
        },
        "Sofia Marchetti",
      ),
      residualScore: 48,
      residualOverridden: true,
      residualJustification:
        "Answer scope is restricted to curated published content, no internal systems are connected, and a low-confidence handoff plus an immediate disable switch limit the impact of an incorrect answer. Residual stays Moderate because the bot still replies to the public without per-response review.",
      treatment: "Mitigate",
      approvalStatus: "Approved with Conditions",
      approver: "Priya Raman",
      decisionDate: offsetDate(-30),
      conditions:
        "1) Answer scope stays limited to published help-centre content. 2) Weekly conversation review established within 30 days. 3) Any expansion to account-specific answers requires reassessment.",
      reviewInterval: "Semiannual",
      lastReviewDate: offsetDate(-30),
      nextReviewDate: offsetDate(152),
      notes:
        "Only public-facing AI system. Escalation path to a live agent tested at launch and again after the last content update.",
      linkedControlIds: [
        "GOV-02",
        "GOV-03",
        "PRI-04",
        "HUM-03",
        "ACC-01",
        "ACC-02",
        "TRA-01",
        "TRA-03",
        "VEN-01",
        "VEN-03",
        "MON-01",
      ],
    }),
  ];
}

function seedRisks(systems: AISystem[]): RiskEntry[] {
  const [marketing, support, resume, ap, chatbot] = systems;
  const base = (n: number) => `R-${String(n).padStart(3, "0")}`;
  const mk = (
    n: number,
    r: Omit<RiskEntry, "id" | "riskId" | "createdAt" | "updatedAt">,
  ): RiskEntry => ({
    ...r,
    id: uid("risk"),
    riskId: base(n),
    createdAt: nowISO(),
    updatedAt: nowISO(),
  });

  return [
    mk(1, {
      systemId: support.id,
      category: "Privacy and data protection",
      description:
        "Customers paste payment card references into support tickets, which are then sent to the AI drafting assistant without redaction.",
      inherentLikelihood: 4,
      inherentImpact: 4,
      residualLikelihood: 3,
      residualImpact: 3,
      treatment: "Mitigate",
      owner: "Marcus Lee",
      dueDate: offsetDate(45),
      status: "In Progress",
      notes:
        "Redaction rule specification drafted; vendor confirmed pattern-based masking is available on our tier.",
      linkedControlIds: ["PRI-01", "PRI-02"],
    }),
    mk(2, {
      systemId: support.id,
      category: "Accuracy and reliability",
      description:
        "Suggested replies have quoted superseded refund windows from outdated help-centre articles.",
      inherentLikelihood: 4,
      inherentImpact: 3,
      residualLikelihood: 2,
      residualImpact: 3,
      treatment: "Mitigate",
      owner: "Alicia Gomez",
      dueDate: offsetDate(20),
      status: "In Progress",
      notes: "Help-centre cleanup completed; monthly output sampling starts next cycle.",
      linkedControlIds: ["ACC-01", "ACC-02"],
    }),
    mk(3, {
      systemId: support.id,
      category: "Transparency and explainability",
      description:
        "Customers are not told when a reply was drafted with AI assistance; no disclosure position has been agreed.",
      inherentLikelihood: 3,
      inherentImpact: 3,
      residualLikelihood: 3,
      residualImpact: 2,
      treatment: "Mitigate",
      owner: "Sofia Marchetti",
      dueDate: offsetDate(60),
      status: "Open",
      notes: "Leadership decision required; drafts of two disclosure options prepared.",
      linkedControlIds: ["TRA-01", "TRA-03"],
    }),
    mk(4, {
      systemId: resume.id,
      category: "Bias and fairness",
      description:
        "Resume ranking may produce disparate impact across protected groups through proxy signals such as employment gaps, school, or name-derived inference. No fairness testing has been performed.",
      inherentLikelihood: 4,
      inherentImpact: 5,
      residualLikelihood: 4,
      residualImpact: 5,
      treatment: "Mitigate",
      owner: "Dana Whitfield",
      dueDate: offsetDate(-12),
      status: "Open",
      notes:
        "Blocking issue. Prototype must remain out of production until a documented evaluation is complete and reviewed.",
      linkedControlIds: ["ACC-03", "HUM-02"],
    }),
    mk(5, {
      systemId: resume.id,
      category: "Legal/regulatory sensitivity",
      description:
        "Automated employment decision tools carry jurisdiction-specific notice, bias-audit, and record-keeping obligations that have not been assessed.",
      inherentLikelihood: 4,
      inherentImpact: 5,
      residualLikelihood: 4,
      residualImpact: 5,
      treatment: "Avoid",
      owner: "Priya Raman",
      dueDate: offsetDate(-5),
      status: "Open",
      notes: "Employment-law review not yet scheduled. Recommend holding the prototype in the sandbox.",
      linkedControlIds: ["GOV-03", "TRA-01"],
    }),
    mk(6, {
      systemId: ap.id,
      category: "Security and access control",
      description:
        "The invoice automation flow runs under a broadly permissioned account that can write directly to the accounting system.",
      inherentLikelihood: 3,
      inherentImpact: 5,
      residualLikelihood: 3,
      residualImpact: 4,
      treatment: "Mitigate",
      owner: "Marcus Lee",
      dueDate: offsetDate(-3),
      status: "In Progress",
      notes: "Least-privilege service account requested from IT; overdue by a few days.",
      linkedControlIds: ["SEC-01", "SEC-04"],
    }),
    mk(7, {
      systemId: ap.id,
      category: "Accuracy and reliability",
      description:
        "Extraction errors on scanned and multi-page invoices have produced incorrect amounts and duplicate entries.",
      inherentLikelihood: 4,
      inherentImpact: 4,
      residualLikelihood: 3,
      residualImpact: 3,
      treatment: "Mitigate",
      owner: "Marcus Lee",
      dueDate: offsetDate(25),
      status: "In Progress",
      notes: "Confidence threshold and duplicate detection scoped with the systems integrator.",
      linkedControlIds: ["ACC-01", "ACC-02", "HUM-01"],
    }),
    mk(8, {
      systemId: chatbot.id,
      category: "Accuracy and reliability",
      description:
        "The public chatbot stated a service coverage area we do not serve, creating a potential customer expectation.",
      inherentLikelihood: 3,
      inherentImpact: 4,
      residualLikelihood: 2,
      residualImpact: 3,
      treatment: "Mitigate",
      owner: "Sofia Marchetti",
      dueDate: offsetDate(18),
      status: "In Progress",
      notes: "Coverage content corrected. Weekly low-confidence conversation review being established.",
      linkedControlIds: ["ACC-01", "ACC-02", "TRA-03"],
    }),
    mk(9, {
      systemId: chatbot.id,
      category: "Human oversight",
      description:
        "The chatbot replies to the public without human review of individual responses.",
      inherentLikelihood: 4,
      inherentImpact: 3,
      residualLikelihood: 3,
      residualImpact: 2,
      treatment: "Accept",
      owner: "Sofia Marchetti",
      dueDate: offsetDate(90),
      status: "Accepted",
      notes:
        "Accepted on the basis of curated answer scope, confidence handoff, and an immediate disable switch. Revisit if scope expands to account-specific answers.",
      linkedControlIds: ["HUM-03", "TRA-01"],
    }),
    mk(10, {
      systemId: marketing.id,
      category: "Vendor/third-party risk",
      description:
        "Vendor retains conversation history under the current plan; retention period is not documented in our records.",
      inherentLikelihood: 3,
      inherentImpact: 2,
      residualLikelihood: 2,
      residualImpact: 2,
      treatment: "Mitigate",
      owner: "Dana Whitfield",
      dueDate: offsetDate(70),
      status: "Open",
      notes: "Retention matrix in progress across all AI vendors.",
      linkedControlIds: ["PRI-04", "VEN-01"],
    }),
    mk(11, {
      systemId: null,
      category: "Privacy and data protection",
      description:
        "Shadow AI: staff may use unapproved personal AI accounts for work involving Confidential information. No detection capability exists today.",
      inherentLikelihood: 4,
      inherentImpact: 4,
      residualLikelihood: 3,
      residualImpact: 4,
      treatment: "Mitigate",
      owner: "Marcus Lee",
      dueDate: offsetDate(80),
      status: "Open",
      notes:
        "Considering network-level visibility of AI endpoints alongside the planned training module.",
      linkedControlIds: ["GOV-01", "GOV-04", "PRI-01", "MON-04"],
    }),
    mk(12, {
      systemId: null,
      category: "Human oversight",
      description:
        "No formal AI incident triage SLA or escalation path exists once a report is received.",
      inherentLikelihood: 3,
      inherentImpact: 3,
      residualLikelihood: 2,
      residualImpact: 3,
      treatment: "Mitigate",
      owner: "Priya Raman",
      dueDate: offsetDate(35),
      status: "In Progress",
      notes: "Reporting inbox is live; severity matrix drafted in the incident procedure template.",
      linkedControlIds: ["MON-01", "MON-02"],
    }),
  ];
}

function seedActivity(systems: AISystem[]): ActivityEntry[] {
  const [marketing, support, resume, ap, chatbot] = systems;
  const at = (days: number, hours = 9) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hours, 0, 0, 0);
    return d.toISOString();
  };
  const entries: Omit<ActivityEntry, "id">[] = [
    {
      timestamp: at(-1, 16),
      action: "Risk updated",
      entity: "R-006 · Accounts Payable Document Summarizer",
      detail: "Least-privilege service account request escalated to IT; item is now overdue.",
    },
    {
      timestamp: at(-2, 11),
      action: "Review overdue",
      entity: ap.name,
      detail: "Quarterly review passed its due date without being completed.",
    },
    {
      timestamp: at(-4, 15),
      action: "Assessment updated",
      entity: resume.name,
      detail: "Bias and fairness rating raised to 5 of 5 after review of the historic comparison set.",
    },
    {
      timestamp: at(-6, 10),
      action: "Risk added",
      entity: "R-011 · Organization-wide",
      detail: "Shadow AI use recorded as an organization-level risk with no current detection capability.",
    },
    {
      timestamp: at(-9, 14),
      action: "Control updated",
      entity: "ACC-02 · Sample and review AI output on an ongoing basis",
      detail: "Status set to Planned with a monthly 20-item sampling plan.",
    },
    {
      timestamp: at(-14, 9),
      action: "Approved with conditions",
      entity: chatbot.name,
      detail: "Approved by Priya Raman with three conditions covering answer scope and weekly review.",
    },
    {
      timestamp: at(-21, 13),
      action: "Assessment completed",
      entity: support.name,
      detail: "Residual risk adjusted to 42 (Moderate) with documented justification.",
    },
    {
      timestamp: at(-30, 10),
      action: "Policy updated",
      entity: "AI Acceptable Use Policy",
      detail: "Data handling section aligned with the Generative AI Data Handling Standard.",
    },
    {
      timestamp: at(-45, 12),
      action: "System added",
      entity: resume.name,
      detail: "Prototype registered in the inventory and placed in Pending Review.",
    },
    {
      timestamp: at(-60, 11),
      action: "Approved",
      entity: marketing.name,
      detail: "Annual review completed; approval maintained with no conditions.",
    },
  ];
  return entries.map((e) => ({ ...e, id: uid("act") }));
}

/** Build the complete demo dataset. */
export function buildSeedData(): AppData {
  const systems = seedSystems();
  return {
    version: DATA_VERSION,
    settings: DEFAULT_SETTINGS,
    systems,
    risks: seedRisks(systems),
    controls: SEED_CONTROLS.map((c) => ({ ...c })),
    policies: SEED_POLICIES.map((p) => ({ ...p, lastUpdated: nowISO() })),
    activity: seedActivity(systems),
  };
}

export function emptyData(settings?: Settings): AppData {
  return {
    version: DATA_VERSION,
    settings: settings ?? { ...DEFAULT_SETTINGS, organizationName: "Your Organization" },
    systems: [],
    risks: [],
    controls: SEED_CONTROLS.map((c) => ({
      ...c,
      status: "Not Implemented",
      evidenceNotes: "",
      owner: "",
    })),
    policies: SEED_POLICIES.map((p) => ({ ...p, lastUpdated: nowISO() })),
    activity: [],
  };
}
