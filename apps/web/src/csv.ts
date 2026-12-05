import type { Customer, RiskFinding, Transaction } from "@traceledger/shared";

const TRANSACTION_TYPES = new Set<Transaction["type"]>([
  "cash_deposit",
  "cash_withdrawal",
  "wire_in",
  "wire_out",
  "card",
  "ach",
]);

export function parseTransactionsCsv(source: string): Transaction[] {
  const rows = parseCsvRows(source);
  if (rows.length < 2) {
    throw new Error("CSV must contain a header and at least one transaction.");
  }
  const headers = (rows[0] ?? []).map((header) =>
    header.trim().toLowerCase().replaceAll(" ", "_"),
  );
  const get = (row: string[], ...names: string[]) => {
    const index = names
      .map((name) => headers.indexOf(name))
      .find((candidate) => candidate >= 0);
    return index === undefined ? "" : (row[index] ?? "").trim();
  };

  const transactions = rows
    .slice(1)
    .filter((row) => row.some(Boolean))
    .map((row, index): Transaction => {
      const id = get(row, "id", "transaction_id", "transactionid");
      const customerId = get(row, "customer_id", "customerid");
      const timestampValue = get(row, "timestamp", "date", "transaction_date");
      const amount = Number(get(row, "amount", "transaction_amount"));
      const typeValue = get(row, "type", "transaction_type") as Transaction["type"];
      const timestamp = new Date(timestampValue);

      if (
        !id ||
        !customerId ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        timestamp.toString() === "Invalid Date"
      ) {
        throw new Error(
          `CSV row ${index + 2} needs a valid id, customer_id, timestamp, and non-negative amount.`,
        );
      }
      if (!TRANSACTION_TYPES.has(typeValue)) {
        throw new Error(
          `CSV row ${index + 2} has unsupported type "${typeValue}".`,
        );
      }

      const segmentValue = get(row, "segment") as Transaction["segment"];
      const channelValue = get(row, "channel") as Transaction["channel"];
      return {
        id,
        customerId,
        timestamp: timestamp.toISOString(),
        amount,
        currency: (get(row, "currency") || "INR").toUpperCase(),
        type: typeValue,
        country: (get(row, "country") || "US").toUpperCase(),
        segment: ["retail", "business", "private"].includes(segmentValue)
          ? segmentValue
          : "retail",
        channel: ["branch", "online", "mobile", "atm"].includes(channelValue)
          ? channelValue
          : "online",
        ...(get(row, "branch_id", "branchid")
          ? { branchId: get(row, "branch_id", "branchid") }
          : {}),
        ...(get(row, "counterparty_id", "counterpartyid")
          ? { counterpartyId: get(row, "counterparty_id", "counterpartyid") }
          : {}),
      };
    });

  if (transactions.length > 100_000) {
    throw new Error("CSV exceeds the 100,000 transaction limit.");
  }
  return transactions;
}

export function customersFromTransactions(
  transactions: Transaction[],
): Customer[] {
  const byCustomer = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const current = byCustomer.get(transaction.customerId) ?? [];
    current.push(transaction);
    byCustomer.set(transaction.customerId, current);
  }
  return [...byCustomer.entries()].map(([id, activity]) => {
    const first = [...activity].sort((left, right) =>
      left.timestamp.localeCompare(right.timestamp),
    )[0]!;
    return {
      id,
      name: `Imported customer ${id}`,
      segment: first.segment,
      country: first.country,
      riskRating: "standard",
      accountOpenedAt: first.timestamp,
    };
  });
}

export function exportFindingsJson(findings: RiskFinding[]): void {
  const blob = new Blob(
    [
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          source: "TraceLedger",
          purpose: "Analyst decision-support evidence",
          humanReviewRequired: true,
          findings,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `traceledger-evidence-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function parseCsvRows(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index] ?? "";
    const next = source[index + 1] ?? "";
    if (character === '"' && quoted && next === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(field);
      field = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && next === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}
