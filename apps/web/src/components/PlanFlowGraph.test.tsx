import type { ExecutionPlan, ParsedQuery } from "@traceledger/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PlanFlowGraph } from "./PlanFlowGraph";

describe("PlanFlowGraph", () => {
  it("renders executed steps, inspector details, and skipped tool reasons", () => {
    const parsedQuery: ParsedQuery = {
      raw: "Find structuring patterns",
      intent: "pattern_search",
      pattern: "structuring",
      filters: {},
      confidence: 0.8,
      interpretation: "Run a targeted structuring search.",
    };
    const plan: ExecutionPlan = {
      intent: "pattern_search",
      rationale: "Run structuring tools only.",
      steps: [
        {
          id: "step-1",
          tool: "load_dataset",
          reason: "Load active records.",
          status: "completed",
          inputScope: "active dataset",
          durationMs: 2,
          outputSummary: "200 transactions loaded",
        },
        {
          id: "step-2",
          tool: "detect_pattern",
          reason: "Run structuring detector.",
          status: "completed",
          inputScope: "structuring",
          durationMs: 3,
          outputSummary: "1 structuring candidate detected",
        },
      ],
      skippedTools: [
        {
          tool: "selective_eda",
          reason: "Skipped because the query is targeted.",
        },
      ],
    };

    const markup = renderToStaticMarkup(
      <PlanFlowGraph plan={plan} parsedQuery={parsedQuery} loading={false} />,
    );

    expect(markup).toContain("Load dataset");
    expect(markup).toContain("Pattern detector");
    expect(markup).toContain("1 optional tools intentionally skipped");
    expect(markup).toContain("Selective EDA");
  });
});
