import type { RiskFinding } from "@traceledger/shared";
import { formatCompactDate, formatInr } from "../formatters";

export function TransactionTimeline({ finding }: { finding: RiskFinding }) {
  const items = [...finding.topTransactions].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );
  if (!items.length) return null;

  const maxAmount = Math.max(
    11_500,
    ...items.map((item) => item.amount),
  );
  const showThreshold =
    finding.pattern === "structuring" ||
    finding.pattern === "smurfing" ||
    maxAmount <= 15_000;
  const thresholdY = 96 - (10_000 / maxAmount) * 76;

  return (
    <div className="tl-timeline" aria-label="Transaction amount timeline">
      <div className="tl-timeline__head">
        <strong>Top transaction footprint</strong>
        <span>
          {showThreshold
            ? "Dashed line = ₹10,000 reporting threshold"
            : `Peak ${formatInr(Math.max(...items.map((i) => i.amount)))}`}
        </span>
      </div>

      <svg
        viewBox="0 0 360 118"
        className="tl-timeline__svg"
        role="img"
        aria-label={`Bar timeline of top ${items.length} transactions for ${finding.customerId}`}
      >
        <line x1="16" y1="96" x2="344" y2="96" stroke="#CBD5E1" strokeWidth="1" />
        {showThreshold ? (
          <>
            <line
              x1="16"
              y1={thresholdY}
              x2="344"
              y2={thresholdY}
              stroke="#DC2626"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />
            <text x="342" y={Math.max(12, thresholdY - 4)} textAnchor="end" fill="#DC2626" fontSize="8">
              ₹10,000
            </text>
          </>
        ) : null}

        {items.map((tx, index) => {
          const slotWidth = 312 / items.length;
          const barWidth = Math.min(34, slotWidth * 0.58);
          const x = 24 + index * slotWidth + (slotWidth - barWidth) / 2;
          const height = Math.max(6, (tx.amount / maxAmount) * 76);
          const y = 96 - height;
          const isNearThreshold = tx.amount >= 8_000 && tx.amount < 10_000;

          return (
            <g key={tx.id}>
              <title>
                {`${tx.id}: ${formatInr(tx.amount)} (${tx.type.replaceAll("_", " ")}) on ${formatCompactDate(tx.timestamp)}`}
              </title>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={height}
                rx="3"
                fill={isNearThreshold ? "#D97706" : "#3B5BDB"}
              />
              <text
                x={x + barWidth / 2}
                y="110"
                textAnchor="middle"
                fill="#64748B"
                fontSize="8"
              >
                {formatCompactDate(tx.timestamp).slice(0, 6)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
