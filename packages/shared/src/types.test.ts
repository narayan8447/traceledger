import { describe, expect, it } from "vitest";
import { DEFAULT_AML_POLICY } from "./index";

describe("shared AML policy defaults", () => {
  it("defines strictly ordered default thresholds", () => {
    expect(DEFAULT_AML_POLICY.mediumRiskThreshold).toBeLessThan(
      DEFAULT_AML_POLICY.highRiskThreshold,
    );
    expect(DEFAULT_AML_POLICY.reviewThreshold).toBeLessThanOrEqual(
      DEFAULT_AML_POLICY.reportThreshold,
    );
    expect(DEFAULT_AML_POLICY.minimumReportConfidence).toBeGreaterThanOrEqual(0);
    expect(DEFAULT_AML_POLICY.minimumReportConfidence).toBeLessThanOrEqual(1);
  });
});
