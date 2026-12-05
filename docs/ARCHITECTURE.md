# TraceLedger Architecture & Rebuild Design

> Plain-language architecture specification for **TraceLedger**, an adaptive, explainable Anti-Money Laundering (AML) investigation agent and compliance workbench.

---

## 1. Core Principle

Traditional AML monitoring tools run every rule and model on every transaction in a fixed pipeline, creating high false-positive noise while remaining opaque to investigators.

**TraceLedger** works as an **adaptive investigation agent**:

1. **Understand the question first** — Parse the analyst's natural-language query into a structured intent, optional AML pattern, and filters.
2. **Plan only the needed work** — Choose the smallest set of analytical tools required for that specific question, and explicitly record why unused tools were skipped.
3. **Execute in isolation** — Run the selected steps inside a fresh, request-local context with no cross-request state or raw dataset persistence.
4. **Explain every flag** — Return calibrated 0–100 advisory risk scores, exact feature contributions, linked transactions, and plain-language evidence.
5. **Keep humans in control** — TraceLedger is strictly decision-support software. It never autonomously files a Suspicious Activity Report (SAR/STR) or closes a case.

---

## 2. Monorepo Structure

TraceLedger is organized as an npm workspaces monorepo with clear boundaries between shared contracts, backend investigation logic, frontend UI, and offline ML training:

```text
TraceLedger/
├── packages/
│   └── shared/              # @traceledger/shared — TypeScript contracts & default policy
├── apps/
│   ├── api/                 # @traceledger/api — Express 5 server, agent engine, detectors, synthetic data
│   └── web/                 # @traceledger/web — Rebuilt React 19 + Vite forensic workbench
├── ml/
│   ├── train.py             # Offline Python trainer for the IBM AMLSim account-risk model
│   └── requirements.txt
├── data/
│   └── demo-transactions.csv
├── .github/
│   └── workflows/ci.yml     # CI pipeline: npm ci -> typecheck -> test -> build
├── package.json
├── tsconfig.base.json
└── vitest.config.ts
```

All references to prior project names, live cloud deployments, and external contributor histories are removed so the project runs cleanly locally under **TraceLedger**.

---

## 3. How an Investigation Runs (End-to-End Lifecycle)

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
   ├──► customer_investigation ──► Single-customer lookup & behavioral scoring
   ├──► pattern_search         ──► Filter first -> pattern-only features & detector
   ├──► high_risk_ranking      ──► Filter -> all features -> hybrid ensemble
   └──► broad_analysis         ──► Selective EDA -> all features -> hybrid ensemble
   ▼
[4] Calibration & Explanation (score_risk -> explain_findings -> recommend_action)
   │  Produces 0–100 score, riskLevel, evidence, contributions, top transactions
   ▼
Structured JSON Response + Full Auditable Execution Trace
```

### 3.1 Natural-Language Query Parser (`parseQuery`)

The parser normalizes the analyst's prompt into one of five intents:

| Intent | Triggered When | Example Query |
| --- | --- | --- |
| `customer_investigation` | A customer ID is detected | `"Is customer ID 4521 suspicious?"` |
| `threshold_aggregation` | Count threshold (`10+ transactions`) or amount-filtered entity listing (`which/who customers`) | `"Which customers made 10+ transactions under ₹10,000?"` |
| `pattern_search` | A specific AML typology keyword is named | `"Find structuring patterns in the last 30 days"` |
| `high_risk_ranking` | Ranking / riskiest terms (`high-risk`, `riskiest`, `rank`) | `"Flag high-risk customers"` |
| `broad_analysis` | General dataset review without narrower constraints | `"Analyse this dataset for suspicious activity"` |

It also extracts:
- **AML Pattern**: `structuring`, `smurfing`, `layering`, `rapid_cash_out`, `unusual_velocity`, or `general_anomaly`.
- **Filters**: `customerId`, `lastDays` (converted to ISO `dateFrom`/`dateTo`), explicit `dateFrom`/`dateTo`, `minimumTransactions`, `amountBelow`, `amountAbove`, `transactionType`, `country`, and `segment`.
- **Confidence & Interpretation**: Deterministic confidence score (`0.72` base + `0.04` per extracted signal, capped at `0.98`) and a plain-English summary of the interpreted scope.

### 3.2 Dynamic Execution Planner (`buildExecutionPlan`)

Instead of executing a fixed pipeline, the planner selects only the tools needed from a 12-tool registry:

| Tool | Purpose | When Selected |
| --- | --- | --- |
| `load_dataset` | Loads request-local transactions and customers | Always first |
| `filter_transactions` | Applies date, amount, type, country, and segment filters | Whenever applicable filters exist |
| `lookup_customer` | Isolates one customer's profile and transactions | `customer_investigation` only |
| `selective_eda` | Computes population volume, median, distributions, and data-quality counts | `broad_analysis` only |
| `aggregate_threshold_activity` | Groups filtered transactions by customer and checks minimum count | `threshold_aggregation` only |
| `engineer_structuring_features` | Computes threshold proximity, small cash counts, branch spread, and windows | `structuring`/`smurfing` pattern search, customer, ranking, and broad analysis |
| `engineer_velocity_features` | Computes rolling 24h counts, 7d volume, deviation, flow-through, and rapid cash-out | Non-structuring pattern search, customer, ranking, and broad analysis |
| `detect_pattern` | Runs one targeted typology rule detector | `pattern_search` only |
| `detect_general_anomalies` | Runs the hybrid ensemble (all rules + MAD stats + gated ML model) | Customer, ranking, and broad analysis |
| `score_risk` | Calibrates candidate contributions into a 0–100 score | Always |
| `explain_findings` | Builds evidence narratives, top transactions, and policy classifications | Always |
| `recommend_action` | Summarizes `monitor` / `review` / `report` counts | Always last |

Every optional tool not included in `plan.steps` is recorded in `plan.skippedTools` with a query-specific reason so reviewers can audit what the agent chose *not* to run.

---

## 4. Feature Engineering & Robust Statistics

### 4.1 Customer Behavioral Features (`apps/api/src/domain/features.ts`)

Transactions are grouped by `customerId` and sorted chronologically. For each customer, TraceLedger computes:
- **Activity & Spread**: transaction count, total amount, median amount, unique active days, active span in days, unique branches, unique countries, and unique counterparties.
- **Rolling Windows**: peak transactions inside any rolling 24-hour window (`rolling24HourCount`), peak volume inside any rolling 7-day window (`rolling7DayAmount`), and peak single-day count (`maxDailyCount`).
- **Cash & Threshold Signals**: count of cash deposits in the ₹8,000–₹9,999 structuring band (`nearThresholdCount`), count of small cash deposits in ₹500–₹2,999 (`smallCashCount`), and total cash deposit volume.
- **Flow-Through & Rapid Cash-Out**: inbound (`cash_deposit`, `wire_in`) vs. outbound (`cash_withdrawal`, `wire_out`, `ach`) totals, `rapidFlowRatio` (`outbound / inbound`, capped at 2), `rapidCashOutAmount` (outbound transactions within 48 hours of a cash deposit), `rapidCashOutRatio`, and `amountDeviationRatio` (`max / median`).

### 4.2 Why Median & MAD Statistics (`apps/api/src/domain/statistics.ts`)

Transaction amounts in banking are skewed and heavy-tailed: a single extreme outlier inflates traditional mean and standard deviation, masking the very anomaly being hunted. TraceLedger therefore uses **median** and **Median Absolute Deviation (MAD)**:

$$\text{robustZ}(x) = \frac{0.6745 \cdot (x - \text{median})}{\text{MAD}}$$

If `MAD === 0`, the score safely resolves to `0` when `x === median` or `±6` depending on sign. Robust z-scores are computed across the analyzed customer population for transaction count, total volume, and median transaction size.

---

## 5. Hybrid Detection Layer (`apps/api/src/domain/detectors.ts` & `apps/api/src/ml/model.ts`)

TraceLedger combines three complementary detection mechanisms:

1. **Deterministic Pattern Rules (Explainable Typologies)**
   - **Structuring**: `>= 5` cash deposits in ₹8,000–₹9,999, scored by count, branch spread, and compressed time window.
   - **Smurfing**: `>= 8` small cash deposits (₹500–₹2,999) across `>= 3` branches, scored by deposit count, branch spread, and peak daily velocity.
   - **Layering**: `>= 2` inbound wires, `>= 2` outbound wires, `>= 3` counterparties, and `rapidFlowRatio >= 0.65`.
   - **Rapid Cash-Out**: `>= ₹5,000` cash deposited, `rapidCashOutRatio >= 0.72` within 48 hours, and `activeSpanDays <= 14`.
   - **Unusual Velocity**: `rolling24HourCount >= 6` or `countRobustZ >= 3`.

2. **MAD Statistical Outlier Detector (`general_anomaly`)**
   - Flags any customer where the largest absolute robust z-score across transaction count, total volume, or median amount is `>= 3`.

3. **Portable Balanced Random Forest (`apps/api/src/ml/model.ts`)**
   - Trained offline via `ml/train.py` on account-level aggregate features (sent/received counts, sums, means, standard deviations, maxima, unique counterparties, flow ratio, net flow, active steps).
   - `ml/train.py` compares a class-weighted logistic regression baseline against a balanced random forest using validation PR-AUC, selects an F1-optimal validation threshold, and exports the decision trees into portable JSON (`apps/api/src/ml/aml-account-risk-v1.json`).
   - Node.js evaluates the JSON trees directly at runtime—no Python runtime is needed when serving the API.
   - **Applicability Gate**: To prevent domain-shift errors from applying a transfer-network model to ordinary mixed retail accounts, ML inference runs only when a customer has **at least 20 wire transfers (`wire_in` + `wire_out`)** making up **at least 80% of their transactions**.

4. **Hybrid Ensemble (`detectHybridAnomalies`)**
   - For each customer, evaluates all six rule/statistical detectors plus the gated ML model and selects the candidate with the highest total feature contribution weight.

---

## 6. Risk Calibration & Policy Governance

Each candidate's score is calibrated from its evidence contributions:

$$\text{riskScore} = \text{round}(\text{clamp}(12 + \sum \text{contributions}, 0, 100))$$

The active `AmlPolicy` (configurable per request and validated by Zod so lower thresholds stay strictly below higher thresholds) maps scores and confidence to risk levels and actions:

| Dimension | Default Policy | Purpose |
| --- | --- | --- |
| `mediumRiskThreshold` | `35` | Score `>= 35` becomes `medium` risk |
| `highRiskThreshold` | `70` | Score `>= 70` becomes `high` risk |
| `reviewThreshold` | `60` | Score `>= 60` recommends `review` |
| `reportThreshold` | `85` | Score `>= 85` (with confidence) recommends `report` |
| `minimumReportConfidence` | `0.75` | Minimum confidence required for `report` |

Scores below `reviewThreshold` receive `monitor`. Every finding includes the top 5 linked transactions by amount, per-feature contributions, window bounds, and a statement that analyst validation is required.

---

## 7. Synthetic Demonstration Dataset (`apps/api/src/data/sample-data.ts`)

To make all investigations reproducible offline without real bank data, `createSampleDataset(now)` deterministically generates (via a fixed-seed linear congruential generator):
- **32 baseline customers** (`CUS-1001`–`CUS-1032`) across retail and business segments with normal card, ACH, and wire activity.
- **3 embedded AML scenarios**:
  - `CUS-4521` (Jordan Hale): 12 repeated cash deposits between ₹9,200 and ₹9,900 across 4 branches in 6 days (**structuring**).
  - `CUS-3108` (Northline Traders): 14 small cash deposits between ₹950 and ₹2,325 across 5 branches (**smurfing**).
  - `CUS-8842` (Orion Import Services): 6 alternating inbound/outbound wires across 6 counterparties and AE/SG jurisdictions (**layering**).

---

## 8. Express API & Report Drafting (`apps/api/src/app.ts`, `apps/api/src/reports/generator.ts`)

### Endpoints
- `GET /api/health` — Service health status (`traceledger-api`).
- `GET /api/examples` — Curated compliance example prompts.
- `GET /api/dataset/summary` — Summary counts and known demo patterns.
- `GET /api/dataset` — Full deterministic customer and transaction dataset.
- `GET /api/model` — Active model card metadata and provenance.
- `POST /api/investigations` — Runs `InvestigationAgent.analyze` with optional caller-supplied `transactions`, `customers`, and `policy`.
- `POST /api/reports` — Drafts an `executive_summary`, `case_narrative`, or `sar_review_brief` from a completed investigation.

### Safety & Fallbacks
- `x-powered-by` header disabled; JSON payload capped at `15mb`; collections capped at `100,000` records.
- Strict Zod schemas validate all requests and return structured `400` errors on invalid inputs.
- **Optional Gemini Drafting**: `POST /api/reports` uses `GEMINI_API_KEY` (server-side only) when configured; if missing, invalid, or unreachable, it falls back seamlessly to a deterministic local template engine (`deterministic-v1`) and labels the draft source clearly.

---

## 9. Enhanced Frontend Architecture (`apps/web`, Rebuilt from Scratch)

Instead of a single monolithic `App.tsx` and oversized stylesheet, the rebuilt UI uses a clean, modular feature architecture with an original **"Forensic Ledger Studio"** visual system:

```text
apps/web/src/
├── main.tsx
├── App.tsx                       # Shell, navigation, keyboard palette, global workspace state
├── api.ts                        # Typed API client with clear offline/validation error handling
├── formatters.ts                 # INR (en-IN) currency formatting & text localization
├── csv.ts                        # Client-side CSV parser & transaction schema validator
├── styles/
│   ├── tokens.css                # Typography, spacing, slate/indigo/emerald/crimson palette
│   ├── shell.css                 # Collapsible navigation rail, topbar, command palette
│   └── views.css                 # Forensic workbenches, interactive SVG charts, print/dossier views
├── components/
│   ├── ui.tsx                    # Accessible Button, Card, Badge, EmptyState, Skeleton primitives
│   ├── PlanFlowGraph.tsx         # Interactive SVG/node execution plan & skipped-tools inspector
│   ├── RiskWaterfall.tsx         # Score contribution waterfall vs. active policy thresholds
│   └── TransactionTimeline.tsx   # SVG threshold-band timeline & counterparty flow visualizer
└── features/
    ├── command/                  # Command Center: live filter preview chips, explicit run trigger, findings & evidence
    ├── investigations/           # Saved investigation history & instant reopen
    ├── review/                   # Human-gated Review Queue with analyst notes & status transitions
    ├── entities/                 # Customers & Transactions ledgers with cross-filtering & drill-down
    ├── datasets/                 # CSV import, schema validation feedback, coverage stats, demo reset
    ├── reports/                  # AI Report Studio + reviewer-confirmed PDF export (jsPDF)
    └── governance/               # Model Intelligence, Audit Trail filter feed, & Policy Settings
```

### Key UX & Functional Enhancements Over the Original UI
1. **Interactive Execution Plan Graph (`PlanFlowGraph`)**: Visualizes the agent's chosen tool chain alongside intentionally skipped tools; clicking any step inspects its input scope, duration, rationale, and output summary.
2. **Threshold & Velocity Timeline (`TransactionTimeline`)**: Renders an SVG scatter/bar chart of a flagged customer's transactions over time with a dashed ₹10,000 reporting threshold line (for structuring/smurfing) or directional wire flow summary (for layering), making suspicious clustering immediately visible.
3. **Score Contribution Waterfall (`RiskWaterfall`)**: Shows how the base score (`12`) plus each weighted feature contribution builds up to the final score, marked against the active policy's Medium, Review, High, and Report thresholds.
4. **Live Query Scope Preview**: Parses hints client-side (detected pattern/customer/days) into preview chips as the analyst types—while still enforcing explicit submission before any backend investigation runs.
5. **Analyst Review Notes**: Allows compliance analysts to attach brief review notes alongside `pending` / `in_review` / `resolved` transitions in the Review Queue and records them in the Audit Trail.
6. **Clean Modular Code & Full Accessibility**: Keyboard command palette (`Ctrl/Cmd+K` or `/`), focus-trapped mobile drawer, reduced-motion support, and strict separation of concerns across small, testable modules.

---

## 10. Verification, Testing & Measurability

- **Module-Level Tests**: Every backend and frontend module (`statistics`, `sample-data`, `features`, `detectors`, `ml/model`, `query-parser`, `planner`, `tools`, `engine`, `reports/generator`, `app`, plus `api`, `formatters`, `csv`, `ui`, visualization components, and workspace views) will have dedicated automated Vitest tests.
- **CI Pipeline**: `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on Node 22.
- **Measurability Policy**:
  - Runtime test counts, typecheck status, and build outputs reported in `README.md` will come directly from running `npm test`, `npm run typecheck`, and `npm run build` in this workspace.
  - Offline ML model evaluation metrics stored in `apps/api/src/ml/aml-account-risk-v1.json` originate from `ml/train.py` executed against the Kaggle IBM AMLSim Example Dataset (`anshankul/ibm-amlsim-example-dataset`). Because `data/raw/ibm-amlsim-example-dataset` is not bundled in this repository, those training metrics cannot be re-measured locally unless the raw Kaggle CSVs are downloaded and `.venv/Scripts/python ml/train.py` is re-run.
