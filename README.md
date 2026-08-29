# AI Governance Starter Kit

A practical AI compliance and governance workspace for small and midsize businesses. It lets a
business inventory its AI tools and workflows, assess each use case with a lightweight process
inspired by the NIST AI Risk Management Framework, identify risks, assign controls, document
approval decisions, and keep reviews on schedule.

> **Disclaimer.** This tool supports operational AI governance and risk documentation. It does not
> provide legal advice, certify compliance, or guarantee compliance with any law, regulation,
> standard, or contractual obligation.

---

## Table of contents

- [Problem statement](#problem-statement)
- [Target users](#target-users)
- [NIST AI RMF-inspired approach](#nist-ai-rmf-inspired-approach)
- [Features by page](#features-by-page)
- [Screenshots](#screenshots)
- [Local setup](#local-setup)
- [Architecture](#architecture)
- [Data model](#data-model)
- [Risk scoring explained](#risk-scoring-explained)
- [CSV and JSON formats](#csv-and-json-formats)
- [Customizing templates and controls](#customizing-templates-and-controls)
- [Accessibility](#accessibility)
- [Known limitations](#known-limitations)
- [Privacy and legal disclaimer](#privacy-and-legal-disclaimer)
- [Roadmap](#roadmap)
- [License](#license)

---

## Problem statement

Small and midsize businesses adopt AI the way they adopt any other software: one team at a time,
often without a procurement process. Within a year a 40-person company can be running a support
chatbot, a copywriting assistant, an invoice extractor, a resume screener, and a handful of Zapier
automations — each holding different data, each with a different vendor's retention terms, and none
of it written down.

The consequences are ordinary rather than dramatic: nobody knows which tools hold customer data,
nobody can say who approved the resume screener, sensitive information gets pasted into consumer
accounts, and reviews never happen because no review date was ever set. Enterprise GRC platforms
solve this, but they are priced and scoped for organizations with a compliance department.

This project is the small version of that: enough structure to make AI oversight real, with no
server, no licence, and no consultant.

## Target users

- **Small-business owners** who need to know what AI is in use and who is accountable for it.
- **IT administrators** managing tool access, integrations, and vendor settings.
- **Compliance and risk analysts** documenting assessments, decisions, and evidence.
- **AI automation consultants** running governance reviews for client organizations.

## NIST AI RMF-inspired approach

The product is organised around the four functions of the NIST AI Risk Management Framework. This
is an *inspired-by* structure, not a certification or a conformance claim.

| Function | What it means here | Where it lives |
| --- | --- | --- |
| **Govern** | Ownership, accountability, policy, and the expectation that use cases are approved before production. | Dashboard, Policies, the owner and approval fields on every record |
| **Map** | Documenting context: what the system does, who it affects, what data it touches, and what could go wrong. | Assessment steps 1–3, AI Inventory |
| **Measure** | Rating and describing risk across eight categories so use cases can be compared and prioritised. | Assessment step 4, risk scoring engine |
| **Manage** | Treatment decisions, control assignment, remediation tracking, and periodic review. | Assessment step 5, Risk Register, Controls Library, Reports |

## Features by page

### Dashboard (`/`)
Total AI systems, approved count, pending review, high and critical risk, overdue reviews, and open
remediation actions. Residual risk distribution chart, control implementation progress, systems
needing review within 30 days (overdue first), open remediation actions sorted by urgency, and a
recent governance activity feed. Every stat card links through to a pre-filtered view.

### AI Systems Inventory (`/inventory`)
Searchable, sortable table of every AI tool and workflow: name, vendor, owner, department, purpose,
deployment type, data sensitivity, residual risk, approval status, and last/next review dates.
Filters for risk level, approval status, deployment type, data sensitivity, department, vendor, and
review due (overdue / next 30 days). Row actions: view, edit, duplicate, retire, and delete with a
confirmation dialog. Export the current filtered view as CSV, or import records from a documented
CSV format with a downloadable sample.

### System detail (`/inventory/[id]`)
Full record view: generated assessment summary, all eight category ratings with their controls and
evidence, inherent versus residual scores with the main risk drivers explained in plain English,
data and integration profile, impact and oversight profile, decision and review history, linked
risk register entries, and linked controls.

### AI Use Case Assessment (`/assessment`)
A five-step wizard with a clickable progress indicator and a live scoring sidebar that updates as
you answer.

1. **Basic details** — name, vendor, owner, department, purpose, deployment type, data sensitivity,
   intended users, people affected.
2. **Data and integrations** — nine data categories, whether information leaves the organization,
   vendor retention, vendor model training, internal integrations, enterprise privacy settings.
3. **Impact and decision-making** — influence over decisions about people, consequential domains,
   customer-facing exposure, autonomous action, human review, and override capability. Flags the
   highest-risk combination (a consequential decision with no qualified reviewer) inline.
4. **Risk and controls** — eight categories rated 1–5, each with a risk description, existing
   controls, proposed controls, evidence notes, an assigned owner, and a target remediation date.
   Controls from the library can be linked here.
5. **Decision** — transparent inherent score with its breakdown, an optional residual override that
   requires a written justification, risk treatment, approval decision (with the approver name and
   decision date enforced for any final decision), a recommended review cadence derived from the
   residual level, and a generated human-readable summary.

Editing an existing record reuses the same wizard via `/assessment?id=<systemId>`.

### Risk Register (`/risks`)
Risk ID, related system (or organization-wide), category, description, inherent and residual
likelihood × impact with computed scores, severity badge, treatment, owner, due date, status, and
notes. Add, edit, and delete with confirmation. Filter by status, severity, owner, and system; sort
by any of those. Overdue rows are highlighted. A 5×5 likelihood-by-impact heatmap plots every
non-closed risk. Export to CSV.

### Controls Library (`/controls`)
29 practical controls grouped into eight categories: Governance, Privacy, Security, Human
oversight, Accuracy and quality, Transparency, Vendor management, and Monitoring and incident
response. Each control shows its ID, name, description, suggested applicability, implementation
status, owner, evidence notes, and the systems and risks linked to it. Status, owner, and evidence
are editable inline and save immediately. Search, filter, and export to CSV.

### Policies (`/policies`)
Five editable templates — AI Acceptable Use Policy, AI Use Case Approval Procedure, Generative AI
Data Handling Standard, AI Incident Reporting Procedure, and AI Vendor Review Checklist. Each is
clearly marked as a template, carries a legal disclaimer, supports in-browser Markdown editing,
reset to default, copy to clipboard, and a print-friendly view. The organization name and policy
owner are injected into the document text.

### Reports (`/reports`)
A printable governance report with an executive summary, inventory totals by approval status, risk
distribution, high and critical systems, overdue reviews, open remediation actions, control
implementation progress, upcoming reviews within 90 days, decisions and activity in the selected
period, and generated governance recommendations. Date-range selector, print-optimised layout, and
export to a standalone HTML file.

### Settings & data management (`/settings`)
Organization name and policy owner, configurable risk thresholds (validated so the bands stay in
order), default review intervals per risk level, a data privacy statement, and full data control:
export everything as JSON, import from a JSON export, reset to the demo dataset, or clear all data.
Every destructive action is behind a confirmation dialog.

## Screenshots

Captured from the running application with the seeded demo dataset. Replace these with your own
after customizing — see [Customizing templates and controls](#customizing-templates-and-controls).

| | |
| --- | --- |
| **Dashboard** — governance posture at a glance | **AI Inventory** — searchable, filterable register |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Inventory](docs/screenshots/inventory.png) |
| **Assessment wizard** — five steps with live scoring | **Risk Register** — register plus 5×5 heatmap |
| ![Assessment](docs/screenshots/assessment.png) | ![Risk register](docs/screenshots/risks.png) |
| **Controls Library** — 29 controls in 8 categories | **Policies** — editable, printable templates |
| ![Controls](docs/screenshots/controls.png) | ![Policies](docs/screenshots/policies.png) |
| **Reports** — printable governance report | **Settings** — thresholds and data management |
| ![Reports](docs/screenshots/reports.png) | ![Settings](docs/screenshots/settings.png) |

## Local setup

Requirements: Node.js 18.18 or newer (Node 20+ recommended) and npm.

```bash
git clone https://github.com/ubaniebereo/AI-Governance-Starter-Kit.git
cd AI-Governance-Starter-Kit
npm install
npm run dev
```

Open <http://localhost:3000>. The demo dataset seeds itself on first load.

```bash
npm run build   # production build
npm start       # serve the production build
npm run lint    # ESLint
```

There is no `.env` file, no database, no authentication, and no paid API. The application runs
entirely in the browser after the initial page load.

## Architecture

```
src/
├── app/                        # Next.js App Router
│   ├── layout.tsx              # Providers: store, toasts, tooltips, app shell
│   ├── globals.css             # Tailwind layers, table/prose/print styles
│   ├── page.tsx                # Dashboard
│   ├── inventory/              # Inventory table + [id] detail route
│   ├── assessment/             # Five-step wizard (page.tsx + wizard.tsx)
│   ├── risks/                  # Risk register + heatmap
│   ├── controls/               # Controls library
│   ├── policies/               # Policy templates
│   ├── reports/                # Printable governance report
│   └── settings/               # Settings and data management
├── components/
│   ├── layout/                 # App shell, sidebar, disclaimer, loading skeleton
│   ├── shared/                 # Page header, badges, empty state, confirm dialog, toasts, tooltips
│   └── ui/                     # shadcn/ui-style primitives over Radix
└── lib/
    ├── types.ts                # Domain types and the enumerations used across the app
    ├── scoring.ts              # Deterministic risk engine and summary generation
    ├── analytics.ts            # Dashboard/report metrics, heatmap, lookups
    ├── storage.ts              # localStorage read/write and payload normalization
    ├── store.tsx               # React context store with an activity log
    ├── csv.ts                  # Inventory and risk CSV import/export
    ├── markdown.tsx            # Minimal Markdown renderer for policy documents
    ├── seed-data.ts            # Demo organization, systems, risks, activity
    ├── seed-controls.ts        # The 29-control catalogue
    ├── seed-policies.ts        # The five policy templates
    ├── glossary.ts             # Tooltip definitions for governance terminology
    └── utils.ts                # Dates, CSV serialization, downloads, badge styles
```

**Stack:** Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS 3 · Radix UI primitives in
the shadcn/ui pattern · Lucide icons. No state library, no data-fetching library, no charting
library — the charts are accessible CSS bars and a CSS grid heatmap.

**State flow.** `StoreProvider` holds the entire `AppData` object. The server render and the first
client render use a deterministic empty shell; real data is read from `localStorage` in an effect
after mount, which is why page content is gated behind a `hydrated` flag and a skeleton. Every
mutation goes through the store, which writes to `localStorage` and appends to the activity log in
the same update.

## Data model

Everything lives under a single `localStorage` key: `ai-governance-starter-kit:v1`.

```ts
interface AppData {
  version: number;
  settings: Settings;      // org name, policy owner, thresholds, review intervals
  systems: AISystem[];     // the inventory, one record per AI use case
  risks: RiskEntry[];      // the risk register
  controls: Control[];     // the controls library with per-org status and evidence
  policies: Policy[];      // policy templates, edited or default
  activity: ActivityEntry[]; // append-only feed, capped at 120 entries
}
```

An `AISystem` carries the whole assessment:

```ts
interface AISystem {
  id, name, vendor, owner, department, purpose;
  deploymentType;              // Internal | Customer-facing | Both
  intendedUsers, peopleAffected;
  dataSensitivity;             // Public | Internal | Confidential | Restricted
  dataProfile;                 // step 2: data categories + six data-handling booleans
  impactProfile;               // step 3: six impact and oversight booleans
  categories: CategoryAssessment[];  // step 4: eight ratings with controls and evidence
  inherentScore, inherentLevel;
  residualScore, residualLevel, residualOverridden, residualJustification;
  treatment;                   // Accept | Mitigate | Avoid | Transfer/Share
  approvalStatus, approver, decisionDate, conditions;
  reviewInterval, lastReviewDate, nextReviewDate;
  notes, linkedControlIds, createdAt, updatedAt;
}
```

`RiskEntry` holds inherent and residual likelihood/impact pairs (1–5 each), a treatment, an owner,
a due date, a status, and optional links to a system and to controls. `Control` holds a stable ID
(`GOV-01`, `PRI-03`, …), a category, an applicability note, an implementation status, an owner, and
evidence notes.

Imported payloads pass through `normalize()`, which fills in anything a stored or exported file is
missing, so older exports keep working.

## Risk scoring explained

The score is deterministic, transparent, and shown to the user with its drivers. It runs 0–100 and
is made of two halves.

**Context factors (0–40 points, scaled from 50 raw points):**

| Factor | Max raw | How it is earned |
| --- | --- | --- |
| Data sensitivity | 10 | Public 0, Internal 3, Confidential 7, Restricted 10 |
| Sensitive data categories | 6 | 2 points per elevated category (financial, employee, health, education, credentials, other restricted), capped |
| External exposure | 5 | Customer-facing 4, both internal and customer-facing 5 |
| Impact on individuals | 8 | +3 influences decisions about people, +5 affects employment, credit, housing, healthcare, education or access to services |
| Autonomous action | 5 | The system can act externally without a person triggering it |
| Human oversight gaps | 6 | +4 no qualified reviewer before important decisions, +2 no practical override |
| Internal integrations | 4 | Connected to internal systems, files, APIs or a CRM |
| Vendor data handling | 6 | +1 information leaves the org, +2 vendor retains data, +3 data may train the vendor's model, −2 enterprise/privacy setting enabled |

**Category ratings (0–60 points):** the eight 1–5 ratings from the Measure step, normalised and
weighted. Privacy, security, bias and fairness, human oversight, and legal sensitivity carry a
weight of 1.25; accuracy and vendor risk 1.0; transparency 0.75.

**Bands** (configurable in Settings, defaults shown): 1–25 Low · 26–50 Moderate · 51–75 High ·
76–100 Critical.

**Recommended review cadence** by residual level: Low annual · Moderate every six months · High
quarterly · Critical monthly, or hold deployment until the risk is reduced. Also configurable.

**Residual override.** Residual risk starts equal to inherent risk. A user may adjust it to credit
controls that genuinely reduce exposure, but the app requires a written justification and stores it
on the record, where it appears in the summary, the detail view, and the report.

**Risk register severity** uses the same bands over a likelihood × impact matrix, scaled to 0–100
(`likelihood × impact × 100 / 25`), so a 4×5 risk reads as 80 (Critical) on the same scale as a
system score.

## CSV and JSON formats

**Inventory export** includes every field needed to review the register in a spreadsheet: name,
vendor, owner, department, purpose, deployment type, data sensitivity, both risk levels and scores,
approval status, approver, decision date, treatment, review interval and dates, intended users,
people affected, conditions, and notes.

**Inventory import** requires only a `Name` column. It also reads Vendor, Owner, Department,
Purpose, Deployment Type, Data Sensitivity, Approval Status, Approver, Decision Date, Last Review
Date, Next Review Date, Intended Users, People Affected, and Notes. A sample file is downloadable
from the import dialog. Imported rows are created with neutral 2-of-5 category ratings and no data
or impact answers, so their scores are explicitly provisional until you run them through the
wizard.

**JSON export/import** (Settings) round-trips the entire `AppData` object and is the intended
backup mechanism.

## Customizing templates and controls

- **Controls** — edit `src/lib/seed-controls.ts`. Keep the `ID` prefixes meaningful (`GOV`, `PRI`,
  `SEC`, `HUM`, `ACC`, `TRA`, `VEN`, `MON`); the Controls page groups by the `category` field, which
  must be one of `CONTROL_CATEGORIES` in `src/lib/types.ts`.
- **Policies** — edit `src/lib/seed-policies.ts`. Content is Markdown (headings, lists, pipe
  tables, `**bold**`, `` `code` ``). `{{ORG}}` is replaced with the configured organization name.
  Users can also edit any policy in the browser and reset it back to your default.
- **Demo data** — edit `src/lib/seed-data.ts`. Dates are expressed as offsets from today via
  `offsetDate(days)`, so the demo always has a realistic mix of overdue and upcoming items.
- **Scoring** — the weights, point values and band logic live in `src/lib/scoring.ts` in one place.
  Changing a weight changes every score consistently, and the driver explanations follow.
- **Glossary tooltips** — add terms to `src/lib/glossary.ts` and reference them with
  `<InfoTip term="..." />`.

To regenerate the screenshots, run the app and capture each route at a 1500×1000 viewport, saving
into `docs/screenshots/` with the existing filenames.

## Accessibility

Semantic landmarks and a skip link, labelled form controls with visible required markers and
inline error text, `aria-invalid` on failed fields, live regions for toasts and loading states,
`aria-current` on the active nav item and wizard step, keyboard-operable sort headers and tooltips,
visible focus rings throughout, table captions and scoped headers, and colour never used as the
only signal — every risk and status badge carries its label as text.

## Known limitations

- **Single browser, single user.** Data lives in `localStorage`. It does not sync across devices,
  browsers, or profiles, and clearing site data deletes it. There is no authentication and no
  concept of roles.
- **No server-side validation or audit integrity.** The activity log is a convenience feed, not a
  tamper-evident audit trail — anyone with the browser can edit or clear it.
- **No file attachments.** Evidence is captured as text notes and references, not uploads.
- **Scoring is a heuristic.** The weights are defensible and transparent, but they are a starting
  point for judgment, not a validated risk model. Two organizations with the same score can face
  very different real exposure.
- **No framework mapping.** Controls are not mapped to NIST AI RMF subcategories, ISO/IEC 42001,
  SOC 2, or any other standard's control identifiers.
- **Reports export as HTML, not PDF.** Print to PDF from the browser for a paginated document.
- **Date handling is local-time and naive.** Reviews are tracked to the day, without time zones.
- **Storage limits.** `localStorage` is typically capped around 5 MB per origin; a very large
  inventory with long free-text fields could approach that.

## Privacy and legal disclaimer

Version 1 stores every record — systems, assessments, risks, controls, policies, settings, and the
activity log — in your own browser under the key `ai-governance-starter-kit:v1`. Nothing is sent to
a server. No account is required. No analytics or third-party services are used.

Because the data stays in one browser, treat the JSON export as your backup, and avoid recording
credentials, personal health information, or other restricted data in free-text fields.

**This tool supports operational AI governance and risk documentation. It does not provide legal
advice, certify compliance, or guarantee compliance with any law, regulation, standard, or
contractual obligation.** The policy templates are drafting starting points that have not been
reviewed by counsel and should be adapted and professionally reviewed before adoption.

## Roadmap

- User authentication and multi-user workspaces
- Supabase / PostgreSQL persistence replacing `localStorage`
- Role-based access control (owner, reviewer, approver, read-only)
- Evidence attachments with file storage
- Version history and diffs on assessments and policies
- A tamper-evident audit log
- Notifications and reminders for reviews and overdue remediation
- Real PDF export with pagination and a cover page
- Compliance framework mapping (NIST AI RMF subcategories, ISO/IEC 42001, EU AI Act risk tiers)
- A vendor questionnaire portal for third-party responses
- API integrations to discover shadow AI usage from identity and network telemetry

## License

Released under the [MIT License](LICENSE). You are free to use, modify, and
distribute it, including commercially, provided the copyright notice and licence
text are retained. The software is provided as is, without warranty.

---

Built by **Obinna Ubani-Ebere** as a learning and portfolio project.
Contributions and forks welcome.

Questions, feedback, or ideas for v2 — find me on
[LinkedIn](https://www.linkedin.com/in/obinna-ubani-ebere-a93639351).
