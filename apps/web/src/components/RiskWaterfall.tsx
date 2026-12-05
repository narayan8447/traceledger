import type { AmlPolicy, RiskFinding } from "@traceledger/shared";
import { localizeCurrencyText } from "../formatters";

export function RiskWaterfall({
  finding,
  policy,
}: {
  finding: RiskFinding;
  policy: AmlPolicy;
}) {
  const baseScore = 12;
  return (
    <div className="tl-waterfall" aria-label="Risk score contribution waterfall">
      <div className="tl-waterfall__head">
        <strong>Score calibration waterfall</strong>
        <span>
          Base {baseScore} + evidence → <b>{finding.riskScore}/100</b>
        </span>
      </div>

      <div className="tl-waterfall__meter" aria-hidden="true">
        <div
          className={`tl-waterfall__fill tl-waterfall__fill--${finding.riskLevel}`}
          style={{ width: `${finding.riskScore}%` }}
        />
        <i
          className="tl-waterfall__marker"
          style={{ left: `${policy.mediumRiskThreshold}%` }}
          title={`Medium risk (${policy.mediumRiskThreshold})`}
        />
        <i
          className="tl-waterfall__marker"
          style={{ left: `${policy.reviewThreshold}%` }}
          title={`Review gate (${policy.reviewThreshold})`}
        />
        <i
          className="tl-waterfall__marker"
          style={{ left: `${policy.highRiskThreshold}%` }}
          title={`High risk (${policy.highRiskThreshold})`}
        />
        <i
          className="tl-waterfall__marker tl-waterfall__marker--report"
          style={{ left: `${policy.reportThreshold}%` }}
          title={`Report gate (${policy.reportThreshold})`}
        />
      </div>

      <div className="tl-waterfall__thresholds">
        <span>Med {policy.mediumRiskThreshold}</span>
        <span>Review {policy.reviewThreshold}</span>
        <span>High {policy.highRiskThreshold}</span>
        <span>Report {policy.reportThreshold}</span>
      </div>

      <div className="tl-waterfall__rows">
        <div className="tl-waterfall__row">
          <div>
            <span>baseline prior</span>
            <strong>+{baseScore}</strong>
          </div>
          <small>Starting prior before detector contributions.</small>
        </div>
        {finding.contributions.map((item) => (
          <div className="tl-waterfall__row" key={item.feature}>
            <div>
              <span>{item.feature.replaceAll("_", " ")}</span>
              <strong>+{Math.round(item.contribution)}</strong>
            </div>
            <div className="tl-waterfall__bar">
              <i style={{ width: `${Math.min(100, item.contribution * 2.2)}%` }} />
            </div>
            <small>{localizeCurrencyText(item.reason)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
