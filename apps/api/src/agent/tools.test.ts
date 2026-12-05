import { describe, expect, it } from "vitest";
import { DEFAULT_AML_POLICY } from "@traceledger/shared";
import { createSampleDataset } from "../data/sample-data";
import { parseQuery } from "./query-parser";
import { toolRegistry, type AgentContext } from "./tools";

function createContext(query: string): AgentContext {
  const now = new Date("2026-07-25T00:00:00.000Z");
  const sample = createSampleDataset(now);
  return {
    parsed: parseQuery(query, now),
    policy: DEFAULT_AML_POLICY,
    sourceTransactions: sample.transactions,
    sourceCustomers: sample.customers,
    transactions: [],
    customers: [],
    features: [],
    candidates: [],
    scoredCandidates: [],
    findings: [],
  };
}

describe("agent tool registry", () => {
  it("loads, filters, and isolates a single customer", async () => {
    const context = createContext("Is customer ID 4521 suspicious?");
    await toolRegistry.load_dataset(context);
    const lookup = await toolRegistry.lookup_customer(context);

    expect(lookup.outputSummary).toContain("CUS-4521");
    expect(context.customers).toHaveLength(1);
    expect(context.transactions.every((tx) => tx.customerId === "CUS-4521")).toBe(
      true,
    );
  });

  it("handles unknown customer lookups cleanly", async () => {
    const context = createContext("Is customer ID 9999 suspicious?");
    await toolRegistry.load_dataset(context);
    const lookup = await toolRegistry.lookup_customer(context);

    expect(lookup.outputSummary).toContain("No customer matched");
    expect(context.customers).toHaveLength(0);
    expect(context.transactions).toHaveLength(0);
  });

  it("computes selective EDA distributions and quality checks", async () => {
    const context = createContext("Analyse this dataset");
    await toolRegistry.load_dataset(context);
    await toolRegistry.selective_eda(context);

    expect(context.eda).toBeDefined();
    expect(context.eda?.customerCount).toBe(35);
    expect(context.eda?.dataQuality.duplicateTransactionIds).toBe(0);
  });
});
