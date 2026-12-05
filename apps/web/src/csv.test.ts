import { describe, expect, it } from "vitest";
import { customersFromTransactions, parseTransactionsCsv } from "./csv";

describe("CSV transaction importer", () => {
  it("parses valid CSV rows and derives customer profiles", () => {
    const csv = [
      "id,customer_id,timestamp,amount,currency,type,country,branch_id,segment,channel",
      "TX-1,CUS-10,2026-07-20T09:00:00.000Z,9500,INR,cash_deposit,IN,BR-1,retail,branch",
      "TX-2,CUS-10,2026-07-21T10:00:00.000Z,9800,INR,cash_deposit,IN,BR-2,retail,branch",
    ].join("\n");

    const transactions = parseTransactionsCsv(csv);
    expect(transactions).toHaveLength(2);
    expect(transactions[0]?.branchId).toBe("BR-1");

    const customers = customersFromTransactions(transactions);
    expect(customers).toHaveLength(1);
    expect(customers[0]?.id).toBe("CUS-10");
  });

  it("rejects unsupported transaction types", () => {
    const csv = [
      "id,customer_id,timestamp,amount,type",
      "TX-1,CUS-10,2026-07-20T09:00:00.000Z,100,crypto",
    ].join("\n");

    expect(() => parseTransactionsCsv(csv)).toThrow('unsupported type "crypto"');
  });
});
