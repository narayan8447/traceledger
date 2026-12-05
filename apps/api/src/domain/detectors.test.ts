import { describe, expect, it } from "vitest";
import type { Transaction } from "@traceledger/shared";
import { createSampleDataset } from "../data/sample-data";
import { engineerCustomerFeatures } from "./features";
import {
  detectHybridAnomalies,
  detectRequestedPattern,
  scoreCandidates,
  toFinding,
} from "./detectors";

describe("hybrid AML detectors", () => {
  const dataset = createSampleDataset(new Date("2026-07-25T00:00:00.000Z"));
  const features = engineerCustomerFeatures(dataset.transactions);

  it("detects structuring with explainable evidence and contributions", () => {
    const candidate = detectRequestedPattern(features, "structuring").find(
      (item) => item.customerId === "CUS-4521",
    );

    expect(candidate).toBeDefined();
    const finding = toFinding(scoreCandidates([candidate!])[0]!);
    expect(finding.riskLevel).toBe("high");
    expect(finding.evidence.join(" ")).toContain("sub-₹10,000");
    expect(finding.contributions.length).toBeGreaterThanOrEqual(3);
  });

  it("detects smurfing across branches", () => {
    const candidate = detectRequestedPattern(features, "smurfing").find(
      (item) => item.customerId === "CUS-3108",
    );
    expect(candidate?.evidence.join(" ")).toContain("branches");
  });

  it("detects layered inbound and outbound wires", () => {
    const candidate = detectRequestedPattern(features, "layering").find(
      (item) => item.customerId === "CUS-8842",
    );
    expect(candidate?.evidence.join(" ")).toContain("inbound");
  });

  it("detects rapid cash-out within 48 hours", () => {
    const rapidTransactions: Transaction[] = [
      {
        id: "TX-RC-1",
        customerId: "CUS-RAPID",
        timestamp: "2026-07-20T09:00:00.000Z",
        amount: 25_000,
        currency: "INR",
        type: "cash_deposit",
        country: "IN",
        segment: "retail",
        channel: "branch",
      },
      {
        id: "TX-RC-2",
        customerId: "CUS-RAPID",
        timestamp: "2026-07-20T18:00:00.000Z",
        amount: 22_000,
        currency: "INR",
        type: "wire_out",
        country: "IN",
        segment: "retail",
        channel: "online",
      },
    ];
    const rapidFeatures = engineerCustomerFeatures(rapidTransactions);
    const candidates = detectRequestedPattern(rapidFeatures, "rapid_cash_out");
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.pattern).toBe("rapid_cash_out");
  });

  it("retains the strongest candidate per customer in the hybrid ensemble", () => {
    const hybrid = detectHybridAnomalies(features);
    const ids = hybrid.map((item) => item.customerId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("CUS-4521");
    expect(ids).toContain("CUS-3108");
    expect(ids).toContain("CUS-8842");
  });
});
