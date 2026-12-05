# TraceLedger

**Adaptive, explainable AML investigation intelligence for financial-crime compliance teams.**

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> **Maintained by** [Narayan](https://github.com/narayan8447) ([@narayan8447](https://github.com/narayan8447)) — a fork of the MIT-licensed TraceLedger/CipherSAR project originally created by Devesh Singhal and Ankit Marik. See [NOTICE](NOTICE) for full attribution.

TraceLedger turns a compliance analyst's natural-language question into a **query-specific investigation plan**. It selects only the analytical tools needed for that request, detects suspicious activity with a hybrid rule / robust-statistics / trained-model ensemble, and returns defensible evidence, a calibrated 0–100 risk score, confidence, linked transactions, and an escalation recommendation.

The interface is presented as a bank-neutral internal Financial Crime Compliance workspace. TraceLedger is **decision-support software**: every escalation requires human review. It never autonomously files a Suspicious Activity Report (SAR/STR) or closes a case.

- **Repository:** <https://github.com/narayan8447/traceledger>
- **Frontend (local):** <http://localhost:5173>
- **API (local):** <http://localhost:4000>

---

## Table of contents

- [Screenshots](#screenshots)
- [Why TraceLedger exists](#why-traceledger-exists)
- [Adaptive behaviour](#adaptive-behaviour)
- [Requirement coverage](#requirement-coverage)
- [Architecture](#architecture)
- [How an investigation runs](#how-an-investigation-runs)
- [Detection approach](#detection-approach)
- [Risk calibration and policy](#risk-calibration-and-policy)
- [Dataset and model](#dataset-and-model)
- [API](#api)
- [AI Report Studio](#ai-report-studio)
- [Tech stack](#tech-stack)
- [Monorepo layout](#monorepo-layout)
- [Local setup](#local-setup)
- [Docker](#docker)
- [Testing](#testing)
- [Deployment notes](#deployment-notes)
- [Governance and limitations](#governance-and-limitations)
- [Data sources](#data-sources)
- [Contributors and attribution](#contributors-and-attribution)
- [License](#license)

---

## Screenshots

All screenshots are captured from the deterministic demo dataset against the running application.

### Command center

![TraceLedger command center showing the adaptive query bar, readiness panel, scope preview, and quick actions](docs/screenshots/command-center.png)

The command center is the starting point for every investigation. An analyst describes the activity to examine in plain language, and TraceLedger extracts the intent, entity, filters, and AML pattern before selecting only the necessary analytical tools. The readiness panel exposes the available toolset, active model registry, and mandatory human-escalation gate instead of hiding the agent's operating state.

### Investigation results, execution plan, and evidence

![TraceLedger investigation results showing the execution plan, skipped tools, risk distribution, evidence timeline, and score waterfall](docs/screenshots/investigation-results.png)

After the agent runs, the workspace shows:

- the parsed intent and the exact query filters that were applied;
- the selected tool chain, per-step duration, output summary, and every intentionally skipped tool with a reason;
- scope reduction (for example, 345 → 193 transactions);
- prioritised findings with risk score, level, pattern, activity, and recommended action;
- a linked transaction timeline with the ₹10,000 reporting threshold;
- the score contribution waterfall against the active policy bands;
- one-click **Export evidence** and **Send to review**.

### Investigations

![TraceLedger investigations workspace listing completed agent runs with scope and findings](docs/screenshots/investigations.png)

Every completed run is stored in the session workspace and can be reopened with its exact findings, parsed query, plan, and execution trace.

### Review queue

![TraceLedger review queue showing a human-gated finding with analyst notes and status transitions](docs/screenshots/review-queue.png)

Findings move through `pending` → `in_review` → `resolved`. Analysts can attach notes, and every transition is written to the audit trail. The queue is a human decision gate, not an automatic filing mechanism.

### Customers

![TraceLedger customers ledger with search, population metrics, and single-entity investigation actions](docs/screenshots/customers.png)

Search the active customer population, compare activity, and launch a single-entity investigation without re-typing a query.

### Transactions

![TraceLedger transaction explorer with filters, linked evidence, and customer pivots](docs/screenshots/transactions.png)

Filter the active dataset by type, country, segment, and amount, inspect linked evidence, and pivot directly into the associated customer.

### Datasets

![TraceLedger datasets workspace with CSV import, coverage statistics, and demo reset](docs/screenshots/datasets.png)

Import a schema-validated CSV, inspect coverage, and restore the deterministic demo dataset at any time.

### AI Report Studio

![TraceLedger AI Report Studio showing a generated executive summary, source badge, limitations, and PDF export controls](docs/screenshots/report-studio.png)

Report Studio converts a completed investigation into an executive summary, case narrative, or SAR review brief. Every draft stays linked to its source investigation and evidence, identifies whether Gemini or the deterministic local fallback produced the narrative, and requires reviewer confirmation before PDF export.

### Model intelligence

![TraceLedger model intelligence showing holdout metrics, leading features, provenance, and the applicability gate](docs/screenshots/model-intelligence.png)

The active model is a portable balanced random forest trained offline on the IBM AMLSim account labels. The screen exposes holdout metrics, leading features, training provenance, the decision threshold, and the wire-transfer applicability gate.

### Audit trail

![TraceLedger audit trail showing filterable investigation, review, dataset, policy, and system events](docs/screenshots/audit-trail.png)

An append-only session record of investigations, review decisions, dataset changes, policy updates, and system events.

### Policy settings

![TraceLedger policy settings with configurable risk bands, escalation thresholds, and minimum report confidence](docs/screenshots/policy-settings.png)

Authorized reviewers can calibrate medium/high risk bands, review and report thresholds, and minimum report confidence. Applied values affect subsequent backend investigations. Reset and apply actions are explicit, and the human-approval notice is permanent.

---

## Why TraceLedger exists

Traditional AML systems often create large alert volumes through static rules. Investigators then spend time dismissing false positives while sophisticated structuring, smurfing, layering, velocity, and rapid cash-out behaviour can cross multiple rules or channels.

TraceLedger addresses that problem with:

- natural-language intent, entity, threshold, date, geography, segment, and transaction-type extraction;
- a dynamic planner that skips irrelevant work instead of running a fixed pipeline;
- on-demand AML feature engineering;
- hybrid deterministic, robust statistical, and trained-model detection;
- explainable 0–100 advisory risk scoring;
- evidence-linked `monitor`, `review`, or `report` recommendations;
- a visible execution trace showing what the agent ran, skipped, and why.

The investigation agent does **not** require Gemini or another hosted LLM to function. Deterministic orchestration keeps detection reproducible, explainable, and available offline. Gemini is used only as an optional server-side writing layer in Report Studio; without a key, TraceLedger creates a deterministic local report draft. Gemini never controls detection, scoring, or escalation.

---

## Adaptive behaviour

| Query | Plan chosen by TraceLedger |
| --- | --- |
| `Find structuring patterns in the last 30 days` | Filter by date, build structuring-only features, run the structuring detector, score, explain, recommend. Full EDA and unrelated velocity tools are skipped. |
| `Which customers made 10+ transactions under ₹10,000?` | Apply amount filters and direct aggregation. No ML or anomaly detector is invoked. |
| `Is customer ID 4521 suspicious?` | Resolve the entity, analyse only that customer's history, and explain its current evidence. Full-population EDA is skipped. |
| `Find smurfing patterns` | Filter, build structuring/cash features, run the smurfing detector, score, explain, recommend. |
| `Find layering patterns in the last 30 days` | Filter, build velocity/flow features, run the layering detector, score, explain, recommend. |
| `Flag high-risk customers` | Rank the population with the hybrid ensemble. |
| `Analyse this dataset for suspicious activity` | Run selective EDA, broad AML feature engineering, and the hybrid anomaly ensemble. |

Every API response contains `decisionSummary`, `parsedQuery`, `plan.steps`, `plan.skippedTools`, `metrics`, `findings`, top linked transactions, and model-governance safeguards.

### Demo query results

The deterministic dataset produces these reproducible outcomes:

| Query | Intent | Tools / skipped | Expected result |
| --- | --- | --- | --- |
| `Find structuring patterns in the last 30 days` | `pattern_search` | 7 / 5 | CUS-4521 · structuring · high · 92 |
| `Which customers made 10+ transactions under ₹10,000?` | `threshold_aggregation` | 6 / 6 | 19 customers via direct aggregation |
| `Is customer ID 4521 suspicious?` | `customer_investigation` | 8 / 4 | CUS-4521 · structuring · high · 92 |
| `Find smurfing patterns` | `pattern_search` | 6 / 6 | CUS-3108 · smurfing · high · 79 |
| `Find layering patterns in the last 30 days` | `pattern_search` | 7 / 5 | CUS-8842 · layering · high · 83 plus other wire users |
| `Analyse this dataset for suspicious activity` | `broad_analysis` | 8 / 4 | ~22 findings across structuring, smurfing, and layering |

---

## Requirement coverage

| Required capability | TraceLedger implementation |
| --- | --- |
| Intent, filters, entity, and AML pattern extraction | `parseQuery` extracts date ranges, relative dates, segment, country, transaction type, amount thresholds, customer IDs, and six AML pattern families. |
| Dynamic execution planning | `buildExecutionPlan` selects and orders only relevant tools and records why unused tools were skipped. |
| Query-relevant loading and preprocessing | Dataset loading is followed by filter-first or entity-first subsetting before any feature computation. |
| Selective EDA | Broad analysis invokes `selective_eda`; targeted, threshold, and single-customer paths skip it. |
| On-demand AML features | Customer features include frequency, rolling 24-hour count, rolling 7-day amount, robust amount deviation, branch/country spread, velocity, flow-through, and 48-hour rapid cash-out signals. |
| Hybrid anomaly detection | Pattern rules, robust MAD-based statistics, deterministic aggregation, and the trained balanced random forest are invoked according to query intent. |
| Risk classification | Evidence contributions are calibrated to 0–100 and classified with configurable low, medium, and high thresholds. |
| Query-tied explanations | Each finding cites the original request, detected pattern, observed evidence, confidence, and feature contributions. |
| Escalation recommendation | Configurable policy maps evidence to `monitor`, `review`, or `report`; human approval remains mandatory. |
| Judge-inspectable structured output | `decisionSummary`, parsed filters, selected/skipped tools, scope reduction, top transactions, findings, charts, metrics, safeguards, and the full tool trace are returned or displayed. |

---

## Architecture

```mermaid
flowchart LR
    A["Analyst query + optional CSV"] --> B["Intent and filter parser"]
    B --> C["Dynamic planner"]
    C --> D{"Query scope"}
    D -->|"Threshold"| E["Direct aggregation"]
    D -->|"Pattern"| F["On-demand AML features"]
    D -->|"Customer"| G["Single-entity lookup"]
    D -->|"Broad"| H["Selective EDA + rules + statistics + trained model"]
    E --> I["Risk calibration"]
    F --> I
    G --> I
    H --> I
    I --> J["Evidence explanation"]
    J --> K["Monitor / Review / Report"]
    K --> L["UI + auditable plan trace"]
```

---

## How an investigation runs

```text
Analyst Query (+ optional CSV & AmlPolicy)
   │
   ▼
[1] Query Parser (parseQuery)
   │  Extracts: intent, pattern, customerId, date range, amount bounds,
   │            min transaction count, country, segment, transaction type
   ▼
[2] Dynamic Planner (buildExecutionPlan)
   │  Selects required tools & logs reasons for every skipped tool
   ▼
[3] InvestigationAgent (Request-Local Context)
   │  Runs selected tools in sequence, timing each step
   ├──► threshold_aggregation  ──► Direct grouping & counts (skips EDA & ML)
   ├──► customer_investigation ──► Single-customer lookup & behavioural scoring
   ├──► pattern_search         ──► Filter first -> pattern-only features & detector
   ├──► high_risk_ranking      ──► Filter -> all features -> hybrid ensemble
   └──► broad_analysis         ──► Selective EDA -> all features -> hybrid ensemble
   ▼
[4] Calibration & Explanation (score_risk -> explain_findings -> recommend_action)
   │  Produces 0–100 score, riskLevel, evidence, contributions, top transactions
   ▼
Structured JSON Response + Full Auditable Execution Trace
```

### 1. Natural-language query parser

The parser normalizes the analyst's prompt into one of five intents:

| Intent | Triggered when | Example query |
| --- | --- | --- |
| `customer_investigation` | A customer ID is detected | `Is customer ID 4521 suspicious?` |
| `threshold_aggregation` | Count threshold (`10+ transactions`) or amount-filtered entity listing (`which/who customers`) | `Which customers made 10+ transactions under ₹10,000?` |
| `pattern_search` | A specific AML typology keyword is named | `Find structuring patterns in the last 30 days` |
| `high_risk_ranking` | Ranking / riskiest terms (`high-risk`, `riskiest`, `rank`) | `Flag high-risk customers` |
| `broad_analysis` | General dataset review without narrower constraints | `Analyse this dataset for suspicious activity` |

It also extracts:

- **AML pattern:** `structuring`, `smurfing`, `layering`, `rapid_cash_out`, `unusual_velocity`, or `general_anomaly`.
- **Filters:** `customerId`, `lastDays` (converted to ISO `dateFrom`/`dateTo`), explicit `dateFrom`/`dateTo`, `minimumTransactions`, `amountBelow`, `amountAbove`, `transactionType`, `country`, and `segment`.
- **Confidence and interpretation:** deterministic confidence score (`0.72` base + `0.04` per extracted signal, capped at `0.98`) and a plain-English summary of the interpreted scope.

### 2. Dynamic execution planner

Instead of executing a fixed pipeline, the planner selects only the tools needed from a **12-tool registry**:

| Tool | Purpose | When selected |
| --- | --- | --- |
| `load_dataset` | Loads request-local transactions and customers | Always first |
| `filter_transactions` | Applies date, amount, type, country, and segment filters | Whenever applicable filters exist |
| `lookup_customer` | Isolates one customer's profile and transactions | `customer_investigation` only |
| `selective_eda` | Computes population volume, median, distributions, and data-quality counts | `broad_analysis` only |
| `aggregate_threshold_activity` | Groups filtered transactions by customer and checks minimum count | `threshold_aggregation` only |
| `engineer_structuring_features` | Computes threshold proximity, small cash counts, branch spread, and windows | Structuring/smurfing search, customer, ranking, and broad analysis |
| `engineer_velocity_features` | Computes rolling 24h counts, 7d volume, deviation, flow-through, and rapid cash-out | Non-structuring search, customer, ranking, and broad analysis |
| `detect_pattern` | Runs one targeted typology rule detector | `pattern_search` only |
| `detect_general_anomalies` | Runs the hybrid ensemble (all rules + MAD stats + gated ML model) | Customer, ranking, and broad analysis |
| `score_risk` | Calibrates candidate contributions into a 0–100 score | Always |
| `explain_findings` | Builds evidence narratives, top transactions, and policy classifications | Always |
| `recommend_action` | Summarizes `monitor` / `review` / `report` counts | Always last |

Every optional tool not included in `plan.steps` is recorded in `plan.skippedTools` with a query-specific reason so reviewers can audit what the agent chose *not* to run.

---

## Detection approach

TraceLedger combines three complementary detection mechanisms.

### 1. Deterministic pattern rules

| Typology | Rule |
| --- | --- |
| **Structuring** | `>= 5` cash deposits in ₹8,000–₹9,999, scored by count, branch spread, and compressed time window. |
| **Smurfing** | `>= 8` small cash deposits (₹500–₹2,999) across `>= 3` branches, scored by deposit count, branch spread, and peak daily velocity. |
| **Layering** | `>= 2` inbound wires, `>= 2` outbound wires, `>= 3` counterparties, and `rapidFlowRatio >= 0.65`. |
| **Rapid cash-out** | `>= ₹5,000` cash deposited, `rapidCashOutRatio >= 0.72` within 48 hours, and `activeSpanDays <= 14`. |
| **Unusual velocity** | `rolling24HourCount >= 6` or `countRobustZ >= 3`. |

### 2. Robust MAD statistics

Transaction amounts in banking are skewed and heavy-tailed: a single extreme outlier inflates the mean and standard deviation, masking the very anomaly being hunted. TraceLedger therefore uses **median** and **Median Absolute Deviation (MAD)**:

```text
robustZ(x) = 0.6745 * (x - median) / MAD
```

If `MAD === 0`, the score safely resolves to `0` when `x === median`, or `±6` depending on sign. Robust z-scores are computed across the analysed population for transaction count, total volume, and median transaction size. The `general_anomaly` detector flags any customer whose largest absolute robust z-score is `>= 3`.

### 3. Portable balanced random forest

- Trained offline via `ml/train.py` on account-level aggregate features (sent/received counts, sums, means, standard deviations, maxima, unique counterparties, flow ratio, net flow, active steps).
- `ml/train.py` compares a class-weighted logistic regression baseline against a balanced random forest using validation PR-AUC, selects an F1-optimal validation threshold, and exports the decision trees into portable JSON (`apps/api/src/ml/aml-account-risk-v1.json`).
- Node.js evaluates the JSON trees directly at runtime — no Python runtime is needed when serving the API.
- **Applicability gate:** to prevent domain-shift errors from applying a transfer-network model to ordinary mixed retail accounts, ML inference runs only when a customer has **at least 20 wire transfers (`wire_in` + `wire_out`)** making up **at least 80% of their transactions**.

The hybrid ensemble evaluates all six rule/statistical detectors plus the gated ML model for each customer and selects the candidate with the highest total feature-contribution weight.

### Behavioural features

Transactions are grouped by `customerId` and sorted chronologically. For each customer TraceLedger computes:

- **Activity and spread:** transaction count, total amount, median amount, unique active days, active span in days, unique branches, unique countries, and unique counterparties.
- **Rolling windows:** peak transactions in any rolling 24-hour window (`rolling24HourCount`), peak volume in any rolling 7-day window (`rolling7DayAmount`), and peak single-day count (`maxDailyCount`).
- **Cash and threshold signals:** cash deposits in the ₹8,000–₹9,999 band (`nearThresholdCount`), small cash deposits in ₹500–₹2,999 (`smallCashCount`), and total cash-deposit volume.
- **Flow-through and rapid cash-out:** inbound (`cash_deposit`, `wire_in`) versus outbound (`cash_withdrawal`, `wire_out`, `ach`) totals, `rapidFlowRatio` (capped at 2), `rapidCashOutAmount` within 48 hours, `rapidCashOutRatio`, and `amountDeviationRatio` (`max / median`).

---

## Risk calibration and policy

Each candidate's score is calibrated from its evidence contributions:

```text
riskScore = round(clamp(12 + sum(contributions), 0, 100))
```

The active `AmlPolicy` (configurable per request and validated with Zod so lower thresholds stay strictly below higher thresholds) maps scores and confidence to risk levels and actions:

| Dimension | Default | Purpose |
| --- | --- | --- |
| `mediumRiskThreshold` | `35` | Score `>= 35` becomes `medium` risk |
| `highRiskThreshold` | `70` | Score `>= 70` becomes `high` risk |
| `reviewThreshold` | `60` | Score `>= 60` recommends `review` |
| `reportThreshold` | `85` | Score `>= 85` (with confidence) recommends `report` |
| `minimumReportConfidence` | `0.75` | Minimum confidence required for `report` |

Scores below `reviewThreshold` receive `monitor`. Every finding includes the top five linked transactions by amount, per-feature contributions, window bounds, and a statement that analyst validation is required.

---

## Dataset and model

TraceLedger uses two synthetic data sources.

### Runtime demo dataset

`createSampleDataset(now)` deterministically generates data with a fixed-seed linear congruential generator:

- **35 customers** (`CUS-1001`–`CUS-1032` plus the embedded scenarios) across retail, business, and private segments;
- **345 transactions** of normal card, ACH, and wire activity;
- three embedded AML scenarios:
  - `CUS-4521` (Jordan Hale): repeated cash deposits between ₹9,200 and ₹9,900 across 4 branches in 6 days — **structuring**.
  - `CUS-3108` (Northline Traders): small cash deposits between ₹950 and ₹2,325 across 5 branches — **smurfing**.
  - `CUS-8842` (Orion Import Services): alternating inbound/outbound wires across 6 counterparties and AE/SG jurisdictions — **layering**.

A ready-to-import CSV is available at [`data/demo-transactions.csv`](data/demo-transactions.csv).

### Training dataset and model metrics

The supervised model is trained on the synthetic **IBM AMLSim Example Dataset** — 10,000 labelled accounts, 1,323,234 transfer transactions, and 1,719 suspicious alerts across `fan_in` and `cycle` patterns. Kaggle slug: `anshankul/ibm-amlsim-example-dataset` (Apache 2.0).

| Metric | Value |
| --- | --- |
| Precision | 99.4% |
| Recall | 67.9% |
| F1 | 80.7% |
| PR-AUC | 89.2% |
| ROC-AUC | 95.1% |
| Decision threshold | 0.815 |

These are synthetic-dataset holdout results and do not establish production performance. Raw Kaggle files are intentionally gitignored; no real customer or financial data is included. See [Dataset schema](docs/DATASET.md) and the [model card](docs/MODEL_CARD.md).

---

## API

Base URL: `http://localhost:4000`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health status (`traceledger-api`). |
| `GET` | `/api/examples` | Curated compliance example prompts. |
| `GET` | `/api/dataset/summary` | Summary counts and known demo patterns. |
| `GET` | `/api/dataset` | Full deterministic customer and transaction dataset. |
| `GET` | `/api/model` | Active model card metadata and provenance. |
| `POST` | `/api/investigations` | Runs the adaptive agent with optional `transactions`, `customers`, and `policy`. |
| `POST` | `/api/reports` | Drafts an `executive_summary`, `case_narrative`, or `sar_review_brief`. |

### Run an investigation

```bash
curl -X POST http://localhost:4000/api/investigations \
  -H "Content-Type: application/json" \
  -d '{"query":"Is customer ID 4521 suspicious?"}'
```

Analyse supplied data by adding `transactions` and, optionally, `customers` to the JSON body. Collections are capped at **100,000 records**, and JSON payloads at **15 MB**.

### Draft a report

```bash
curl -X POST http://localhost:4000/api/reports \
  -H "Content-Type: application/json" \
  -d '{"investigation": <InvestigationResponse>, "template": "executive_summary"}'
```

### Safety and fallbacks

- `x-powered-by` is disabled.
- Strict Zod schemas validate requests and return structured `400` errors.
- Unknown errors return a structured `500` response.
- Gemini is optional; when `GEMINI_API_KEY` is missing, invalid, rate-limited, or unreachable, Report Studio falls back to the deterministic local template engine (`deterministic-v1`) and labels the draft source clearly.

---

## AI Report Studio

1. Complete at least one investigation.
2. Open **AI Report Studio** from the sidebar.
3. Select the source investigation and choose an executive summary, case narrative, or SAR review brief.
4. Generate the controlled draft and verify its source badge, evidence, limitations, and human-review notice.
5. Tick **Evidence reviewed** and click **Download PDF** to export the reviewer copy.

Report drafts are decision support only. They are not filed SARs and do not replace a qualified compliance professional.

Optional Gemini configuration:

```dotenv
GEMINI_API_KEY=your_new_key_here
GEMINI_MODEL=gemini-3.6-flash
```

The key is read only by the Express API and must never be prefixed with `VITE_` or committed to Git.

---

## Tech stack

- TypeScript with strict type checking
- React 19 + Vite 7
- Node.js 22 + Express 5
- Optional Google Gemini Interactions API for report drafting
- jsPDF for reviewer PDF export
- Python 3.11, pandas, and scikit-learn for offline training
- Zod request validation
- Vitest + Supertest + Testing Library
- Docker + Nginx
- GitHub Actions

The interface is a responsive light-theme forensic command center with bank-neutral branding, model-governance surfaces, clear risk states, a persistent navigation shell, query-aware visualizations, and explicit human-control messaging.

---

## Monorepo layout

```text
TraceLedger/
├── packages/
│   └── shared/              # @traceledger/shared — TypeScript contracts & default policy
├── apps/
│   ├── api/                 # @traceledger/api — Express 5 server, agent engine, detectors, synthetic data
│   │   └── src/
│   │       ├── agent/       # query parser, planner, tool registry, engine
│   │       ├── domain/      # features, robust statistics, detectors
│   │       ├── ml/          # portable model runtime + exported JSON trees
│   │       ├── data/        # deterministic synthetic dataset
│   │       └── reports/     # Gemini / deterministic report generator
│   └── web/                 # @traceledger/web — React 19 + Vite forensic workbench
│       └── src/
│           ├── components/  # UI primitives, plan graph, risk waterfall, timeline
│           ├── features/    # command, investigations, review, entities, datasets, reports, governance
│           └── styles/      # tokens, shell, views
├── ml/
│   ├── train.py             # offline trainer for the IBM AMLSim account-risk model
│   └── requirements.txt
├── data/
│   └── demo-transactions.csv
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATASET.md
│   ├── DEMO_SCRIPT.md
│   ├── MODEL_CARD.md
│   └── screenshots/
├── docker/                  # API and web container definitions + Nginx config
├── .github/workflows/       # CI pipeline
├── package.json
├── tsconfig.base.json
└── vitest.config.ts
```

---

## Local setup

### Prerequisites

- Node.js **20+** (CI and `engines` target Node **22**)
- npm **10+**

### Install and run

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://localhost:4000>.

### Environment

Copy `.env.example` to `.env` when you want to configure the API:

```dotenv
PORT=4000
NODE_ENV=development
VITE_API_BASE_URL=
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.6-flash
```

`VITE_API_BASE_URL` is optional for local development and is consumed by the frontend at build time for remote API deployments.

### Useful scripts

```bash
npm run dev         # API + web together
npm run dev:api     # API only (tsx watch)
npm run dev:web     # web only (Vite)
npm test            # Vitest suite
npm run test:watch  # watch mode
npm run typecheck   # strict TypeScript across all workspaces
npm run build       # shared -> api -> web production builds
npm start           # run the built API
```

### Reproduce model training

Download and extract the [IBM AMLSim Example Dataset](https://www.kaggle.com/datasets/anshankul/ibm-amlsim-example-dataset/data) so its CSV files are under `data/raw/ibm-amlsim-example-dataset`, then run:

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r ml/requirements.txt
.venv/Scripts/python ml/train.py
```

On macOS/Linux, use `.venv/bin/python`. The command regenerates `apps/api/src/ml/aml-account-risk-v1.json` with a fixed seed, model-selection results, test metrics, feature importances, and portable decision trees.

---

## Docker

```bash
docker compose up --build
```

Open <http://localhost:8080>. Nginx serves the web app and proxies `/api` to the API container.

---

## Testing

### Automated suite

```bash
npm run typecheck
npm test
npm run build
```

Current workspace status:

- **22 test files / 62 tests passing**
- strict typecheck clean across `@traceledger/shared`, `@traceledger/api`, and `@traceledger/web`
- production API bundle and Vite web build succeed

The suite covers:

- query parsing and entity/filter extraction;
- plan adaptation and tool skipping;
- pattern detectors and risk scoring;
- robust statistics and feature engineering;
- trained-model metadata and portable runtime inference;
- synthetic dataset determinism and guards;
- end-to-end agent behaviour;
- API health, validation, and investigations;
- frontend API client, CSV parser, formatters, UI primitives, visualization components, and workspace views.

### Manual smoke tests

| Step | Expected |
| --- | --- |
| Open the command center | 345 transactions and 35 customers load; readiness panel shows 12 tools |
| Run `Find structuring patterns in the last 30 days` | CUS-4521 · structuring · high · 92; 7 tools, 5 skipped |
| Run `Is customer ID 4521 suspicious?` | Single-entity path; 8 tools, 4 skipped; same finding |
| Run `Find smurfing patterns` | CUS-3108 · smurfing · high · 79 |
| Run `Find layering patterns in the last 30 days` | CUS-8842 · layering · high · 83 |
| Run `Analyse this dataset for suspicious activity` | Selective EDA + hybrid ensemble; ~22 findings |
| Open a finding | Plan graph, evidence timeline, score waterfall, top transactions, export/send-to-review |
| Review queue | Status transitions and notes persist; audit trail records each change |
| Datasets → Import CSV | `data/demo-transactions.csv` validates and activates |
| Report Studio | Generate all three templates; PDF export requires the evidence checkbox |
| Policy settings | Apply new thresholds, re-run, confirm risk/action changes; reset defaults |
| Validation | `POST /api/investigations` with an invalid body returns `400` |

### CI

`.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on Node 22 for pushes to `main` / `feature/**` and for pull requests.

---

## Deployment notes

The repository is local-first and does not claim a hosted deployment. For a production-style setup:

- build the API with `npm run build -w @traceledger/api` and serve `apps/api/dist/server.js`;
- build the web app with `npm run build -w @traceledger/web` and serve `apps/web/dist`;
- set `VITE_API_BASE_URL` at web build time to the API origin;
- terminate TLS in front of both services;
- add authentication, authorization, retention controls, monitoring, and data-lineage controls before handling real data.

The included `docker compose` stack serves the web app on port `8080` and proxies `/api` to the API container.

---

## Governance and limitations

- A flag is evidence for review, not proof of money laundering.
- Scores are advisory and must not autonomously file a SAR/STR.
- Thresholds require institution-, product-, jurisdiction-, and segment-specific calibration.
- A production deployment requires authentication, authorization, encryption, retention controls, monitoring, data-lineage controls, independent validation, and regulatory/legal review.
- Holdout metrics measure this synthetic AMLSim dataset only and do not establish real-world performance.
- The ML model is gated to wire-heavy account histories; mixed retail accounts rely on the rule and statistical layers instead.

See [Architecture and controls](docs/ARCHITECTURE.md) for the full rebuild specification.

---

## Data sources

- **Model training:** [IBM AMLSim Example Dataset on Kaggle](https://www.kaggle.com/datasets/anshankul/ibm-amlsim-example-dataset/data), Apache 2.0.
- **Runtime demo transactions and customer records:** deterministic synthetic data generated locally in `apps/api/src/data/sample-data.ts`.
- **AML pattern definitions:** implemented from the challenge brief's structuring, smurfing, and layering examples and commonly understood transaction-monitoring concepts.
- No personal information is bundled with the repository. Gemini is optional and receives only the selected investigation summary and top findings when explicitly invoked from Report Studio.

---

## Contributors and attribution

This repository is a fork of the MIT-licensed TraceLedger / CipherSAR project.

### Original project

- **Devesh Singhal** — built the TypeScript workspace and shared contracts; implemented the adaptive AML API, query parser, planner, analytical tools, rule/statistical detectors, and deterministic demo data; developed the operational compliance workspaces and AI Report Studio; and completed production hardening, technical documentation, branding, and major interface-system work.
- **Ankit Kumar** (`AnkitKumar61`) — trained and integrated the IBM AMLSim account-risk model; added model evaluation, portable inference, Model Intelligence, and governance documentation; expanded query-aware orchestration and AML feature engineering; improved policy, dataset, API-failure, currency, and investigation-confirmation flows; configured Render/Vercel deployment; and delivered responsive interface and Command Center refinements.

### This fork

- **Narayan** ([`narayan8447`](https://github.com/narayan8447)) — current maintainer: TraceLedger rebrand, repository maintenance, screenshots, documentation, and local/CI setup.

The upstream repository is <https://github.com/deveshsinghal09/CipherSAR>. Full attribution is recorded in [NOTICE](NOTICE).

---

## License

MIT — see [LICENSE](LICENSE). The original copyright notice is retained, and this fork adds the maintainer's copyright for its changes.
