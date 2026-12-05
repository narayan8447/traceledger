import type { ToolName } from "@traceledger/shared";

export type WorkspaceView =
  | "command"
  | "investigations"
  | "review"
  | "customers"
  | "transactions"
  | "datasets"
  | "reports"
  | "model"
  | "audit"
  | "policy";

export type ReviewStatus = "pending" | "in_review" | "resolved";

export interface ReviewEntry {
  status: ReviewStatus;
  note?: string;
}

export interface AuditEvent {
  id: string;
  occurredAt: string;
  actor: string;
  action: string;
  detail: string;
  category: "investigation" | "review" | "dataset" | "policy" | "system";
}

export type AuditCategoryFilter = "all" | AuditEvent["category"];

export const TOOL_LABELS: Record<ToolName, string> = {
  load_dataset: "Load dataset",
  filter_transactions: "Apply query filters",
  lookup_customer: "Customer lookup",
  selective_eda: "Selective EDA",
  aggregate_threshold_activity: "Threshold aggregation",
  engineer_structuring_features: "Structuring features",
  engineer_velocity_features: "Velocity features",
  detect_pattern: "Pattern detector",
  detect_general_anomalies: "Hybrid anomaly ensemble",
  score_risk: "Risk calibration",
  explain_findings: "Evidence explanation",
  recommend_action: "Escalation recommendation",
};
