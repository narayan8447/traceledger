import { describe, expect, it } from "vitest";
import type { Transaction } from "@traceledger/shared";
import { createSampleDataset } from "../data/sample-data";
import { engineerCustomerFeatures } from "../domain/features";
import { getModelMetadata, scoreCustomerWithModel } from "./model";

describe("portable AML model", () => {
  it("exposes validated training provenance and metrics", () => {
    const metadata = getModelMetadata();
    expect(metadata.id).toBe("traceledger-ibm-amlsim-random-forest-v1");
    expect(metadata.type).toBe("balanced random forest");
    expect(metadata.datasetTransactions).toBe(1_323_234);
    expect(metadata.metrics.prAuc).toBeGreaterThan(0.85);
  });

  it("gates out incompatible mixed retail histories", () => {
    const sample = createSampleDataset(new Date("2026-07-25T00:00:00.000Z"));
    const feature = engineerCustomerFeatures(sample.transactions).find(
      (item) => item.customerId === "CUS-4521",
    );
    expect(feature).toBeDefined();
    expect(scoreCustomerWithModel(feature!).applicable).toBe(false);
    expect(scoreCustomerWithModel(feature!).flagged).toBe(false);
  });

  it("evaluates high-volume wire transfer histories when the applicability gate passes", () => {
    const wireTransactions: Transaction[] = Array.from({ length: 24 }, (_, i) => ({
      id: `TX-WIRE-${i + 1}`,
      customerId: "CUS-WIRE-TEST",
      timestamp: new Date(Date.UTC(2026, 6, 1 + Math.floor(i / 3), 10 + i % 3)).toISOString(),
      amount: i % 2 === 0 ? 45_000 + i * 2_000 : 12_000 + i * 500,
      currency: "INR",
      type: i % 2 === 0 ? "wire_in" : "wire_out",
      country: "SG",
      segment: "business",
      channel: "online",
      counterpartyId: `CP-${i + 1}`,
    }));
    const [feature] = engineerCustomerFeatures(wireTransactions);
    expect(feature).toBeDefined();
    const score = scoreCustomerWithModel(feature!);
    expect(score.applicable).toBe(true);
    expect(score.probability).toBeGreaterThanOrEqual(0);
    expect(score.probability).toBeLessThanOrEqual(1);
    expect(score.contributions.length).toBeGreaterThanOrEqual(4);
  });
});
