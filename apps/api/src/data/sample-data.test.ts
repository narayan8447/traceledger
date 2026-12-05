import { describe, expect, it } from "vitest";
import { createSampleDataset } from "./sample-data";

describe("synthetic demonstration dataset", () => {
  const fixedNow = new Date("2026-07-25T00:00:00.000Z");

  it("is deterministic for a fixed timestamp", () => {
    const first = createSampleDataset(fixedNow);
    const second = createSampleDataset(fixedNow);

    expect(first.customers).toEqual(second.customers);
    expect(first.transactions).toEqual(second.transactions);
  });

  it("contains 35 customers including the three seeded AML scenarios", () => {
    const dataset = createSampleDataset(fixedNow);
    const ids = new Set(dataset.customers.map((customer) => customer.id));

    expect(dataset.customers).toHaveLength(35);
    expect(ids.has("CUS-4521")).toBe(true);
    expect(ids.has("CUS-3108")).toBe(true);
    expect(ids.has("CUS-8842")).toBe(true);
    expect(dataset.transactions.length).toBeGreaterThan(200);
  });
});
