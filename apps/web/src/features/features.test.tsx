import {
  DEFAULT_AML_POLICY,
  type DatasetResponse,
  type InvestigationResponse,
} from "@traceledger/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DatasetsView, DatasetDependencyView } from "./datasets/DatasetsView";
import { CustomersView, TransactionsView } from "./entities/EntitiesViews";
import {
  AuditTrailView,
  ModelIntelligenceView,
  PolicySettingsView,
  countAuditEvents,
  filterAuditEvents,
} from "./governance/GovernanceViews";
import { InvestigationsView } from "./investigations/InvestigationsView";
import { ReportStudio } from "./reports/ReportStudio";
import { ReviewQueueView } from "./review/ReviewQueueView";
import type { AuditEvent } from "../types";

const dataset: DatasetResponse = {
  name: "Test dataset",
  source: "Synthetic test fixture",
  knownDemoPatterns: ["structuring"],
  customers: [
    {
      id: "CUS-1",
      name: "Test Customer",
      segment: "retail",
      country: "IN",
      riskRating: "standard",
      accountOpenedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  transactions: [
    {
      id: "TX-1",
      customerId: "CUS-1",
      timestamp: "2026-07-01T10:00:00.000Z",
      amount: 9_500,
      currency: "INR",
      type: "cash_deposit",
      country: "IN",
      segment: "retail",
      channel: "branch",
    },
  ],
};

const investigation: InvestigationResponse = {
  investigationId: "INV-TEST",
  generatedAt: "2026-07-25T00:00:00.000Z",
  parsedQuery: {
    raw: "Find structuring",
    intent: "pattern_search",
    pattern: "structuring",
    filters: {},
    confidence: 0.95,
    interpretation: "Search for structuring",
  },
  plan: {
    intent: "pattern_search",
    rationale: "Targeted plan",
    steps: [],
    skippedTools: [],
  },
  decisionSummary: {
    userRequest: "Find structuring",
    detectedIntent: "pattern_search",
    targetPattern: "structuring",
    appliedFilters: [],
    selectedTools: [],
    skippedToolCount: 0,
    inputScope: { transactions: 1, customers: 1 },
    analyzedScope: { transactions: 1, customers: 1, reductionPercent: 0 },
    strategy: "Targeted plan",
  },
  metrics: {
    inputTransactions: 1,
    analyzedTransactions: 1,
    analyzedCustomers: 1,
    flaggedEntities: 0,
    highRiskEntities: 0,
    executionTimeMs: 2,
  },
  findings: [],
  summary: "No findings",
  safeguards: {
    humanReviewRequired: true,
    modelRole: "decision_support",
    limitations: [],
  },
  policy: DEFAULT_AML_POLICY,
  model: {
    id: "traceledger-ibm-amlsim-random-forest-v1",
    type: "balanced random forest",
    status: "active",
    trainedAt: "2026-07-25T00:00:00.000Z",
    dataset: "IBM AMLSim Example Dataset",
    datasetAccounts: 10_000,
    datasetTransactions: 1_323_234,
    decisionThreshold: 0.815,
    metrics: {
      precision: 0.9942,
      recall: 0.6786,
      f1: 0.8066,
      prAuc: 0.8922,
      rocAuc: 0.9505,
    },
    topFeatures: [{ feature: "received_count", importance: 0.25 }],
    role: "decision_support",
  },
};

describe("TraceLedger workspace views", () => {
  it("renders every workspace module cleanly", () => {
    expect(
      renderToStaticMarkup(
        <InvestigationsView history={[investigation]} onOpen={vi.fn()} />,
      ),
    ).toContain("INV-TEST");

    expect(
      renderToStaticMarkup(
        <ReviewQueueView
          findings={[]}
          reviews={{}}
          onStatus={vi.fn()}
          onNote={vi.fn()}
        />,
      ),
    ).toContain("Review queue");

    expect(
      renderToStaticMarkup(
        <CustomersView dataset={dataset} findings={[]} onInvestigate={vi.fn()} />,
      ),
    ).toContain("Test Customer");

    expect(
      renderToStaticMarkup(
        <TransactionsView dataset={dataset} findings={[]} onInvestigate={vi.fn()} />,
      ),
    ).toContain("TX-1");

    expect(
      renderToStaticMarkup(
        <DatasetsView
          dataset={dataset}
          datasetName={dataset.name}
          imported={false}
          onImport={vi.fn()}
          onReset={vi.fn()}
        />,
      ),
    ).toContain("Test dataset");

    expect(
      renderToStaticMarkup(<ReportStudio investigations={[investigation]} />),
    ).toContain("Turn evidence into a defensible review brief.");

    expect(
      renderToStaticMarkup(
        <ModelIntelligenceView
          model={investigation.model}
          loading={false}
          error={null}
          onRetry={vi.fn()}
        />,
      ),
    ).toContain("balanced random forest");

    expect(
      renderToStaticMarkup(<AuditTrailView events={[]} />),
    ).toContain("Audit trail");

    const policyHtml = renderToStaticMarkup(
      <PolicySettingsView policy={DEFAULT_AML_POLICY} onApply={vi.fn()} />,
    );
    expect(policyHtml).toContain('aria-label="Medium-risk threshold value"');
    expect(policyHtml).toContain("TraceLedger");
  });

  it("renders dataset recovery when dataset is unavailable", () => {
    const html = renderToStaticMarkup(
      <DatasetDependencyView
        view="customers"
        loading={false}
        error="The TraceLedger API is unavailable."
        onRetry={vi.fn()}
        onImport={vi.fn()}
      />,
    );
    expect(html).toContain("Retry dataset");
    expect(html).toContain("TraceLedger API is unavailable");
  });

  it("filters and counts audit events by category", () => {
    const categories: AuditEvent["category"][] = [
      "investigation",
      "review",
      "dataset",
      "policy",
      "system",
    ];
    const events = categories.map((category, index) => ({
      id: `AUD-${index}`,
      occurredAt: "2026-07-25T00:00:00.000Z",
      actor: "Analyst",
      action: `${category} event`,
      detail: "Detail",
      category,
    }));

    expect(filterAuditEvents(events, "all")).toHaveLength(5);
    expect(countAuditEvents(events)).toEqual({
      all: 5,
      investigation: 1,
      review: 1,
      dataset: 1,
      policy: 1,
      system: 1,
    });
  });
});
