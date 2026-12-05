import type {
  AmlPolicy,
  Customer,
  DatasetResponse,
  InvestigationResponse,
  ModelMetadata,
  RiskFinding,
  Transaction,
} from "@traceledger/shared";
import { DEFAULT_AML_POLICY } from "@traceledger/shared";
import {
  Activity,
  Bell,
  BrainCircuit,
  ChevronRight,
  Command,
  Database,
  FileCheck2,
  FileSearch,
  GitBranch,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getDataset, getModelMetadata, runInvestigation } from "./api";
import { Button } from "./components/ui";
import { customersFromTransactions, parseTransactionsCsv } from "./csv";
import { CommandCenter } from "./features/command/CommandCenter";
import { DatasetDependencyView, DatasetsView } from "./features/datasets/DatasetsView";
import { CustomersView, TransactionsView } from "./features/entities/EntitiesViews";
import {
  AuditTrailView,
  ModelIntelligenceView,
  PolicySettingsView,
} from "./features/governance/GovernanceViews";
import { InvestigationsView } from "./features/investigations/InvestigationsView";
import { ReportStudio } from "./features/reports/ReportStudio";
import { ReviewQueueView } from "./features/review/ReviewQueueView";
import { findingReviewKey, formatSyncAge, localizeCurrencyText } from "./formatters";
import type {
  AuditEvent,
  ReviewEntry,
  ReviewStatus,
  WorkspaceView,
} from "./types";

const DEFAULT_QUERY = "Find structuring patterns in the last 30 days";

const NAV_ITEMS = [
  { id: "command", label: "Command center", icon: LayoutDashboard },
  { id: "investigations", label: "Investigations", icon: FileSearch },
  { id: "review", label: "Review queue", icon: FileCheck2 },
  { id: "customers", label: "Customers", icon: Users },
  { id: "transactions", label: "Transactions", icon: Activity },
  { id: "datasets", label: "Datasets", icon: Database },
  { id: "reports", label: "AI Report Studio", icon: ScrollText },
] satisfies Array<{
  id: WorkspaceView;
  label: string;
  icon: typeof Activity;
}>;

const SYSTEM_NAV_ITEMS = [
  { id: "model", label: "Model intelligence", icon: BrainCircuit },
  { id: "audit", label: "Audit trail", icon: GitBranch },
  { id: "policy", label: "Policy settings", icon: Settings },
] satisfies Array<{
  id: WorkspaceView;
  label: string;
  icon: typeof Activity;
}>;

export function App() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [result, setResult] = useState<InvestigationResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [compactNav, setCompactNav] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>("command");

  const [importedTransactions, setImportedTransactions] = useState<Transaction[]>([]);
  const [importedCustomers, setImportedCustomers] = useState<Customer[]>([]);
  const [dataset, setDataset] = useState<DatasetResponse | null>(null);
  const [datasetLoading, setDatasetLoading] = useState(true);
  const [datasetError, setDatasetError] = useState<string | null>(null);
  const [datasetName, setDatasetName] = useState("Global retail transactions");
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncClock, setSyncClock] = useState(() => Date.now());

  const [modelMetadata, setModelMetadata] = useState<ModelMetadata | null>(null);
  const [modelLoading, setModelLoading] = useState(true);
  const [modelError, setModelError] = useState<string | null>(null);

  const [history, setHistory] = useState<InvestigationResponse[]>([]);
  const [reviews, setReviews] = useState<Record<string, ReviewEntry>>({});
  const [policy, setPolicy] = useState<AmlPolicy>(DEFAULT_AML_POLICY);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([
    {
      id: "AUD-BOOT",
      occurredAt: new Date().toISOString(),
      actor: "TraceLedger",
      action: "Workspace initialized",
      detail: "Decision-support controls and synthetic demo scope activated.",
      category: "system",
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchShellRef = useRef<HTMLDivElement>(null);
  const investigationRequestRef = useRef(0);
  const hasBootstrapped = useRef(false);

  const appendAudit = useCallback(
    (event: Omit<AuditEvent, "id" | "occurredAt">) => {
      setAuditEvents((current) => [
        {
          ...event,
          id: `AUD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          occurredAt: new Date().toISOString(),
        },
        ...current,
      ]);
    },
    [],
  );

  const loadDataset = useCallback(async (): Promise<DatasetResponse | null> => {
    setDatasetLoading(true);
    setDatasetError(null);
    try {
      const sample = await getDataset();
      setDataset(sample);
      setDatasetName("Global retail transactions");
      const syncedAt = Date.now();
      setLastSyncedAt(syncedAt);
      setSyncClock(syncedAt);
      appendAudit({
        actor: "TraceLedger",
        action: "Active dataset synchronized",
        detail: `${sample.transactions.length} transactions across ${sample.customers.length} customers loaded.`,
        category: "dataset",
      });
      return sample;
    } catch (caught) {
      setDataset(null);
      setDatasetError(
        caught instanceof Error
          ? caught.message
          : "The active dataset could not be loaded.",
      );
      return null;
    } finally {
      setDatasetLoading(false);
    }
  }, [appendAudit]);

  const loadModel = useCallback(async (): Promise<ModelMetadata | null> => {
    setModelLoading(true);
    setModelError(null);
    try {
      const metadata = await getModelMetadata();
      setModelMetadata(metadata);
      return metadata;
    } catch (caught) {
      setModelMetadata(null);
      setModelError(
        caught instanceof Error
          ? caught.message
          : "The active model card could not be loaded.",
      );
      return null;
    } finally {
      setModelLoading(false);
    }
  }, []);

  const investigate = useCallback(
    async (
      nextQuery: string,
      transactions: Transaction[] = importedTransactions,
      customers: Customer[] = importedCustomers,
      effectivePolicy: AmlPolicy = policy,
    ) => {
      const requestId = ++investigationRequestRef.current;
      setLoading(true);
      setError(null);
      try {
        const response = await runInvestigation({
          query: nextQuery,
          ...(transactions.length ? { transactions } : {}),
          ...(transactions.length && customers.length ? { customers } : {}),
          policy: effectivePolicy,
        });
        if (requestId !== investigationRequestRef.current) return;
        setResult(response);
        setModelMetadata(response.model);
        setModelError(null);
        setSelectedId(response.findings[0]?.entityId ?? null);
        setHistory((current) =>
          [
            response,
            ...current.filter(
              (item) => item.investigationId !== response.investigationId,
            ),
          ].slice(0, 50),
        );
        setReviews((current) => {
          const next = { ...current };
          for (const finding of response.findings) {
            next[findingReviewKey(finding)] ??= { status: "pending" };
          }
          return next;
        });
        appendAudit({
          actor: "Compliance analyst",
          action: "Investigation completed",
          detail: `${response.investigationId}: "${nextQuery}" produced ${response.findings.length} findings using ${response.plan.steps.length} tools.`,
          category: "investigation",
        });
      } catch (caught) {
        if (requestId !== investigationRequestRef.current) return;
        setError(caught instanceof Error ? caught.message : "Unexpected error");
      } finally {
        if (requestId === investigationRequestRef.current) setLoading(false);
      }
    },
    [appendAudit, importedCustomers, importedTransactions, policy],
  );

  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;
    void loadDataset();
    void loadModel();
  }, [loadDataset, loadModel]);

  useEffect(() => {
    const id = window.setInterval(() => setSyncClock(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 980px)");
    const update = () => setCompactNav(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
        window.requestAnimationFrame(() => searchInputRef.current?.focus());
      } else if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!searchShellRef.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [searchOpen]);

  const updatePreparedQuery = (nextQuery: string) => {
    investigationRequestRef.current += 1;
    setLoading(false);
    setQuery(nextQuery);
    setResult(null);
    setSelectedId(null);
    setError(null);
  };

  const navigate = (view: WorkspaceView) => {
    setActiveView(view);
    setMobileNavOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0 });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length >= 3) void investigate(query.trim());
  };

  const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    investigationRequestRef.current += 1;
    setLoading(false);
    try {
      const transactions = parseTransactionsCsv(await file.text());
      const customers = customersFromTransactions(transactions);
      setImportedTransactions(transactions);
      setImportedCustomers(customers);
      setDataset({
        name: file.name,
        source: "Analyst-imported CSV validated in the browser and API",
        transactions,
        customers,
        knownDemoPatterns: [],
      });
      setDatasetError(null);
      setDatasetLoading(false);
      setDatasetName(file.name);
      const syncedAt = Date.now();
      setLastSyncedAt(syncedAt);
      setSyncClock(syncedAt);
      appendAudit({
        actor: "Compliance analyst",
        action: "Dataset imported",
        detail: `${file.name} activated with ${transactions.length} transactions across ${customers.length} customers.`,
        category: "dataset",
      });
      setResult(null);
      setSelectedId(null);
      setError(null);
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "The CSV could not be imported.",
      );
    } finally {
      event.target.value = "";
    }
  };

  const resetDataset = async () => {
    const sample = await loadDataset();
    if (!sample) return;
    setImportedTransactions([]);
    setImportedCustomers([]);
    appendAudit({
      actor: "Compliance analyst",
      action: "Synthetic dataset restored",
      detail: `${sample.transactions.length} transactions and ${sample.customers.length} customers active.`,
      category: "dataset",
    });
    updatePreparedQuery(DEFAULT_QUERY);
  };

  const changeReviewStatus = (finding: RiskFinding, status: ReviewStatus) => {
    const key = findingReviewKey(finding);
    setReviews((current) => ({
      ...current,
      [key]: { ...current[key], status },
    }));
    appendAudit({
      actor: "Compliance analyst",
      action: `Review ${status.replaceAll("_", " ")}`,
      detail: `${finding.customerId} (${finding.pattern.replaceAll("_", " ")}) changed to ${status.replaceAll("_", " ")}.`,
      category: "review",
    });
  };

  const changeReviewNote = (finding: RiskFinding, note: string) => {
    const key = findingReviewKey(finding);
    setReviews((current) => ({
      ...current,
      [key]: { status: current[key]?.status ?? "pending", note },
    }));
  };

  const applyPolicy = (nextPolicy: AmlPolicy) => {
    setPolicy(nextPolicy);
    appendAudit({
      actor: "Compliance analyst",
      action: "AML policy updated",
      detail: `Risk bands set to ${nextPolicy.mediumRiskThreshold}/${nextPolicy.highRiskThreshold}; escalation gates set to ${nextPolicy.reviewThreshold}/${nextPolicy.reportThreshold}.`,
      category: "policy",
    });
    setResult(null);
    setSelectedId(null);
    setError(null);
  };

  const reviewFindings = useMemo(() => {
    const unique = new Map<string, RiskFinding>();
    for (const inv of history) {
      for (const finding of inv.findings) {
        unique.set(findingReviewKey(finding), finding);
      }
    }
    return [...unique.values()].sort((a, b) => b.riskScore - a.riskScore);
  }, [history]);

  const openReviewCount = reviewFindings.filter(
    (f) => (reviews[findingReviewKey(f)]?.status ?? "pending") !== "resolved",
  ).length;

  const allNavItems = [...NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
  const activeDestination = allNavItems.find((item) => item.id === activeView);
  const filteredDestinations = allNavItems.filter((item) =>
    item.label.toLowerCase().includes(searchTerm.trim().toLowerCase()),
  );

  return (
    <div className={`tl-shell ${sidebarCollapsed ? "tl-shell--collapsed" : ""}`}>
      <aside
        className={`tl-sidebar ${mobileNavOpen ? "is-open" : ""}`}
        aria-label="Application navigation"
        aria-hidden={compactNav && !mobileNavOpen}
        inert={compactNav && !mobileNavOpen}
      >
        <div className="tl-brand">
          <div className="tl-brand__mark" aria-hidden="true">
            <img src="/traceledger-mark.svg" alt="" />
          </div>
          <div className="tl-brand__copy">
            <strong>TraceLedger</strong>
            <span>AML intelligence</span>
          </div>
          <button
            className="tl-icon-btn tl-icon-btn--rail"
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            onClick={() => setSidebarCollapsed((c) => !c)}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            className="tl-icon-btn tl-icon-btn--rail tl-sidebar__close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav aria-label="Primary navigation">
          <span className="tl-nav-heading">Workspace</span>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`tl-nav-item ${activeView === id ? "is-active" : ""}`}
              aria-current={activeView === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
              {id === "review" && openReviewCount ? <em>{openReviewCount}</em> : null}
            </button>
          ))}
          <span className="tl-nav-heading tl-nav-heading--spaced">System</span>
          {SYSTEM_NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`tl-nav-item ${activeView === id ? "is-active" : ""}`}
              aria-current={activeView === id ? "page" : undefined}
              onClick={() => navigate(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="tl-security-note">
          <LockKeyhole size={16} />
          <div>
            <strong>Decision support only</strong>
            <span>Human review is required before escalation.</span>
          </div>
        </div>
      </aside>

      {mobileNavOpen ? (
        <button
          className="tl-nav-scrim"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}

      <div className="tl-workspace">
        <header className="tl-topbar">
          <button
            className="tl-icon-btn tl-menu-btn"
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
          >
            <Menu size={18} />
          </button>

          <div className="tl-topbar__context">
            <span>Workspace</span>
            <strong>{activeDestination?.label ?? "Command center"}</strong>
          </div>

          <div className="tl-search-shell" ref={searchShellRef}>
            <button
              className="tl-search-trigger"
              type="button"
              aria-label="Search workspace"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((open) => !open);
                window.requestAnimationFrame(() => searchInputRef.current?.focus());
              }}
            >
              <Search size={14} />
              <span>Jump to view</span>
              <kbd><Command size={10} /> K</kbd>
            </button>
            {searchOpen ? (
              <div className="tl-search-popover" role="dialog" aria-label="Workspace search">
                <label className="tl-search-popover__input">
                  <Search size={15} />
                  <input
                    ref={searchInputRef}
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && filteredDestinations[0]) {
                        event.preventDefault();
                        navigate(filteredDestinations[0].id);
                        setSearchTerm("");
                      }
                    }}
                    placeholder="Find customers, reports, policy…"
                    aria-label="Find a workspace destination"
                  />
                </label>
                <div className="tl-search-popover__list" role="menu">
                  {filteredDestinations.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        navigate(id);
                        setSearchTerm("");
                      }}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                      <ChevronRight size={14} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="tl-topbar__right">
            <div className="tl-dataset-pill">
              <Database size={14} />
              <strong>{datasetName}</strong>
              <span
                className={`tl-live-badge ${datasetError ? "tl-live-badge--error" : ""}`}
              >
                {datasetLoading ? "Loading" : datasetError ? "Unavailable" : "Live"}
              </span>
            </div>

            <span className="tl-sync-age" aria-live="polite">
              <RefreshCw className={datasetLoading ? "spin" : undefined} size={13} />
              {datasetLoading
                ? "Syncing"
                : datasetError
                  ? "Sync failed"
                  : lastSyncedAt
                    ? `Synced ${formatSyncAge(lastSyncedAt, syncClock)}`
                    : "Not synced"}
            </span>

            <button
              className="tl-icon-btn"
              type="button"
              aria-label="Open review queue"
              onClick={() => navigate("review")}
            >
              <Bell size={16} />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              hidden
              onChange={(event) => void onImport(event)}
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              leadingIcon={<UploadCloud size={15} />}
            >
              Import CSV
            </Button>
          </div>
        </header>

        <main className="tl-main">
          {activeView === "command" ? (
            <CommandCenter
              query={query}
              result={result}
              selectedId={selectedId}
              loading={loading}
              error={error}
              policy={policy}
              dataset={dataset}
              datasetName={datasetName}
              datasetLoading={datasetLoading}
              datasetError={datasetError}
              lastSyncedAt={lastSyncedAt}
              syncClock={syncClock}
              modelMetadata={modelMetadata}
              modelLoading={modelLoading}
              history={history}
              onQueryChange={updatePreparedQuery}
              onSubmit={onSubmit}
              onPrepareExample={(example) => {
                updatePreparedQuery(example);
                navigate("command");
              }}
              onResetQuery={() => {
                updatePreparedQuery("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onSelectFinding={setSelectedId}
              onOpenInvestigation={(inv) => {
                setResult(inv);
                setSelectedId(inv.findings[0]?.entityId ?? null);
                setQuery(localizeCurrencyText(inv.parsedQuery.raw));
                navigate("command");
              }}
              onSendToReview={(finding) => {
                changeReviewStatus(finding, "in_review");
                navigate("review");
              }}
              onUploadClick={() => fileInputRef.current?.click()}
              onNavigate={navigate}
              onRetry={() => {
                if (!dataset) void loadDataset();
                void investigate(query);
              }}
            />
          ) : !dataset &&
            ["customers", "transactions", "datasets"].includes(activeView) ? (
            <DatasetDependencyView
              view={activeView}
              loading={datasetLoading}
              error={datasetError}
              onRetry={() => void loadDataset()}
              onImport={() => fileInputRef.current?.click()}
            />
          ) : activeView === "investigations" ? (
            <InvestigationsView
              history={history}
              onOpen={(inv) => {
                setResult(inv);
                setSelectedId(inv.findings[0]?.entityId ?? null);
                setQuery(localizeCurrencyText(inv.parsedQuery.raw));
                navigate("command");
              }}
            />
          ) : activeView === "review" ? (
            <ReviewQueueView
              findings={reviewFindings}
              reviews={reviews}
              onStatus={changeReviewStatus}
              onNote={changeReviewNote}
            />
          ) : activeView === "customers" ? (
            <CustomersView
              dataset={dataset}
              findings={result?.findings ?? []}
              onInvestigate={(customerId) => {
                updatePreparedQuery(`Is customer ID ${customerId} suspicious?`);
                navigate("command");
              }}
            />
          ) : activeView === "transactions" ? (
            <TransactionsView
              dataset={dataset}
              findings={result?.findings ?? []}
              onInvestigate={(customerId) => {
                updatePreparedQuery(`Is customer ID ${customerId} suspicious?`);
                navigate("command");
              }}
            />
          ) : activeView === "datasets" ? (
            <DatasetsView
              dataset={dataset}
              datasetName={datasetName}
              imported={importedTransactions.length > 0}
              onImport={() => fileInputRef.current?.click()}
              onReset={() => void resetDataset()}
            />
          ) : activeView === "reports" ? (
            <ReportStudio
              investigations={
                result &&
                !history.some(
                  (item) => item.investigationId === result.investigationId,
                )
                  ? [result, ...history]
                  : history
              }
            />
          ) : activeView === "model" ? (
            <ModelIntelligenceView
              model={result?.model ?? modelMetadata}
              loading={modelLoading}
              error={modelError}
              onRetry={() => void loadModel()}
            />
          ) : activeView === "audit" ? (
            <AuditTrailView events={auditEvents} />
          ) : (
            <PolicySettingsView policy={policy} onApply={applyPolicy} />
          )}
        </main>

        <footer className="tl-footer">
          <div className="tl-footer__brand">
            <ShieldCheck size={16} />
            <strong>TraceLedger</strong>
            <span>Financial Crime Compliance</span>
          </div>
          <span>Decision support only · Human approval required</span>
        </footer>
      </div>
    </div>
  );
}
