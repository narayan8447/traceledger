import type { DatasetResponse } from "@traceledger/shared";
import { Database, RefreshCw, UploadCloud } from "lucide-react";
import { ViewHeader } from "../../components/ui";
import type { WorkspaceView } from "../../types";

export function DatasetsView({
  dataset,
  datasetName,
  imported,
  onImport,
  onReset,
}: {
  dataset: DatasetResponse | null;
  datasetName: string;
  imported: boolean;
  onImport: () => void;
  onReset: () => void;
}) {
  const countries = new Set(
    (dataset?.transactions ?? []).map((tx) => tx.country),
  ).size;
  const dateValues = (dataset?.transactions ?? [])
    .map((tx) => tx.timestamp)
    .sort();
  const dateSpanText =
    dateValues.length >= 2
      ? `${Math.max(
          1,
          Math.ceil(
            (new Date(dateValues.at(-1)!).getTime() -
              new Date(dateValues[0]!).getTime()) /
              86_400_000,
          ) + 1,
        )} days`
      : "—";

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Data operations"
        title="Datasets"
        description="Manage the active investigation dataset, inspect coverage, and switch between imported CSVs and synthetic demo data."
        icon={Database}
        action={
          <button className="tl-btn tl-btn--primary tl-btn--md" type="button" onClick={onImport}>
            <UploadCloud size={15} /> Import CSV
          </button>
        }
      />

      <section className="tl-card tl-dataset-hero">
        <div className="tl-dataset-hero__icon"><Database size={24} /></div>
        <div>
          <span className="tl-kicker">Active dataset</span>
          <h2>{datasetName}</h2>
          <p>{dataset?.source ?? "Loading dataset metadata…"}</p>
        </div>
        <span className="tl-live-badge">Active</span>
      </section>

      <section className="tl-metrics-row">
        <article className="tl-metric-card">
          <span>Transactions</span>
          <strong>{(dataset?.transactions.length ?? 0).toLocaleString()}</strong>
          <small>validated records</small>
        </article>
        <article className="tl-metric-card">
          <span>Customers</span>
          <strong>{(dataset?.customers.length ?? 0).toLocaleString()}</strong>
          <small>unique entities</small>
        </article>
        <article className="tl-metric-card">
          <span>Countries</span>
          <strong>{countries}</strong>
          <small>jurisdictions</small>
        </article>
        <article className="tl-metric-card">
          <span>Date coverage</span>
          <strong>{dateSpanText}</strong>
          <small>observed window</small>
        </article>
      </section>

      <section className="tl-card tl-panel-body">
        <div className="tl-dataset-actions">
          <article>
            <UploadCloud size={20} />
            <div>
              <strong>Import transaction CSV</strong>
              <span>
                Validates IDs, timestamps, amounts, types, channels, and segments before analysis.
              </span>
            </div>
            <button className="tl-btn tl-btn--secondary tl-btn--sm" type="button" onClick={onImport}>
              Choose file
            </button>
          </article>
          <article>
            <RefreshCw size={20} />
            <div>
              <strong>Restore synthetic demo</strong>
              <span>
                Reload the deterministic dataset containing structuring, smurfing, and layering scenarios.
              </span>
            </div>
            <button
              className="tl-btn tl-btn--secondary tl-btn--sm"
              type="button"
              disabled={!imported}
              onClick={onReset}
            >
              Restore
            </button>
          </article>
        </div>
      </section>
    </div>
  );
}

export function DatasetDependencyView({
  view,
  loading,
  error,
  onRetry,
  onImport,
}: {
  view: Exclude<WorkspaceView, "command">;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onImport: () => void;
}) {
  const title =
    view === "customers"
      ? "Customers"
      : view === "transactions"
        ? "Transactions"
        : "Datasets";
  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Data dependency"
        title={title}
        description="This workspace requires the active customer and transaction dataset."
        icon={Database}
      />
      <section className="tl-card tl-panel-body tl-dependency-box">
        <div>
          <span className="tl-kicker">{loading ? "Connecting" : "Dataset unavailable"}</span>
          <h2>{loading ? "Loading active dataset" : "Reconnect data services"}</h2>
          <p>
            {loading
              ? "Customer and transaction records will appear as soon as the API responds."
              : error ?? "The active dataset could not be loaded."}
          </p>
        </div>
        {!loading ? (
          <div className="tl-dependency-actions">
            <button className="tl-btn tl-btn--primary tl-btn--md" type="button" onClick={onRetry}>
              <RefreshCw size={15} /> Retry dataset
            </button>
            <button className="tl-btn tl-btn--secondary tl-btn--md" type="button" onClick={onImport}>
              <UploadCloud size={15} /> Import CSV
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
