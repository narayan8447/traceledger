import {
  type AmlPolicy,
  DEFAULT_AML_POLICY,
  type ModelMetadata,
} from "@traceledger/shared";
import {
  AlertTriangle,
  BrainCircuit,
  Check,
  Clock3,
  Database,
  FileCheck2,
  FileSearch,
  Filter,
  GitBranch,
  RefreshCw,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { EmptyState, ViewHeader } from "../../components/ui";
import { formatDateTime } from "../../formatters";
import type { AuditCategoryFilter, AuditEvent } from "../../types";

export function ModelIntelligenceView({
  model,
  loading,
  error,
  onRetry,
}: {
  model: ModelMetadata | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (!model) {
    return (
      <div className="tl-view">
        <ViewHeader
          eyebrow="Hybrid intelligence"
          title="Model intelligence"
          description="Validated model performance, training provenance, and governance controls."
          icon={BrainCircuit}
        />
        <section className="tl-card tl-panel-body tl-dependency-box" aria-live="polite">
          <div>
            <span className="tl-kicker">
              {loading ? "Connecting to model registry" : "Model registry unavailable"}
            </span>
            <h2>{loading ? "Loading model metadata" : "Model card could not be loaded"}</h2>
            <p>
              {loading
                ? "Retrieving the active model, validation metrics, and training provenance."
                : error ?? "The model registry did not return an active model card."}
            </p>
          </div>
          {!loading ? (
            <button className="tl-btn tl-btn--primary tl-btn--md" type="button" onClick={onRetry}>
              <RefreshCw size={15} /> Retry model
            </button>
          ) : null}
        </section>
      </div>
    );
  }

  const metrics = [
    ["Test precision", model.metrics.precision, "Relevant alerts"],
    ["Test recall", model.metrics.recall, "Detected positives"],
    ["PR-AUC", model.metrics.prAuc, "Imbalanced quality"],
    ["ROC-AUC", model.metrics.rocAuc, "Ranking quality"],
  ] as const;
  const maxImportance = Math.max(
    0.01,
    ...model.topFeatures.map((feature) => feature.importance),
  );

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Hybrid intelligence"
        title="Model intelligence"
        description="Transparent performance, provenance, and decision-support controls for the active AML model."
        icon={BrainCircuit}
        action={<span className="tl-live-badge">Active · v1</span>}
      />
      <section className="tl-card tl-model-hero">
        <div className="tl-model-hero__icon"><BrainCircuit size={26} /></div>
        <div>
          <span className="tl-kicker">Production artifact</span>
          <h2>{model.type}</h2>
          <p>{model.id}</p>
        </div>
        <div className="tl-model-threshold">
          <span>Decision threshold</span>
          <strong>{Math.round(model.decisionThreshold * 100)}%</strong>
          <small>Validated F1 {Math.round(model.metrics.f1 * 100)}%</small>
        </div>
      </section>

      <section className="tl-metrics-row">
        {metrics.map(([label, value, note]) => (
          <article className="tl-metric-card" key={label}>
            <span>{label}</span>
            <strong>{(value * 100).toFixed(1)}%</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>

      <section className="tl-analysis-columns">
        <article className="tl-card tl-panel-body">
          <header className="tl-panel-header">
            <div>
              <span className="tl-kicker">Explainability</span>
              <h2>Leading model features</h2>
            </div>
          </header>
          <div className="tl-feature-bars">
            {model.topFeatures.map((feature, index) => (
              <div className="tl-feature-bar" key={feature.feature}>
                <em>{String(index + 1).padStart(2, "0")}</em>
                <span>{feature.feature.replaceAll("_", " ")}</span>
                <div><i style={{ width: `${(feature.importance / maxImportance) * 100}%` }} /></div>
                <strong>{(feature.importance * 100).toFixed(1)}%</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="tl-card tl-panel-body">
          <header className="tl-panel-header">
            <div>
              <span className="tl-kicker">Training provenance</span>
              <h2>Validated and governed</h2>
            </div>
            <ShieldCheck size={19} />
          </header>
          <dl className="tl-provenance-list">
            <div><dt>Dataset</dt><dd>{model.dataset}</dd></div>
            <div><dt>Training accounts</dt><dd>{model.datasetAccounts.toLocaleString()}</dd></div>
            <div><dt>Transactions</dt><dd>{model.datasetTransactions.toLocaleString()}</dd></div>
            <div><dt>Applicability gate</dt><dd>≥20 wires &amp; ≥80% wire share</dd></div>
          </dl>
          <div className="tl-governance-note">
            <AlertTriangle size={16} />
            <p>
              Synthetic training data cannot establish criminal intent. Every escalation
              requires analyst review and institution-specific validation.
            </p>
          </div>
        </article>
      </section>
    </div>
  );
}

const AUDIT_CATEGORY_FILTERS = [
  { value: "all", label: "All", icon: Filter },
  { value: "investigation", label: "Investigation", icon: FileSearch },
  { value: "review", label: "Review", icon: FileCheck2 },
  { value: "dataset", label: "Dataset", icon: Database },
  { value: "policy", label: "Policy", icon: Settings },
  { value: "system", label: "System", icon: ShieldCheck },
] as const;

export function filterAuditEvents(
  events: AuditEvent[],
  category: AuditCategoryFilter,
): AuditEvent[] {
  return events.filter(
    (event) => category === "all" || event.category === category,
  );
}

export function countAuditEvents(
  events: AuditEvent[],
): Record<AuditCategoryFilter, number> {
  const counts: Record<AuditCategoryFilter, number> = {
    all: events.length,
    investigation: 0,
    review: 0,
    dataset: 0,
    policy: 0,
    system: 0,
  };
  for (const event of events) counts[event.category] += 1;
  return counts;
}

export function AuditTrailView({ events }: { events: AuditEvent[] }) {
  const [category, setCategory] = useState<AuditCategoryFilter>("all");
  const visible = useMemo(
    () => filterAuditEvents(events, category),
    [category, events],
  );
  const counts = useMemo(() => countAuditEvents(events), [events]);

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Control evidence"
        title="Audit trail"
        description="Review an append-only session record of investigations, dataset changes, review decisions, and policy updates."
        icon={GitBranch}
      />
      <section className="tl-card tl-panel-body">
        <div className="tl-toolbar">
          <div className="tl-segmented" aria-label="Audit event filters">
            {AUDIT_CATEGORY_FILTERS.map(({ value, label, icon: Icon }) => (
              <button
                type="button"
                className={category === value ? "is-active" : ""}
                key={value}
                onClick={() => setCategory(value)}
              >
                <Icon size={13} />
                <span>{label}</span>
                <em>{counts[value]}</em>
              </button>
            ))}
          </div>
          <span className="tl-toolbar-count">{visible.length} shown</span>
        </div>

        {visible.length ? (
          <div className="tl-audit-feed" role="feed" aria-label="Audit events">
            {visible.map((event) => (
              <article className="tl-audit-entry" key={event.id}>
                <div className="tl-audit-entry__head">
                  <span className={`tl-audit-cat tl-audit-cat--${event.category}`}>
                    {event.category}
                  </span>
                  <strong>{event.action}</strong>
                  <time dateTime={event.occurredAt}>
                    <Clock3 size={12} /> {formatDateTime(event.occurredAt)}
                  </time>
                </div>
                <p>{event.detail}</p>
                <footer>
                  <span>{event.actor}</span>
                  <code>{event.id}</code>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={GitBranch}
            title="No matching audit events"
            detail="Actions recorded in this category will appear here automatically."
          />
        )}
      </section>
    </div>
  );
}

export function PolicySettingsView({
  policy,
  onApply,
}: {
  policy: AmlPolicy;
  onApply: (policy: AmlPolicy) => void;
}) {
  const [draft, setDraft] = useState(policy);
  const [saved, setSaved] = useState(false);
  const valid =
    draft.mediumRiskThreshold < draft.highRiskThreshold &&
    draft.reviewThreshold <= draft.reportThreshold;

  const set = (key: keyof AmlPolicy, value: number) => {
    setSaved(false);
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    onApply(draft);
    setSaved(true);
  };

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Model governance"
        title="Policy settings"
        description="Control the advisory risk bands and escalation gates applied by the backend to every new investigation."
        icon={Settings}
      />
      <form className="tl-policy-grid" onSubmit={submit}>
        <section className="tl-card tl-panel-body">
          <span className="tl-kicker">Risk calibration</span>
          <h2>Risk bands</h2>
          <PolicyField
            label="Medium-risk threshold"
            detail="Scores at or above this value become medium risk."
            value={draft.mediumRiskThreshold}
            min={1}
            max={99}
            onChange={(value) => set("mediumRiskThreshold", value)}
          />
          <PolicyField
            label="High-risk threshold"
            detail="Scores at or above this value become high risk."
            value={draft.highRiskThreshold}
            min={1}
            max={100}
            onChange={(value) => set("highRiskThreshold", value)}
          />
        </section>

        <section className="tl-card tl-panel-body">
          <span className="tl-kicker">Escalation policy</span>
          <h2>Recommended actions</h2>
          <PolicyField
            label="Review threshold"
            detail="Scores at or above this value enter analyst review."
            value={draft.reviewThreshold}
            min={1}
            max={100}
            onChange={(value) => set("reviewThreshold", value)}
          />
          <PolicyField
            label="Report threshold"
            detail="Minimum score before a report can be recommended."
            value={draft.reportThreshold}
            min={1}
            max={100}
            onChange={(value) => set("reportThreshold", value)}
          />
          <PolicyField
            label="Minimum report confidence"
            detail="Required detector confidence for a report recommendation."
            value={Math.round(draft.minimumReportConfidence * 100)}
            min={0}
            max={100}
            suffix="%"
            onChange={(value) => set("minimumReportConfidence", value / 100)}
          />
        </section>

        <section className="tl-card tl-policy-footer">
          <ShieldCheck size={22} />
          <div>
            <span className="tl-kicker">Effective policy</span>
            <h2>Human approval remains mandatory</h2>
            <p>
              These thresholds change risk classification and recommendations, but
              TraceLedger never files a SAR/STR or closes a case autonomously.
            </p>
            {!valid ? (
              <span className="tl-policy-error">
                Lower-severity thresholds must remain below higher-severity thresholds.
              </span>
            ) : null}
          </div>
          <div className="tl-policy-actions">
            <button
              className="tl-btn tl-btn--secondary tl-btn--md"
              type="button"
              onClick={() => {
                setDraft(DEFAULT_AML_POLICY);
                setSaved(false);
              }}
            >
              Reset defaults
            </button>
            <button className="tl-btn tl-btn--primary tl-btn--md" disabled={!valid}>
              {saved ? <Check size={15} /> : null}
              {saved ? "Policy applied" : "Apply policy"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

function PolicyField({
  label,
  detail,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  detail: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="tl-policy-field">
      <div>
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <label className="tl-policy-number">
        <span className="sr-only">{label} value</span>
        <input
          type="number"
          aria-label={`${label} value`}
          min={min}
          max={max}
          value={value}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) {
              onChange(Math.min(max, Math.max(min, next)));
            }
          }}
        />
        {suffix ? <em>{suffix}</em> : null}
      </label>
    </div>
  );
}
