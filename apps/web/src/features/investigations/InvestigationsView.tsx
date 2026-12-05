import type { InvestigationResponse } from "@traceledger/shared";
import { ArrowRight, FileSearch, Search } from "lucide-react";
import { useState } from "react";
import { EmptyState, ViewHeader } from "../../components/ui";
import { formatDateTime } from "../../formatters";

export function InvestigationsView({
  history,
  onOpen,
}: {
  history: InvestigationResponse[];
  onOpen: (investigation: InvestigationResponse) => void;
}) {
  const [search, setSearch] = useState("");
  const visible = history.filter((investigation) => {
    const haystack = [
      investigation.investigationId,
      investigation.parsedQuery.raw,
      investigation.parsedQuery.intent,
      investigation.summary,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(search.toLowerCase());
  });

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Case intelligence"
        title="Investigations"
        description="Search completed agent runs, inspect their scope, and reopen the exact evidence and execution trace."
        icon={FileSearch}
      />
      <section className="tl-card tl-panel-body">
        <div className="tl-toolbar">
          <label className="tl-search-input">
            <Search size={16} />
            <input
              aria-label="Search investigations"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by query, intent, or investigation ID"
            />
          </label>
          <span className="tl-toolbar-count">{visible.length} recorded</span>
        </div>
        {visible.length ? (
          <div className="tl-list">
            {visible.map((investigation) => (
              <article className="tl-list-row" key={investigation.investigationId}>
                <div className="tl-list-row__icon">
                  <FileSearch size={17} />
                </div>
                <div className="tl-list-row__main">
                  <strong>{investigation.parsedQuery.raw}</strong>
                  <span>
                    {investigation.investigationId} ·{" "}
                    {formatDateTime(investigation.generatedAt)}
                  </span>
                  <p>{investigation.summary}</p>
                </div>
                <div className="tl-list-row__stats">
                  <span><strong>{investigation.metrics.flaggedEntities}</strong> flags</span>
                  <span><strong>{investigation.plan.steps.length}</strong> tools</span>
                </div>
                <button
                  className="tl-btn tl-btn--secondary tl-btn--sm"
                  type="button"
                  onClick={() => onOpen(investigation)}
                >
                  Open <ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={FileSearch}
            title="No matching investigations"
            detail="Run an investigation from the command center or change the search."
          />
        )}
      </section>
    </div>
  );
}
