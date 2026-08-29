import { Control } from "./types";

/**
 * Practical control catalogue for small and midsize businesses.
 * Statuses reflect a plausible mid-maturity organization so the demo has signal.
 */
export const SEED_CONTROLS: Control[] = [
  {
    id: "GOV-01",
    name: "Maintain an approved AI systems inventory",
    description:
      "Keep a current record of every AI tool, assistant, and automation in use, including shadow tools discovered during reviews. The inventory is the source of truth for approvals and reviews.",
    category: "Governance",
    applicability: "All AI use cases",
    status: "Implemented",
    evidenceNotes: "Inventory maintained in this application and reviewed at the monthly ops meeting.",
    owner: "Priya Raman",
  },
  {
    id: "GOV-02",
    name: "Assign a business owner to each AI use case",
    description:
      "Every AI system has a named accountable owner responsible for its purpose, risk decisions, controls, and review cadence.",
    category: "Governance",
    applicability: "All AI use cases",
    status: "Implemented",
    evidenceNotes: "Owner field is mandatory on every inventory record.",
    owner: "Priya Raman",
  },
  {
    id: "GOV-03",
    name: "Require documented approval before production use",
    description:
      "No AI use case moves to production until it has a recorded approval decision, approver name, and decision date.",
    category: "Governance",
    applicability: "All AI use cases",
    status: "Partially Implemented",
    evidenceNotes: "Applied consistently to new requests; two legacy tools are still being back-documented.",
    owner: "Priya Raman",
  },
  {
    id: "GOV-04",
    name: "Publish an AI acceptable use policy",
    description:
      "Maintain and communicate a policy that states which tools are approved, what data may be used, and what is prohibited.",
    category: "Governance",
    applicability: "All employees and contractors",
    status: "Implemented",
    evidenceNotes: "Policy published in the employee handbook; acknowledgement tracked in HR system.",
    owner: "Dana Whitfield",
  },
  {
    id: "GOV-05",
    name: "Reassess after material change",
    description:
      "Trigger a fresh assessment when the data, model, vendor, integration, or purpose of an AI use case changes materially.",
    category: "Governance",
    applicability: "All AI use cases",
    status: "Planned",
    evidenceNotes: "Change trigger to be added to the vendor change-notification workflow.",
    owner: "Priya Raman",
  },
  {
    id: "PRI-01",
    name: "Prohibit sensitive data in unapproved AI tools",
    description:
      "Restricted data — health, credentials, payment data, and identified customer records — may not be entered into AI tools that have not been approved for that classification.",
    category: "Privacy",
    applicability: "Confidential and Restricted data",
    status: "Partially Implemented",
    evidenceNotes: "Policy in force; automated DLP detection for AI endpoints not yet in place.",
    owner: "Dana Whitfield",
  },
  {
    id: "PRI-02",
    name: "Minimize data shared with AI systems",
    description:
      "Share only the fields needed for the task. Redact or tokenize direct identifiers where the task does not require them.",
    category: "Privacy",
    applicability: "Use cases processing customer or employee data",
    status: "Partially Implemented",
    evidenceNotes: "Redaction guidance issued to the support team; adherence spot-checked quarterly.",
    owner: "Marcus Lee",
  },
  {
    id: "PRI-03",
    name: "Disable vendor training on organizational data",
    description:
      "Enable enterprise or privacy settings that exclude prompts and outputs from vendor model training, and confirm the setting in writing.",
    category: "Privacy",
    applicability: "All third-party AI services",
    status: "Implemented",
    evidenceNotes: "Workspace settings screenshots stored in the vendor folder; re-verified each renewal.",
    owner: "Marcus Lee",
  },
  {
    id: "PRI-04",
    name: "Define retention limits for AI prompts and outputs",
    description:
      "Set and document how long prompts, outputs, and logs are retained by the vendor and internally, and delete beyond that period.",
    category: "Privacy",
    applicability: "All AI use cases retaining content",
    status: "Planned",
    evidenceNotes: "Retention matrix drafted; awaiting confirmation of two vendor default periods.",
    owner: "Dana Whitfield",
  },
  {
    id: "SEC-01",
    name: "Apply role-based access control and least privilege",
    description:
      "Grant AI tool access by role, remove access on role change or departure, and review entitlements periodically.",
    category: "Security",
    applicability: "All AI use cases",
    status: "Implemented",
    evidenceNotes: "Access provisioned through IT ticketing; quarterly entitlement review completed.",
    owner: "Marcus Lee",
  },
  {
    id: "SEC-02",
    name: "Use SSO and multi-factor authentication",
    description:
      "Where the vendor supports it, require single sign-on and MFA so AI tool access follows the same identity lifecycle as other systems.",
    category: "Security",
    applicability: "All third-party AI services",
    status: "Partially Implemented",
    evidenceNotes: "SSO enabled for three of five vendors; two remain on password plus MFA.",
    owner: "Marcus Lee",
  },
  {
    id: "SEC-03",
    name: "Protect API keys and service credentials",
    description:
      "Store AI service credentials in a secrets manager, rotate them on a schedule, and never place them in prompts, spreadsheets, or shared documents.",
    category: "Security",
    applicability: "Integrations and automations",
    status: "Implemented",
    evidenceNotes: "Keys held in the password manager's shared engineering vault; rotation every 180 days.",
    owner: "Marcus Lee",
  },
  {
    id: "SEC-04",
    name: "Restrict AI agent permissions on connected systems",
    description:
      "Scope integrations to the minimum objects and actions required, prefer read-only access, and separate test from production credentials.",
    category: "Security",
    applicability: "Use cases connected to internal systems",
    status: "Planned",
    evidenceNotes: "Scoped service account planned for the accounts payable summarizer.",
    owner: "Marcus Lee",
  },
  {
    id: "HUM-01",
    name: "Require human approval before high-impact external actions",
    description:
      "Any action that sends communication to a customer, moves money, or changes a record of consequence requires explicit human confirmation.",
    category: "Human oversight",
    applicability: "Customer-facing and automated-action use cases",
    status: "Implemented",
    evidenceNotes: "Support drafting assistant operates in draft-only mode; no auto-send is configured.",
    owner: "Alicia Gomez",
  },
  {
    id: "HUM-02",
    name: "Document who reviews AI output and how",
    description:
      "Record the reviewer role, what they check, and what they do when output is wrong, so oversight is a defined task rather than an assumption.",
    category: "Human oversight",
    applicability: "Use cases influencing decisions about people",
    status: "Partially Implemented",
    evidenceNotes: "Documented for support and AP; not yet documented for the resume screening prototype.",
    owner: "Alicia Gomez",
  },
  {
    id: "HUM-03",
    name: "Provide an override and stop mechanism",
    description:
      "Ensure a person can correct, override, or disable the system quickly, and that staff know how to invoke it.",
    category: "Human oversight",
    applicability: "All AI use cases",
    status: "Implemented",
    evidenceNotes: "Owners hold admin rights to disable each tool; runbook stored on the ops wiki.",
    owner: "Marcus Lee",
  },
  {
    id: "ACC-01",
    name: "Test representative outputs before deployment",
    description:
      "Run a documented sample of realistic inputs before go-live and record accuracy, failure modes, and acceptance criteria.",
    category: "Accuracy and quality",
    applicability: "All AI use cases",
    status: "Partially Implemented",
    evidenceNotes: "Pre-launch test set of 50 tickets completed for the support assistant.",
    owner: "Alicia Gomez",
  },
  {
    id: "ACC-02",
    name: "Sample and review AI output on an ongoing basis",
    description:
      "Periodically review a sample of production output for accuracy and appropriateness, and track defects to closure.",
    category: "Accuracy and quality",
    applicability: "Production AI use cases",
    status: "Planned",
    evidenceNotes: "Monthly 20-item sampling plan drafted for support and AP use cases.",
    owner: "Alicia Gomez",
  },
  {
    id: "ACC-03",
    name: "Evaluate outcomes for disparate impact",
    description:
      "For systems that influence decisions about people, test whether outcomes differ across groups and document the analysis and response.",
    category: "Accuracy and quality",
    applicability: "Employment, credit, housing, education and access decisions",
    status: "Not Implemented",
    evidenceNotes: "Required before the resume screening prototype can leave the sandbox.",
    owner: "Dana Whitfield",
  },
  {
    id: "TRA-01",
    name: "Disclose AI interaction to customers",
    description:
      "Tell people clearly when they are interacting with an AI system and how to reach a human.",
    category: "Transparency",
    applicability: "Customer-facing use cases",
    status: "Implemented",
    evidenceNotes: "Website chatbot displays an AI disclosure and a live-agent handoff link.",
    owner: "Sofia Marchetti",
  },
  {
    id: "TRA-02",
    name: "Maintain audit logs for material AI-supported decisions",
    description:
      "Retain a record of the input, output, reviewer, and final decision for AI-supported decisions of consequence.",
    category: "Transparency",
    applicability: "Decision-support use cases",
    status: "Partially Implemented",
    evidenceNotes: "Ticket system retains drafts and edits; AP tool logging still being configured.",
    owner: "Marcus Lee",
  },
  {
    id: "TRA-03",
    name: "Document the system's purpose and limitations for users",
    description:
      "Give users a short written description of what the system is for, what it is not for, and known failure modes.",
    category: "Transparency",
    applicability: "All AI use cases",
    status: "Partially Implemented",
    evidenceNotes: "One-page usage notes exist for three of five systems.",
    owner: "Sofia Marchetti",
  },
  {
    id: "VEN-01",
    name: "Review vendor terms before adoption",
    description:
      "Check retention, training use, confidentiality, security posture, subprocessors, and incident-notification commitments before approving a vendor.",
    category: "Vendor management",
    applicability: "All third-party AI services",
    status: "Implemented",
    evidenceNotes: "Vendor review checklist completed and filed for each active vendor.",
    owner: "Dana Whitfield",
  },
  {
    id: "VEN-02",
    name: "Track vendor security documentation",
    description:
      "Collect available assurance evidence such as SOC 2, ISO 27001, penetration-test summaries, or a completed security questionnaire.",
    category: "Vendor management",
    applicability: "Vendors processing Confidential or Restricted data",
    status: "Partially Implemented",
    evidenceNotes: "Reports on file for three vendors; one questionnaire outstanding.",
    owner: "Dana Whitfield",
  },
  {
    id: "VEN-03",
    name: "Monitor vendor model and policy changes",
    description:
      "Subscribe to vendor change notices and reassess when models, defaults, data handling, or subprocessors change.",
    category: "Vendor management",
    applicability: "All third-party AI services",
    status: "Planned",
    evidenceNotes: "Change-notice mailbox created; reassessment trigger not yet formalized.",
    owner: "Priya Raman",
  },
  {
    id: "MON-01",
    name: "Establish a process to report AI incidents and harmful outputs",
    description:
      "Give staff a clear, low-friction channel to report inaccurate, harmful, biased, or privacy-affecting AI output, with defined triage and timelines.",
    category: "Monitoring and incident response",
    applicability: "All employees",
    status: "Partially Implemented",
    evidenceNotes: "Reporting inbox live; triage SLA and escalation path still being finalized.",
    owner: "Priya Raman",
  },
  {
    id: "MON-02",
    name: "Track remediation actions to closure",
    description:
      "Record each identified risk with an owner and a due date, and review open items on a recurring cadence.",
    category: "Monitoring and incident response",
    applicability: "All AI use cases",
    status: "Implemented",
    evidenceNotes: "Risk register reviewed at the monthly governance meeting.",
    owner: "Priya Raman",
  },
  {
    id: "MON-03",
    name: "Schedule and complete periodic reviews",
    description:
      "Review each AI use case at a cadence set by its risk level, and record the outcome and the next review date.",
    category: "Monitoring and incident response",
    applicability: "All AI use cases",
    status: "Partially Implemented",
    evidenceNotes: "Cadence set for all systems; one review is overdue.",
    owner: "Priya Raman",
  },
  {
    id: "MON-04",
    name: "Provide employee AI-use training",
    description:
      "Train staff on approved tools, data handling rules, verification expectations, and how to report problems. Refresh at least annually.",
    category: "Monitoring and incident response",
    applicability: "All employees using AI tools",
    status: "Planned",
    evidenceNotes: "30-minute training module scheduled for next quarter's all-hands.",
    owner: "Dana Whitfield",
  },
];
