import { describe, expect, it } from "vitest";
import { extractQueryHints } from "./query-hints";

describe("client-side query hints", () => {
  it("extracts pattern and window hints for structuring queries", () => {
    const hints = extractQueryHints("Find structuring patterns in the last 30 days");
    expect(hints.map((h) => h.label)).toEqual([
      "Pattern: structuring",
      "Window: 30d",
    ]);
  });

  it("extracts entity hints for single-customer queries", () => {
    const hints = extractQueryHints("Is customer ID 4521 suspicious?");
    expect(hints).toEqual([{ label: "Entity: 4521", tone: "entity" }]);
  });
});
