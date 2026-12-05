export interface QueryHint {
  label: string;
  tone: "intent" | "filter" | "entity";
}

/** Extracts lightweight client-side preview hints before the user submits an investigation. */
export function extractQueryHints(rawQuery: string): QueryHint[] {
  const query = rawQuery.trim();
  if (query.length < 3) return [];

  const hints: QueryHint[] = [];
  const customerMatch = query.match(
    /\bcustomer(?:\s+id)?\s*(?:is|=|#|:)?\s*([a-z]*-?\d{2,})\b/i,
  );
  if (customerMatch?.[1]) {
    hints.push({ label: `Entity: ${customerMatch[1].toUpperCase()}`, tone: "entity" });
  }

  if (/\bstructur(?:e|ing|ed)\b/i.test(query)) {
    hints.push({ label: "Pattern: structuring", tone: "intent" });
  } else if (/\bsmurf(?:ing)?\b/i.test(query)) {
    hints.push({ label: "Pattern: smurfing", tone: "intent" });
  } else if (/\blayer(?:ing|ed)?\b/i.test(query)) {
    hints.push({ label: "Pattern: layering", tone: "intent" });
  } else if (/\brapid[\s-]*(?:cash[\s-]*)?out\b|\bcash[\s-]*out\b/i.test(query)) {
    hints.push({ label: "Pattern: rapid cash out", tone: "intent" });
  } else if (/\bvelocity\b/i.test(query)) {
    hints.push({ label: "Pattern: unusual velocity", tone: "intent" });
  } else if (/\b\d+\s*\+?\s*(?:or more\s+)?transactions?\b/i.test(query)) {
    hints.push({ label: "Route: threshold aggregation", tone: "intent" });
  } else if (/\bhigh[\s-]*risk|riskiest|rank\b/i.test(query)) {
    hints.push({ label: "Route: high-risk ranking", tone: "intent" });
  }

  const daysMatch = query.match(/\b(?:last|past|previous)\s+(\d{1,4})\s+days?\b/i);
  if (daysMatch?.[1]) {
    hints.push({ label: `Window: ${daysMatch[1]}d`, tone: "filter" });
  }

  const underMatch = query.match(/\b(?:under|below|less than)\s*[₹$]?\s*([\d,.]+\s*[km]?)\b/i);
  if (underMatch?.[1]) {
    hints.push({ label: `Below ₹${underMatch[1].trim()}`, tone: "filter" });
  }

  return hints;
}
