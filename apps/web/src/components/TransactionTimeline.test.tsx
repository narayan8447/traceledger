import type { RiskFinding } from "@traceledger/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TransactionTimeline } from "./TransactionTimeline";

describe("TransactionTimeline", () => {
  it("renders an SVG timeline with the ₹10,000 threshold for structuring findings", () => {
    const finding: RiskFinding = {
      entityType: "customer",
      entityId: "CUS-4521",
      customerId: "CUS-4521",
      riskScore: 88,
      riskLevel: "high",
      pattern: "structuring",
      confidence: 0.92,
      aggregateAmount: 19_500,
      transactionCount: 2,
      windowStart: "2026-07-20T09:00:00.000Z",
      windowEnd: "2026-07-21T09:00:00.000Z",
      evidence: [],
      contributions: [],
      explanation: "Structuring",
      recommendedAction: "report",
      transactionIds: ["TX-1", "TX-2"],
      topTransactions: [
        {
          id: "TX-1",
          timestamp: "2026-07-20T09:00:00.000Z",
          amount: 9_600,
          currency: "INR",
          type: "cash_deposit",
          country: "US",
        },
        {
          id: "TX-2",
          timestamp: "2026-07-21T09:00:00.000Z",
          amount: 9_900,
          currency: "INR",
          type: "cash_deposit",
          country: "US",
        },
      ],
    };

    const markup = renderToStaticMarkup(<TransactionTimeline finding={finding} />);
    expect(markup).toContain("<svg");
    expect(markup).toContain("₹10,000");
    expect(markup).toContain("TX-1");
  });
});
