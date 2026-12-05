import type { ExecutionPlan, ParsedQuery } from "@traceledger/shared";
import { Check, ChevronRight, CircleDot, LoaderCircle, SkipForward } from "lucide-react";
import { useState } from "react";
import { localizeCurrencyText } from "../formatters";
import { TOOL_LABELS } from "../types";

export function PlanFlowGraph({
  plan,
  parsedQuery,
  loading,
}: {
  plan: ExecutionPlan;
  parsedQuery: ParsedQuery;
  loading: boolean;
}) {
  const [selectedStepId, setSelectedStepId] = useState<string>(
    plan.steps[0]?.id ?? "",
  );
  const activeStep =
    plan.steps.find((step) => step.id === selectedStepId) ?? plan.steps[0];

  return (
    <section className="tl-card tl-plan-panel" aria-label="Dynamic execution plan">
      <header className="tl-panel-header">
        <div>
          <span className="tl-kicker">Agent decision trace</span>
          <h2>Execution plan &amp; skipped tools</h2>
        </div>
        <span className={`tl-pill ${loading ? "tl-pill--running" : "tl-pill--ok"}`}>
          {loading ? <LoaderCircle className="spin" size={13} /> : <Check size={13} />}
          {loading ? "Running" : `${plan.steps.length} executed`}
        </span>
      </header>

      <div className="tl-interpretation">
        <CircleDot size={16} />
        <div>
          <span>Parsed intent · {parsedQuery.intent.replaceAll("_", " ")}</span>
          <strong>{localizeCurrencyText(parsedQuery.interpretation)}</strong>
        </div>
        <em>{Math.round(parsedQuery.confidence * 100)}%</em>
      </div>

      <p className="tl-plan-rationale">{localizeCurrencyText(plan.rationale)}</p>

      <div className="tl-flow-nodes" role="tablist" aria-label="Executed plan steps">
        {plan.steps.map((step, index) => (
          <div className="tl-flow-node-wrap" key={step.id}>
            <button
              type="button"
              role="tab"
              aria-selected={activeStep?.id === step.id}
              className={`tl-flow-node ${activeStep?.id === step.id ? "is-selected" : ""}`}
              onClick={() => setSelectedStepId(step.id)}
            >
              <span className="tl-flow-node__index">{index + 1}</span>
              <div>
                <strong>{TOOL_LABELS[step.tool]}</strong>
                <small>{step.durationMs ?? 1}ms</small>
              </div>
            </button>
            {index < plan.steps.length - 1 ? (
              <ChevronRight className="tl-flow-arrow" size={14} aria-hidden="true" />
            ) : null}
          </div>
        ))}
      </div>

      {activeStep ? (
        <div className="tl-step-inspector" role="tabpanel">
          <div className="tl-step-inspector__head">
            <strong>{TOOL_LABELS[activeStep.tool]}</strong>
            <span>Scope: {localizeCurrencyText(activeStep.inputScope)}</span>
          </div>
          <p>{localizeCurrencyText(activeStep.reason)}</p>
          <small>
            Output:{" "}
            {localizeCurrencyText(
              activeStep.outputSummary ?? "No output recorded",
            )}
          </small>
        </div>
      ) : null}

      {plan.skippedTools.length ? (
        <details className="tl-skipped-tools">
          <summary>
            <SkipForward size={14} />
            {plan.skippedTools.length} optional tools intentionally skipped
          </summary>
          <div className="tl-skipped-list">
            {plan.skippedTools.map((item) => (
              <div key={item.tool}>
                <span>{TOOL_LABELS[item.tool]}</span>
                <p>{localizeCurrencyText(item.reason)}</p>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </section>
  );
}
