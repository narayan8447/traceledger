import type {
  AmlPolicy,
  DatasetResponse,
  InvestigationResponse,
  ModelMetadata,
  RiskFinding,
} from "@traceledger/shared";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  BrainCircuit,
  Check,
  ChevronRight,
  CircleDot,
  Database,
  FileSearch,
  Fingerprint,
  GitBranch,
  ListFilter,
  LockKeyhole,
  Network,
  RefreshCw,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  UploadCloud,
  Users,
} from "lucide-react";
import type { FormEvent } from "react";
import { PlanFlowGraph } from "../../components/PlanFlowGraph";
import { RiskWaterfall } from "../../components/RiskWaterfall";
import { TransactionTimeline } from "../../components/TransactionTimeline";
import { Button, Card, EmptyState, Skeleton } from "../../components/ui";
import { exportFindingsJson } from "../../csv";
import {
  dateSpan,
  formatCompactDate,
  formatInr,
  formatSyncAge,
  localizeCurrencyText,
} from "../../formatters";
import { extractQueryHints } from "../../query-hints";
import { TOOL_LABELS, type WorkspaceView } from "../../types";

const EXAMPLES = [
  "Find structuring patterns in the last 30 days",
  "Which customers made 10+ transactions under ₹10,000?",
  "Is customer ID 4521 suspicious?",
  "Analyse this dataset for suspicious activity",
];

interface CommandCenterProps {
  query: string;
  result: InvestigationResponse | null;
  selectedId: string | null;
  loading: boolean;
  error: string | null;
  policy: AmlPolicy;
  dataset: DatasetResponse | null;
  datasetName: string;
  datasetLoading: boolean;
  datasetError: string | null;
  lastSyncedAt: number | null;
  syncClock: number;
  modelMetadata: ModelMetadata | null;
  modelLoading: boolean;
  history: InvestigationResponse[];
  onQueryChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onPrepareExample: (example: string) => void;
  onResetQuery: () => void;
  onSelectFinding: (entityId: string) => void;
  onOpenInvestigation: (investigation: InvestigationResponse) => void;
  onSendToReview: (finding: RiskFinding) => void;
  onUploadClick: () => void;
  onNavigate: (view: WorkspaceView) => void;
  onRetry: () => void;
}

export function CommandCenter(props: CommandCenterProps) {
  const hints = extractQueryHints(props.query);
  const selected =
    props.result?.findings.find((f) => f.entityId === props.selectedId) ??
    props.result?.findings[0] ??
    null;

  return (
    <div className={props.result ? "tl-workspace-active" : undefined}>
      <div className="tl-command-grid">
        <div className="tl-command-main">
          <section className="tl-command-stage" aria-labelledby="command-heading">
            <div className="tl-intro">
              <span className="tl-eyebrow">
                <Sparkles size={13} /> Adaptive AML command
              </span>
              <h1>Investigate financial crime with inspectable evidence.</h1>
              <p>
                Ask a compliance question in plain language. TraceLedger selects only
                the analytical tools required, skips unnecessary work, and returns
                human-gated risk evidence.
              </p>
              <div className="tl-safeguard-strip" aria-label="Investigation safeguards">
                <span><ShieldCheck size={14} /> Human approval required</span>
                <span><GitBranch size={14} /> Execution trace logged</span>
              </div>
            </div>

            <Card className="tl-query-card">
              <div className="tl-query-card__head">
                <div className="tl-query-orb" aria-hidden="true">
                  <Network size={20} />
                </div>
                <div>
                  <h2 id="command-heading">Investigation query</h2>
                  <span>Analysis begins only after you select Investigate.</span>
                </div>
              </div>

              <form className="tl-query-form" onSubmit={props.onSubmit}>
                <Search size={18} aria-hidden="true" />
                <input
                  value={props.query}
                  onChange={(event) => props.onQueryChange(event.target.value)}
                  placeholder="e.g. Find structuring patterns in the last 30 days"
                  aria-label="Investigation query"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={props.loading}
                  disabled={props.query.trim().length < 3}
                  leadingIcon={<Fingerprint size={17} />}
                >
                  {props.loading ? "Investigating" : "Investigate"}
                </Button>
              </form>

              {hints.length ? (
                <div className="tl-query-hints" aria-label="Detected query scope preview">
                  <span>Detected scope:</span>
                  {hints.map((hint) => (
                    <em key={hint.label} className={`tl-hint tl-hint--${hint.tone}`}>
                      {hint.label}
                    </em>
                  ))}
                </div>
              ) : null}

              <div className="tl-examples">
                <span>Examples</span>
                {EXAMPLES.map((example) => (
                  <button
                    type="button"
                    key={example}
                    onClick={() => props.onPrepareExample(example)}
                  >
                    {shortenExample(example)}
                  </button>
                ))}
              </div>
            </Card>
          </section>

          <section className="tl-signal-tape" aria-label="Prepared investigation context">
            <div>
              <span>Prepared intent</span>
              <strong>
                {props.result?.parsedQuery.pattern?.replaceAll("_", " ") ??
                  "Awaiting query"}
              </strong>
              <small>Explicit run required</small>
            </div>
            <div>
              <span>Active scope</span>
              <strong>
                {props.result
                  ? `${props.result.decisionSummary.analyzedScope.transactions} transactions`
                  : props.datasetLoading
                    ? "Loading dataset"
                    : `${props.dataset?.transactions.length ?? 0} transactions ready`}
              </strong>
              <small>{props.dataset?.customers.length ?? 0} customer profiles</small>
            </div>
            <div>
              <span>Agent route</span>
              <strong>
                {props.result
                  ? `${props.result.plan.steps.length} selected tools`
                  : "Query-aware planning"}
              </strong>
              <small>Only relevant tools invoked</small>
            </div>
            <div>
              <span>Decision control</span>
              <strong>Human review required</strong>
              <small>No autonomous filing</small>
            </div>
          </section>

          <section className="tl-shortcuts" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading">Quick actions</h2>
            <div className="tl-shortcuts__grid">
              <button type="button" onClick={props.onResetQuery}>
                <span><CircleDot size={17} /></span>
                <div>
                  <strong>New investigation</strong>
                  <small>Clear and start fresh</small>
                </div>
                <ChevronRight size={15} />
              </button>
              <button type="button" onClick={props.onUploadClick}>
                <span><UploadCloud size={17} /></span>
                <div>
                  <strong>Upload CSV</strong>
                  <small>Import transaction records</small>
                </div>
                <ChevronRight size={15} />
              </button>
              <button type="button" onClick={() => props.onNavigate("customers")}>
                <span><Users size={17} /></span>
                <div>
                  <strong>Customers</strong>
                  <small>Inspect entity ledger</small>
                </div>
                <ChevronRight size={15} />
              </button>
              <button type="button" onClick={() => props.onNavigate("review")}>
                <span><Bell size={17} /></span>
                <div>
                  <strong>Review queue</strong>
                  <small>Manage open findings</small>
                </div>
                <ChevronRight size={15} />
              </button>
              <button type="button" onClick={() => props.onNavigate("model")}>
                <span><BrainCircuit size={17} /></span>
                <div>
                  <strong>Model card</strong>
                  <small>Inspect holdout metrics</small>
                </div>
                <ChevronRight size={15} />
              </button>
            </div>
          </section>
        </div>

        <aside className="tl-command-rail" aria-label="Command center status">
          <section className="tl-readiness-card" aria-label="Investigation readiness">
            <div className="tl-readiness-card__head">
              <div className="tl-readiness-card__icon">
                <Fingerprint size={20} />
              </div>
              <div>
                <span>System readiness</span>
                <h2>Ready to analyse</h2>
              </div>
              <em className="tl-live-badge">Live</em>
            </div>
            <dl>
              <div>
                <dt><Network size={14} /> Intent parser</dt>
                <dd>Ready</dd>
              </div>
              <div>
                <dt><BrainCircuit size={14} /> Analytical tools</dt>
                <dd>{Object.keys(TOOL_LABELS).length} available</dd>
              </div>
              <div>
                <dt><Route size={14} /> Planner</dt>
                <dd>Query-aware</dd>
              </div>
              <div>
                <dt><Database size={14} /> Model registry</dt>
                <dd>
                  {props.modelMetadata
                    ? "Active"
                    : props.modelLoading
                      ? "Connecting"
                      : "Unavailable"}
                </dd>
              </div>
              <div>
                <dt><ShieldCheck size={14} /> Escalation mode</dt>
                <dd>Human gated</dd>
              </div>
            </dl>
          </section>

          <section className="tl-rail-card">
            <div className="tl-rail-card__head">
              <ShieldCheck size={18} />
              <div>
                <span>Governance</span>
                <h3>Controls active</h3>
              </div>
            </div>
            <p>Every escalation requires qualified analyst review before export or filing.</p>
            <button
              type="button"
              className="tl-text-link"
              onClick={() => props.onNavigate("policy")}
            >
              Configure policy <ArrowRight size={14} />
            </button>
          </section>

          <section className="tl-rail-card">
            <span className="tl-kicker">Recent activity</span>
            <div className="tl-recent-list">
              {props.history.slice(0, 2).map((item) => (
                <button
                  type="button"
                  key={item.investigationId}
                  onClick={() => props.onOpenInvestigation(item)}
                >
                  <strong>{item.investigationId}</strong>
                  <small>
                    {item.parsedQuery.pattern?.replaceAll("_", " ") ??
                      item.parsedQuery.intent.replaceAll("_", " ")}
                  </small>
                  <em>{formatCompactDate(item.generatedAt)}</em>
                </button>
              ))}
              <div className="tl-recent-sync">
                <strong>
                  {props.datasetLoading
                    ? "Dataset syncing"
                    : props.datasetError
                      ? "Dataset unavailable"
                      : "Dataset ready"}
                </strong>
                <small>{props.datasetName}</small>
                <em>
                  {props.lastSyncedAt
                    ? formatSyncAge(props.lastSyncedAt, props.syncClock)
                    : "Waiting for sync"}
                </em>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {props.error ? (
        <section className="tl-error-banner" role="alert">
          <AlertTriangle size={19} />
          <div>
            <strong>Investigation interrupted</strong>
            <span>{props.error}</span>
          </div>
          <Button onClick={props.onRetry} leadingIcon={<RefreshCw size={15} />}>
            Retry
          </Button>
        </section>
      ) : null}

      {props.loading && !props.result ? (
        <div className="tl-loading-grid" aria-label="Loading investigation">
          <Skeleton />
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      ) : null}

      {props.result ? (
        <div className="tl-results-stack">
          <AgentDecisionPanel result={props.result} />
          <MetricsRow result={props.result} />

          <div className="tl-analysis-columns">
            <div className="tl-analysis-col">
              <PlanFlowGraph
                plan={props.result.plan}
                parsedQuery={props.result.parsedQuery}
                loading={props.loading}
              />
              <FindingsTable
                findings={props.result.findings}
                selectedId={selected?.entityId ?? null}
                onSelect={props.onSelectFinding}
              />
            </div>

            <div className="tl-analysis-col">
              <RiskOverview findings={props.result.findings} />
              <EvidencePanel
                finding={selected}
                policy={props.policy}
                onSendToReview={props.onSendToReview}
              />
            </div>
          </div>

          {props.result.eda ? <EdaPanel result={props.result} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function AgentDecisionPanel({ result }: { result: InvestigationResponse }) {
  const decision = result.decisionSummary;
  return (
    <section className="tl-card tl-decision-panel" aria-label="Agent execution summary">
      <header className="tl-panel-header">
        <div>
          <span className="tl-kicker">Query-aware execution</span>
          <h2>What TraceLedger decided—and why</h2>
        </div>
        <span className="tl-pill tl-pill--ok">
          <Check size={13} /> {decision.selectedTools.length} tools selected
        </span>
      </header>

      <div className="tl-decision-grid">
        <article className="tl-decision-box">
          <Target size={16} />
          <div>
            <span>User request</span>
            <strong>{localizeCurrencyText(decision.userRequest)}</strong>
            <p>{localizeCurrencyText(decision.strategy)}</p>
          </div>
        </article>

        <article className="tl-decision-box">
          <ListFilter size={16} />
          <div>
            <span>Detected context</span>
            <div className="tl-chip-list">
              <em>{decision.detectedIntent.replaceAll("_", " ")}</em>
              {decision.targetPattern ? (
                <em>{decision.targetPattern.replaceAll("_", " ")}</em>
              ) : null}
              {decision.targetEntity ? <em>{decision.targetEntity}</em> : null}
              {decision.appliedFilters.map((filter) => (
                <em key={`${filter.field}-${filter.value}`}>
                  {filter.field.replaceAll(/([A-Z])/g, " $1")} ·{" "}
                  {localizeCurrencyText(filter.value)}
                </em>
              ))}
              {!decision.appliedFilters.length ? <em>full dataset scope</em> : null}
            </div>
          </div>
        </article>

        <article className="tl-decision-box">
          <Route size={16} />
          <div>
            <span>Scoped execution</span>
            <strong>
              {decision.inputScope.transactions.toLocaleString()} →{" "}
              {decision.analyzedScope.transactions.toLocaleString()} transactions
            </strong>
            <div className="tl-scope-bar">
              <i
                style={{
                  width: `${Math.max(4, 100 - decision.analyzedScope.reductionPercent)}%`,
                }}
              />
            </div>
            <p>
              {decision.analyzedScope.reductionPercent}% reduced ·{" "}
              {decision.analyzedScope.customers} customers ·{" "}
              {decision.skippedToolCount} tools skipped
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}

function MetricsRow({ result }: { result: InvestigationResponse }) {
  const items = [
    {
      label: "Transactions scoped",
      value: result.metrics.analyzedTransactions.toLocaleString(),
      note: `${result.metrics.inputTransactions} available`,
    },
    {
      label: "Entities analysed",
      value: result.metrics.analyzedCustomers.toLocaleString(),
      note: "query-specific scope",
    },
    {
      label: "High-risk findings",
      value: result.metrics.highRiskEntities.toString(),
      note: `${result.metrics.flaggedEntities} total flagged`,
    },
    {
      label: "Agent runtime",
      value: `${result.metrics.executionTimeMs}ms`,
      note: `${result.plan.steps.length} tools invoked`,
    },
  ];
  return (
    <section className="tl-metrics-row" aria-label="Investigation metrics">
      {items.map((item) => (
        <article className="tl-metric-card" key={item.label}>
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.note}</small>
        </article>
      ))}
    </section>
  );
}

function FindingsTable({
  findings,
  selectedId,
  onSelect,
}: {
  findings: RiskFinding[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="tl-card tl-findings-panel">
      <header className="tl-panel-header">
        <div>
          <span className="tl-kicker">Prioritised results</span>
          <h2>Suspicious entities</h2>
        </div>
        <Button
          disabled={!findings.length}
          onClick={() => exportFindingsJson(findings)}
          leadingIcon={<UploadCloud size={15} />}
        >
          Export evidence
        </Button>
      </header>
      {findings.length ? (
        <div className="tl-table-wrap">
          <table className="tl-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Risk</th>
                <th>Pattern</th>
                <th>Activity</th>
                <th>Action</th>
                <th aria-label="Inspect" />
              </tr>
            </thead>
            <tbody>
              {findings.map((finding) => (
                <tr
                  key={finding.entityId}
                  className={selectedId === finding.entityId ? "is-selected" : ""}
                  onClick={() => onSelect(finding.entityId)}
                >
                  <td>
                    <strong>{finding.customerId}</strong>
                    <span>{finding.transactionCount} transactions</span>
                  </td>
                  <td>
                    <span className={`tl-risk-badge tl-risk-badge--${finding.riskLevel}`}>
                      {finding.riskScore} · {finding.riskLevel}
                    </span>
                  </td>
                  <td>
                    <strong>{finding.pattern.replaceAll("_", " ")}</strong>
                    <span>{Math.round(finding.confidence * 100)}% confidence</span>
                  </td>
                  <td>
                    <strong>{formatInr(finding.aggregateAmount)}</strong>
                    <span>{dateSpan(finding)}</span>
                  </td>
                  <td>
                    <span className="tl-action-tag">{finding.recommendedAction}</span>
                  </td>
                  <td><ChevronRight size={15} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No entities crossed the current evidence threshold"
          detail="Try broadening the date range or asking for a different pattern."
        />
      )}
    </section>
  );
}

function RiskOverview({ findings }: { findings: RiskFinding[] }) {
  const high = findings.filter((f) => f.riskLevel === "high").length;
  const medium = findings.filter((f) => f.riskLevel === "medium").length;
  const low = findings.filter((f) => f.riskLevel === "low").length;
  const total = Math.max(1, findings.length);

  return (
    <section className="tl-card tl-risk-overview">
      <header className="tl-panel-header">
        <div>
          <span className="tl-kicker">Population view</span>
          <h2>Risk distribution</h2>
        </div>
        <BarChart3 size={18} />
      </header>
      <div className="tl-risk-summary-bars">
        <div>
          <span>High risk</span>
          <div><i className="tone-high" style={{ width: `${(high / total) * 100}%` }} /></div>
          <strong>{high}</strong>
        </div>
        <div>
          <span>Medium risk</span>
          <div><i className="tone-medium" style={{ width: `${(medium / total) * 100}%` }} /></div>
          <strong>{medium}</strong>
        </div>
        <div>
          <span>Low risk</span>
          <div><i className="tone-low" style={{ width: `${(low / total) * 100}%` }} /></div>
          <strong>{low}</strong>
        </div>
      </div>
    </section>
  );
}

function EvidencePanel({
  finding,
  policy,
  onSendToReview,
}: {
  finding: RiskFinding | null;
  policy: AmlPolicy;
  onSendToReview: (finding: RiskFinding) => void;
}) {
  if (!finding) {
    return (
      <aside className="tl-card tl-evidence-panel">
        <EmptyState
          icon={FileSearch}
          title="Select a finding"
          detail="Evidence, timeline, and score waterfall will appear here."
        />
      </aside>
    );
  }

  return (
    <aside className="tl-card tl-evidence-panel">
      <div className="tl-evidence-head">
        <div>
          <span className="tl-kicker">Why this was flagged</span>
          <h2>{finding.customerId}</h2>
        </div>
        <div className={`tl-score-badge tl-score-badge--${finding.riskLevel}`}>
          <strong>{finding.riskScore}</strong>
          <span>/100</span>
        </div>
      </div>

      <span className={`tl-risk-banner tl-risk-banner--${finding.riskLevel}`}>
        <AlertTriangle size={15} />
        {finding.riskLevel} risk · {finding.pattern.replaceAll("_", " ")} ·{" "}
        {Math.round(finding.confidence * 100)}% confidence
      </span>

      <p className="tl-explanation">{localizeCurrencyText(finding.explanation)}</p>

      <div className="tl-evidence-facts">
        {finding.evidence.map((fact) => (
          <div key={fact}>
            <Check size={14} />
            <span>{localizeCurrencyText(fact)}</span>
          </div>
        ))}
      </div>

      <TransactionTimeline finding={finding} />
      <RiskWaterfall finding={finding} policy={policy} />

      <div className="tl-evidence-actions">
        <Button
          onClick={() => exportFindingsJson([finding])}
          leadingIcon={<UploadCloud size={15} />}
        >
          Export
        </Button>
        <Button
          variant="primary"
          onClick={() => onSendToReview(finding)}
          trailingIcon={<ArrowRight size={15} />}
        >
          Send to review
        </Button>
      </div>

      <p className="tl-human-note">
        <LockKeyhole size={13} /> Recommendation is advisory. Analyst approval is required.
      </p>
    </aside>
  );
}

function EdaPanel({ result }: { result: InvestigationResponse }) {
  if (!result.eda) return null;
  return (
    <section className="tl-card tl-eda-panel">
      <header className="tl-panel-header">
        <div>
          <span className="tl-kicker">Selective EDA</span>
          <h2>Dataset baseline &amp; quality</h2>
        </div>
        <span className="tl-pill tl-pill--ok"><Check size={13} /> Quality checked</span>
      </header>
      <div className="tl-eda-metrics">
        <div><span>Total volume</span><strong>{formatInr(result.eda.totalVolume)}</strong></div>
        <div><span>Median amount</span><strong>{formatInr(result.eda.medianAmount)}</strong></div>
        <div><span>Customer count</span><strong>{result.eda.customerCount}</strong></div>
        <div>
          <span>Quality issues</span>
          <strong>
            {Object.values(result.eda.dataQuality).reduce((a, b) => a + b, 0)}
          </strong>
        </div>
      </div>
      <div className="tl-eda-charts">
        <DistributionChart title="Transaction mix" data={result.eda.typeDistribution} />
        <DistributionChart title="Country distribution" data={result.eda.countryDistribution} />
      </div>
    </section>
  );
}

function DistributionChart({
  title,
  data,
}: {
  title: string;
  data: Record<string, number>;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const total = Math.max(1, entries.reduce((sum, [, count]) => sum + count, 0));
  return (
    <article className="tl-dist-chart">
      <div className="tl-dist-chart__head">
        <strong>{title}</strong>
        <span>{total.toLocaleString()} records</span>
      </div>
      <div className="tl-dist-chart__rows">
        {entries.slice(0, 6).map(([label, count]) => (
          <div key={label}>
            <span>{label.replaceAll("_", " ")}</span>
            <div><i style={{ width: `${Math.max(4, (count / total) * 100)}%` }} /></div>
            <strong>{Math.round((count / total) * 100)}%</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function shortenExample(example: string): string {
  if (example.includes("structuring")) return "Structuring · 30 days";
  if (example.includes("10+")) return "10+ under ₹10k";
  if (example.includes("4521")) return "Customer 4521";
  return "Broad AML scan";
}
