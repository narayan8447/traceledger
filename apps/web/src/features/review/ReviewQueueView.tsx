import type { RiskFinding } from "@traceledger/shared";
import { AlertTriangle, Check, FileCheck2, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { EmptyState, ViewHeader } from "../../components/ui";
import { findingReviewKey, formatInr, localizeCurrencyText } from "../../formatters";
import type { ReviewEntry, ReviewStatus } from "../../types";

export function ReviewQueueView({
  findings,
  reviews,
  onStatus,
  onNote,
}: {
  findings: RiskFinding[];
  reviews: Record<string, ReviewEntry>;
  onStatus: (finding: RiskFinding, status: ReviewStatus) => void;
  onNote: (finding: RiskFinding, note: string) => void;
}) {
  const [filter, setFilter] = useState<"open" | ReviewStatus>("open");
  const visible = findings.filter((finding) => {
    const status = reviews[findingReviewKey(finding)]?.status ?? "pending";
    return filter === "open" ? status !== "resolved" : status === filter;
  });
  const openCount = findings.filter(
    (finding) => (reviews[findingReviewKey(finding)]?.status ?? "pending") !== "resolved",
  ).length;

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Human decision gate"
        title="Review queue"
        description="Prioritise explainable findings, attach analyst notes, and resolve alerts without losing the evidence trail."
        icon={FileCheck2}
        action={
          <span className="tl-queue-pill">
            <AlertTriangle size={14} /> {openCount} open
          </span>
        }
      />
      <section className="tl-card tl-panel-body">
        <div className="tl-toolbar">
          <div className="tl-segmented" aria-label="Review queue filters">
            {(["open", "pending", "in_review", "resolved"] as const).map((value) => (
              <button
                type="button"
                className={filter === value ? "is-active" : ""}
                key={value}
                onClick={() => setFilter(value)}
              >
                {value.replaceAll("_", " ")}
              </button>
            ))}
          </div>
          <span className="tl-toolbar-count">{visible.length} shown</span>
        </div>

        {visible.length ? (
          <div className="tl-review-grid">
            {visible.map((finding) => {
              const key = findingReviewKey(finding);
              const entry = reviews[key] ?? { status: "pending" as ReviewStatus };
              const status = entry.status;
              return (
                <article className="tl-review-card" key={key}>
                  <div className="tl-review-card__top">
                    <div>
                      <span className="tl-kicker">
                        {finding.pattern.replaceAll("_", " ")}
                      </span>
                      <strong>{finding.customerId}</strong>
                    </div>
                    <span className={`tl-risk-badge tl-risk-badge--${finding.riskLevel}`}>
                      {finding.riskScore} · {finding.riskLevel}
                    </span>
                  </div>
                  <p>{localizeCurrencyText(finding.explanation)}</p>
                  <div className="tl-review-card__facts">
                    <span>{finding.transactionCount} tx</span>
                    <span>{formatInr(finding.aggregateAmount)}</span>
                    <span>{Math.round(finding.confidence * 100)}% confidence</span>
                  </div>
                  <label className="tl-review-note">
                    <span>Analyst note</span>
                    <input
                      type="text"
                      value={entry.note ?? ""}
                      onChange={(event) => onNote(finding, event.target.value)}
                      placeholder="Record rationale or escalation note..."
                    />
                  </label>
                  <div className="tl-review-card__foot">
                    <span className={`tl-status-chip tl-status-chip--${status}`}>
                      {status.replaceAll("_", " ")}
                    </span>
                    <div className="tl-review-card__btns">
                      {status !== "in_review" && status !== "resolved" ? (
                        <button
                          className="tl-btn tl-btn--secondary tl-btn--sm"
                          type="button"
                          onClick={() => onStatus(finding, "in_review")}
                        >
                          Start review
                        </button>
                      ) : null}
                      {status !== "resolved" ? (
                        <button
                          className="tl-btn tl-btn--primary tl-btn--sm"
                          type="button"
                          onClick={() => onStatus(finding, "resolved")}
                        >
                          <Check size={14} /> Resolve
                        </button>
                      ) : (
                        <button
                          className="tl-btn tl-btn--secondary tl-btn--sm"
                          type="button"
                          onClick={() => onStatus(finding, "pending")}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="Queue is clear"
            detail="No findings match this review state."
          />
        )}
      </section>
    </div>
  );
}
