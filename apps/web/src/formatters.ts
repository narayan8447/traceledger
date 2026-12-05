import type { RiskFinding } from "@traceledger/shared";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatInr(value: number): string {
  return inrFormatter.format(value);
}

export function localizeCurrencyText(value: string): string {
  return value
    .replace(/\bUSD\b/g, "INR")
    .replace(/\$(\d[\d,]*(?:\.\d+)?)/g, (_match, amount: string) =>
      formatInr(Number(amount.replaceAll(",", ""))),
    )
    .replaceAll("$", "₹");
}

export function formatSyncAge(lastSyncedAt: number, now: number): string {
  const elapsedSeconds = Math.max(0, Math.floor((now - lastSyncedAt) / 1_000));
  if (elapsedSeconds < 60) return "just now";
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) {
    return `${elapsedMinutes} ${elapsedMinutes === 1 ? "minute" : "minutes"} ago`;
  }
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `${elapsedHours} ${elapsedHours === 1 ? "hour" : "hours"} ago`;
  }
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays} ${elapsedDays === 1 ? "day" : "days"} ago`;
}

export function formatCompactDate(timestamp: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function dateSpan(finding: RiskFinding): string {
  const start = new Date(finding.windowStart);
  const end = new Date(finding.windowEnd);
  const days = Math.max(
    1,
    Math.ceil((end.getTime() - start.getTime()) / 86_400_000) + 1,
  );
  return `${days} day${days === 1 ? "" : "s"}`;
}

export function findingReviewKey(finding: RiskFinding): string {
  return `${finding.customerId}:${finding.pattern}`;
}
