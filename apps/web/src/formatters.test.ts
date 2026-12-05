import { describe, expect, it } from "vitest";
import { formatInr, formatSyncAge, localizeCurrencyText } from "./formatters";

describe("currency and date formatters", () => {
  it("formats amounts using the Indian rupee and lakh grouping", () => {
    expect(formatInr(114_700)).toBe("₹1,14,700");
    expect(formatInr(9_250.5)).toBe("₹9,250.5");
  });

  it("localizes currency references returned by the investigation API", () => {
    expect(
      localizeCurrencyText(
        "12 repeated sub-$10,000 deposits totalling USD 114,700",
      ),
    ).toBe("12 repeated sub-₹10,000 deposits totalling INR 114,700");

    expect(localizeCurrencyText("$114,700 deposited")).toBe(
      "₹1,14,700 deposited",
    );
  });

  it("formats elapsed sync ages cleanly", () => {
    const syncedAt = new Date("2026-07-26T10:00:00.000Z").getTime();
    expect(formatSyncAge(syncedAt, syncedAt + 20_000)).toBe("just now");
    expect(formatSyncAge(syncedAt, syncedAt + 2 * 60_000)).toBe("2 minutes ago");
    expect(formatSyncAge(syncedAt, syncedAt + 60 * 60_000)).toBe("1 hour ago");
  });
});
