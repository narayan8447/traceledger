import type {
  DatasetResponse,
  RiskFinding,
  Transaction,
} from "@traceledger/shared";
import {
  Activity,
  ArrowRight,
  Filter,
  Search,
  UserSearch,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ViewHeader } from "../../components/ui";
import { formatDateTime, formatInr } from "../../formatters";

export function CustomersView({
  dataset,
  findings,
  onInvestigate,
}: {
  dataset: DatasetResponse | null;
  findings: RiskFinding[];
  onInvestigate: (customerId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const activity = useMemo(() => {
    const map = new Map<string, { count: number; volume: number }>();
    for (const tx of dataset?.transactions ?? []) {
      const current = map.get(tx.customerId) ?? { count: 0, volume: 0 };
      current.count += 1;
      current.volume += tx.amount;
      map.set(tx.customerId, current);
    }
    return map;
  }, [dataset]);

  const findingMap = new Map(findings.map((f) => [f.customerId, f]));
  const visible = (dataset?.customers ?? []).filter((customer) =>
    [customer.id, customer.name, customer.country, customer.segment]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Entity intelligence"
        title="Customers"
        description="Explore the active customer population, compare activity, and launch a single-entity investigation."
        icon={Users}
      />
      <section className="tl-card tl-panel-body">
        <div className="tl-toolbar">
          <label className="tl-search-input">
            <Search size={16} />
            <input
              aria-label="Search customers"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer, segment, or country"
            />
          </label>
          <span className="tl-toolbar-count">{visible.length.toLocaleString()} records</span>
        </div>

        {visible.length ? (
          <div className="tl-table-wrap">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Profile</th>
                  <th>Transactions</th>
                  <th>Volume</th>
                  <th>Current signal</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {visible.map((customer) => {
                  const summary = activity.get(customer.id);
                  const finding = findingMap.get(customer.id);
                  return (
                    <tr key={customer.id}>
                      <td>
                        <strong>{customer.name}</strong>
                        <span>{customer.id}</span>
                      </td>
                      <td>
                        <strong>{customer.segment}</strong>
                        <span>{customer.country} · {customer.riskRating}</span>
                      </td>
                      <td>
                        <strong>{summary?.count ?? 0}</strong>
                        <span>recorded</span>
                      </td>
                      <td>
                        <strong>{formatInr(summary?.volume ?? 0)}</strong>
                        <span>aggregate</span>
                      </td>
                      <td>
                        {finding ? (
                          <span className={`tl-risk-badge tl-risk-badge--${finding.riskLevel}`}>
                            {finding.riskScore} · {finding.pattern.replaceAll("_", " ")}
                          </span>
                        ) : (
                          <span className="tl-muted">No active flag</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="tl-btn tl-btn--secondary tl-btn--sm"
                          type="button"
                          onClick={() => onInvestigate(customer.id)}
                        >
                          Investigate <ArrowRight size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={UserSearch}
            title="No customers found"
            detail="Try a different customer ID, name, country, or segment."
          />
        )}
      </section>
    </div>
  );
}

export function TransactionsView({
  dataset,
  findings,
  onInvestigate,
}: {
  dataset: DatasetResponse | null;
  findings: RiskFinding[];
  onInvestigate: (customerId: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | Transaction["type"]>("all");
  const flaggedIds = new Set(findings.flatMap((f) => f.transactionIds));

  const visible = (dataset?.transactions ?? [])
    .filter((tx) => type === "all" || tx.type === type)
    .filter((tx) =>
      [tx.id, tx.customerId, tx.country, tx.type]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .slice(0, 500);

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Transaction explorer"
        title="Transactions"
        description="Inspect activity in the active dataset, isolate transaction types, and pivot directly into a customer investigation."
        icon={Activity}
      />
      <section className="tl-card tl-panel-body">
        <div className="tl-toolbar">
          <div className="tl-toolbar__group">
            <label className="tl-search-input">
              <Search size={16} />
              <input
                aria-label="Search transactions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transaction or customer ID"
              />
            </label>
            <label className="tl-select-input">
              <Filter size={15} />
              <select
                aria-label="Filter transaction type"
                value={type}
                onChange={(event) =>
                  setType(event.target.value as "all" | Transaction["type"])
                }
              >
                <option value="all">All transaction types</option>
                <option value="cash_deposit">Cash deposits</option>
                <option value="cash_withdrawal">Cash withdrawals</option>
                <option value="wire_in">Inbound wires</option>
                <option value="wire_out">Outbound wires</option>
                <option value="card">Card</option>
                <option value="ach">ACH</option>
              </select>
            </label>
          </div>
          <span className="tl-toolbar-count">{visible.length.toLocaleString()} records</span>
        </div>

        {visible.length ? (
          <div className="tl-table-wrap">
            <table className="tl-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Location</th>
                  <th>Signal</th>
                  <th aria-label="Action" />
                </tr>
              </thead>
              <tbody>
                {visible.map((tx) => (
                  <tr
                    key={tx.id}
                    className={flaggedIds.has(tx.id) ? "is-alert" : undefined}
                  >
                    <td>
                      <strong>{tx.id}</strong>
                      <span>{formatDateTime(tx.timestamp)}</span>
                    </td>
                    <td><strong>{tx.customerId}</strong></td>
                    <td>
                      <span className="tl-type-chip">{tx.type.replaceAll("_", " ")}</span>
                    </td>
                    <td><strong>{formatInr(tx.amount)}</strong></td>
                    <td><span>{tx.country} · {tx.channel}</span></td>
                    <td>
                      {flaggedIds.has(tx.id) ? (
                        <span className="tl-risk-badge tl-risk-badge--high">linked evidence</span>
                      ) : (
                        <span className="tl-muted">baseline</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="tl-btn tl-btn--secondary tl-btn--sm"
                        type="button"
                        onClick={() => onInvestigate(tx.customerId)}
                      >
                        Open customer <ArrowRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={Activity}
            title="No transactions found"
            detail="Change the search term or transaction type filter."
          />
        )}
      </section>
    </div>
  );
}
