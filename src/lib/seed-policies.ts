import { Policy } from "./types";

export const POLICY_DISCLAIMER =
  "TEMPLATE — NOT LEGAL ADVICE. This document is an editable starting point for internal operational governance. It has not been reviewed by counsel, does not certify compliance with any law, regulation, standard, or contract, and should be adapted to your organization and reviewed by a qualified professional before adoption.";

/** Default policy templates. `{{ORG}}` is replaced with the configured organization name. */
export const SEED_POLICIES: Omit<Policy, "lastUpdated">[] = [
  {
    id: "POL-01",
    title: "AI Acceptable Use Policy",
    summary:
      "Defines which AI tools employees may use, what information may be shared, and what is prohibited.",
    owner: "",
    isCustomized: false,
    content: `# AI Acceptable Use Policy

**Organization:** {{ORG}}
**Status:** Template — adapt before adoption
**Review cadence:** Annual

## 1. Purpose
This policy sets out how personnel at {{ORG}} may use artificial intelligence tools, including generative AI assistants, embedded AI features, and AI-enabled automations, so that these tools support the business without creating unmanaged privacy, security, accuracy, or legal exposure.

## 2. Scope
This policy applies to all employees, contractors, interns, and third parties who use AI tools for {{ORG}} business, on any device, whether the tool is paid, free, personal, or embedded in another product.

## 3. Approved tools
1. Only AI tools recorded in the AI systems inventory with an approval status of Approved or Approved with Conditions may be used for business work.
2. Requests for new tools are submitted through the AI Use Case Approval Procedure.
3. Trials and pilots require the same approval as production use when real business data is involved.

## 4. Data handling rules
1. Do not enter Restricted information — credentials, payment card data, health information, government identifiers, or material non-public information — into any AI tool unless the tool is explicitly approved for that classification.
2. Share the minimum information needed for the task. Remove names and direct identifiers where the task does not need them.
3. Do not upload complete customer databases, exports, or source code repositories without approval.
4. Confirm that vendor settings excluding organizational data from model training are enabled before using a tool with non-public data.

## 5. Verification and accountability
1. The person who uses AI output is responsible for it. Verify facts, figures, citations, code, and legal or financial statements before relying on or sending them.
2. Do not present AI output as independent professional advice.
3. Where output informs a decision about a person, a qualified reviewer must review it before the decision takes effect.

## 6. Prohibited uses
1. Making final decisions about employment, discipline, credit, housing, insurance, healthcare, or access to services without qualified human review.
2. Generating content intended to deceive, impersonate a real person, or misrepresent AI output as human-authored where disclosure is expected.
3. Circumventing security controls, extracting another organization's confidential data, or bypassing tool safety features.
4. Using unapproved personal AI accounts for work involving Confidential or Restricted data.

## 7. Reporting
Report inaccurate, biased, harmful, or privacy-affecting AI output through the AI Incident Reporting Procedure as soon as it is identified.

## 8. Enforcement
Failure to follow this policy may result in removal of tool access and disciplinary action consistent with {{ORG}} policy.

## 9. Review
The policy owner reviews this policy at least annually and after any material change to tooling, regulation, or business use.`,
  },
  {
    id: "POL-02",
    title: "AI Use Case Approval Procedure",
    summary:
      "Step-by-step intake, assessment, decision, and review process for new AI use cases.",
    owner: "",
    isCustomized: false,
    content: `# AI Use Case Approval Procedure

**Organization:** {{ORG}}
**Status:** Template — adapt before adoption

## 1. Purpose
To provide a consistent, proportionate process for reviewing and approving AI use cases before they are used for {{ORG}} business.

## 2. Roles
- **Requester** — proposes the use case and supplies business context.
- **Business owner** — accountable for the use case, its risk decisions, and its reviews.
- **Reviewer** — assesses privacy, security, accuracy, fairness, transparency, oversight, vendor, and legal sensitivity.
- **Approver** — records the final decision. For High and Critical use cases this is a senior leader.

## 3. Steps
### Step 1 — Intake (Govern)
The requester submits the use case name, vendor, owner, department, business purpose, intended users, and the people affected.

### Step 2 — Map
Document data categories processed, whether information leaves the organization, vendor retention and training use, internal integrations, and whether enterprise privacy settings are enabled. Record the deployment type and the populations affected.

### Step 3 — Measure
Rate the eight risk categories from 1 to 5 and describe the risk, existing controls, proposed controls, and evidence for each. Record an owner and a target date for every proposed control.

### Step 4 — Manage
Select a risk treatment, assign controls, record remediation actions with owners and due dates, and set the review cadence based on risk level.

### Step 5 — Decision
Record the approval decision, approver name, and decision date. Approved with Conditions requires the conditions to be written down with owners and dates.

## 4. Decision criteria
| Risk level | Approver | Review cadence | Notes |
| --- | --- | --- | --- |
| Low | Business owner | Annual | Standard controls apply |
| Moderate | Department head | Every 6 months | Conditions recorded where relevant |
| High | Senior leadership | Quarterly | Requires documented oversight and testing |
| Critical | Senior leadership | Monthly | Do not deploy until reduced, or accept explicitly and in writing |

## 5. Reassessment triggers
A use case is reassessed when the model, vendor, data categories, integrations, user population, or business purpose changes materially, after a significant incident, or when the scheduled review falls due.

## 6. Records
The inventory record, assessment, decision, conditions, and review history are retained as the record of governance for each use case.`,
  },
  {
    id: "POL-03",
    title: "Generative AI Data Handling Standard",
    summary:
      "Classification-based rules for what information may be placed into generative AI tools.",
    owner: "",
    isCustomized: false,
    content: `# Generative AI Data Handling Standard

**Organization:** {{ORG}}
**Status:** Template — adapt before adoption

## 1. Purpose
To define, by data classification, what personnel may place into generative AI tools and under what conditions.

## 2. Classification rules
| Classification | Examples | Permitted in approved AI tools | Conditions |
| --- | --- | --- | --- |
| Public | Published marketing copy, public web content | Yes | None beyond acceptable use |
| Internal | Internal process notes, non-sensitive drafts | Yes | Approved tools only |
| Confidential | Customer records, contracts, non-public financials | Conditional | Enterprise settings on, training use disabled, minimum necessary data, owner approval |
| Restricted | Credentials, payment data, health data, government identifiers | No | Prohibited unless explicitly approved for that classification with documented controls |

## 3. Minimization
Provide only the fields the task requires. Replace direct identifiers with role descriptions or placeholders where the task does not depend on identity.

## 4. Vendor configuration requirements
1. Enterprise or workspace privacy settings must be enabled before Confidential data is used.
2. Training on organizational content must be disabled and the setting evidenced.
3. Retention periods must be documented in the inventory record.
4. Where the vendor supports it, access must use single sign-on with multi-factor authentication.

## 5. Outputs
1. Treat AI output at the same classification as its most sensitive input.
2. Store outputs containing Confidential data in approved systems only, not in personal drives or chat histories outside approved tools.
3. Verify factual claims, figures, and citations before external use.

## 6. Integrations
Connections to internal systems, files, APIs, or CRMs require a scoped service account, least-privilege permissions, and a documented owner.

## 7. Exceptions
Exceptions require written approval from the policy owner, a documented compensating control, and an expiry date.`,
  },
  {
    id: "POL-04",
    title: "AI Incident Reporting Procedure",
    summary:
      "How to report, triage, and resolve harmful, inaccurate, or privacy-affecting AI output.",
    owner: "",
    isCustomized: false,
    content: `# AI Incident Reporting Procedure

**Organization:** {{ORG}}
**Status:** Template — adapt before adoption

## 1. Purpose
To ensure problems caused or amplified by AI systems are reported quickly, triaged consistently, and resolved with a record of what happened.

## 2. What to report
- Materially inaccurate output that reached a customer, regulator, or decision of consequence.
- Exposure of Confidential or Restricted information to an AI tool or through AI output.
- Biased, discriminatory, harassing, or otherwise harmful output.
- An automated action taken in error, such as an unintended message, record change, or transaction.
- Suspected prompt injection, data poisoning, account compromise, or unexpected vendor behavior.

## 3. How to report
Report to the AI incident channel with: what happened, when, the system involved, what data was affected, who was affected, and any action already taken. Report promptly even if details are incomplete; do not attempt to conceal or resolve a material incident alone.

## 4. Triage severity
| Severity | Description | Initial response target |
| --- | --- | --- |
| S1 | Confirmed exposure of Restricted data, or harm to an individual or customer | Same business day |
| S2 | Materially incorrect output that reached an external party | 2 business days |
| S3 | Internal-only error with limited impact | 5 business days |
| S4 | Near miss or quality observation | Next review cycle |

## 5. Response steps
1. Contain — pause or restrict the system where necessary.
2. Assess — determine scope, data affected, and individuals affected.
3. Notify — inform the business owner, leadership, and, where applicable, customers and regulators. Legal or privacy counsel determines external notification obligations.
4. Correct — remediate the output, records, or configuration.
5. Learn — record root cause, add or strengthen controls, and update the risk register and the affected assessment.

## 6. Records
Incidents, decisions, and remediation actions are recorded and reviewed at the governance meeting. Repeat incidents trigger reassessment of the use case.`,
  },
  {
    id: "POL-05",
    title: "AI Vendor Review Checklist",
    summary:
      "Questions to answer before approving a third-party AI vendor or a new AI feature in an existing product.",
    owner: "",
    isCustomized: false,
    content: `# AI Vendor Review Checklist

**Organization:** {{ORG}}
**Status:** Template — adapt before adoption

## 1. Vendor and product
- Vendor legal name, product name, and version or tier under review.
- Business purpose and the internal owner requesting the tool.
- Whether the AI capability is core to the product or a recently added feature.

## 2. Data handling
- What data will be sent to the vendor, and at what classification?
- Is data retained? For how long, and can retention be reduced or disabled?
- Is organizational data excluded from model training by default or by setting?
- Where is data processed and stored, and are cross-border transfers involved?
- Which subprocessors and model providers are used?

## 3. Security
- Is single sign-on supported? Is multi-factor authentication available?
- Are role-based permissions granular enough for least privilege?
- Is assurance evidence available, such as SOC 2 Type II, ISO 27001, or a penetration-test summary?
- How are administrative actions and data access logged and made available to us?
- What is the encryption posture in transit and at rest?

## 4. Contract and legal terms
- Confidentiality and data ownership terms for inputs and outputs.
- Data processing terms and applicable privacy commitments.
- Incident notification commitment and timeframe.
- Service level commitments and support channels.
- Termination, data return, and deletion obligations.

## 5. AI-specific questions
- What model or models are used, and are we notified before they change?
- What evaluation or safety testing does the vendor perform and publish?
- What are the documented limitations and known failure modes?
- Can we disable features we do not want, such as autonomous actions or web browsing?
- What human oversight or review features does the product provide?

## 6. Outcome
- Reviewer name, review date, and decision: Approved, Approved with Conditions, or Rejected.
- Conditions, owners, and due dates.
- Next vendor review date.`,
  },
];
