import { afterEach, describe, expect, it } from "vitest";
import { InvestigationAgent } from "../agent/engine";
import { generateInvestigationReport } from "./generator";

describe("investigation report generator", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("produces a deterministic local draft when GEMINI_API_KEY is not set", async () => {
    delete process.env.GEMINI_API_KEY;
    const agent = new InvestigationAgent();
    const investigation = await agent.analyze(
      { query: "Find structuring patterns in the last 30 days" },
      new Date("2026-07-25T00:00:00.000Z"),
    );

    const report = await generateInvestigationReport({
      investigation,
      template: "case_narrative",
    });

    expect(report.source).toBe("local");
    expect(report.model).toBe("deterministic-v1");
    expect(report.investigationId).toBe(investigation.investigationId);
    expect(report.sections.length).toBe(4);
    expect(report.disclaimer).toContain("human compliance professional");
  });
});
