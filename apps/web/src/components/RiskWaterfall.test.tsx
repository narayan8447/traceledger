import { DEFAULT_AML_POLICY, type RiskFinding } from "@traceledger/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RiskWaterfall } from "./RiskWaterfall";

describe("RiskWaterfall", () => {
  it("renders base prior, feature contributions, and active policy thresholds", () => {
    const finding: RiskFinding = {
      entityType: "customer",
      entityId: "CUS-4521",
      customerId: "CUS-4521",
      riskScore: 88,
      riskLevel: "high",
      pattern: "structuring",
      confidence: 0.92,
      aggregateAmount: 114_700,
      transactionCount: 12,
      windowStart: "2026-07-19T09:00:00.000Z",
      windowEnd: "2026-07-24T16:00:00.000Z",
      evidence: ["12 repeated sub-₹10,000 cash deposits"],
      contributions: [
        {
          feature: "near_threshold_cash_count",
          value: 12,
          contribution: 42,
          reason: "12 cash deposits fell between ₹8,000 and ₹9,999.",
        },
      ],
      explanation: "Flagged for structuring.",
      recommendedAction: "report",
      transactionIds: ["TX-1"],
      topTransactions: [],
    };

    const markup = renderToStaticMarkup(
      <RiskWaterfall finding={finding} policy={DEFAULT_AML_POLICY} />,
    );

    expect(markup).toContain("88/100");
    expect(markup).toContain("near threshold cash count");
    expect(markup).toContain("High 70");
    expect(markup).toContain("Report 85");
  });
});
