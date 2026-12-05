import type {
  GeneratedReport,
  InvestigationResponse,
  ReportTemplate,
} from "@traceledger/shared";
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { generateReport } from "../../api";
import { Button, EmptyState, Skeleton, ViewHeader } from "../../components/ui";

/** Normalizes text to glyphs supported by jsPDF's built-in Helvetica font. */
function pdfSafe(text: string): string {
  return text
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, "-")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    /* eslint-disable-next-line no-control-regex */
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

const REPORT_TEMPLATES: Array<{
  id: ReportTemplate;
  name: string;
  detail: string;
}> = [

  {
    id: "executive_summary",
    name: "Executive summary",
    detail: "Concise risk, scope, and decision overview for senior reviewers.",
  },
  {
    id: "case_narrative",
    name: "Case narrative",
    detail: "Evidence-led chronology for an internal investigation record.",
  },
  {
    id: "sar_review_brief",
    name: "SAR review brief",
    detail: "Pre-filing decision support; never treated as a filed report.",
  },
];

export function ReportStudio({
  investigations,
}: {
  investigations: InvestigationResponse[];
}) {
  const [selectedInvestigationId, setSelectedInvestigationId] = useState(
    investigations[0]?.investigationId ?? "",
  );
  const [template, setTemplate] =
    useState<ReportTemplate>("executive_summary");
  const [report, setReport] = useState<GeneratedReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [reviewerConfirmed, setReviewerConfirmed] = useState(false);
  const generationSequence = useRef(0);

  useEffect(() => {
    if (
      investigations.length > 0 &&
      !investigations.some(
        (item) => item.investigationId === selectedInvestigationId,
      )
    ) {
      setSelectedInvestigationId(investigations[0]?.investigationId ?? "");
    }
  }, [investigations, selectedInvestigationId]);

  const investigation = useMemo(
    () =>
      investigations.find(
        (item) => item.investigationId === selectedInvestigationId,
      ) ??
      investigations[0] ??
      null,
    [investigations, selectedInvestigationId],
  );

  const createReport = async () => {
    if (!investigation) return;
    const requestSequence = generationSequence.current + 1;
    generationSequence.current = requestSequence;
    setLoading(true);
    setError(null);
    setExportError(null);
    setReviewerConfirmed(false);
    try {
      const generated = await generateReport({ investigation, template });
      if (generationSequence.current === requestSequence) {
        setReport(generated);
      }
    } catch (caught) {
      if (generationSequence.current === requestSequence) {
        setError(
          caught instanceof Error
            ? caught.message
            : "The report draft could not be generated.",
        );
      }
    } finally {
      if (generationSequence.current === requestSequence) {
        setLoading(false);
      }
    }
  };

  const downloadPdf = async () => {
    if (!report || !reviewerConfirmed) return;
    setDownloading(true);
    setExportError(null);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 54;
      const contentWidth = pageWidth - margin * 2;
      let y = 56;

      const ensureSpace = (height: number) => {
        if (y + height <= pageHeight - 52) return;
        doc.addPage();
        y = 56;
      };

      const write = (
        text: string,
        options: {
          size?: number;
          style?: "normal" | "bold";
          color?: [number, number, number];
          gap?: number;
        } = {},
      ) => {
        const size = options.size ?? 10;
        const lineHeight = size * 1.45;
        doc.setFont("helvetica", options.style ?? "normal");
        doc.setFontSize(size);
        doc.setTextColor(...(options.color ?? [15, 23, 42]));
        const lines = doc.splitTextToSize(pdfSafe(text), contentWidth) as string[];
        for (const line of lines) {
          ensureSpace(lineHeight);
          doc.text(line, margin, y);
          y += lineHeight;
        }
        y += options.gap ?? 8;
      };

      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, pageWidth, 12, "F");
      write("TRACELEDGER / AI REPORT DOSSIER", {
        size: 8,
        style: "bold",
        color: [59, 91, 219],
        gap: 16,
      });
      write(report.title, { size: 22, style: "bold", gap: 6 });
      write(report.subtitle, { size: 10, color: [71, 85, 105], gap: 14 });
      write(
        `${report.reportId}  |  ${new Date(report.generatedAt).toLocaleString("en-IN")}  |  ${report.source === "gemini" ? `Gemini · ${report.model}` : "Local deterministic engine"}`,
        { size: 8, color: [71, 85, 105], gap: 18 },
      );
      write("EXECUTIVE SUMMARY", {
        size: 9,
        style: "bold",
        color: [13, 148, 136],
        gap: 7,
      });
      write(report.executiveSummary, { size: 10, gap: 18 });

      for (const section of report.sections) {
        write(section.heading.toUpperCase(), {
          size: 9,
          style: "bold",
          color: [59, 91, 219],
          gap: 7,
        });
        write(section.content, { size: 10, gap: 17 });
      }

      write("LIMITATIONS", {
        size: 9,
        style: "bold",
        color: [217, 119, 6],
        gap: 7,
      });
      for (const limitation of report.limitations) {
        write(`• ${limitation}`, { size: 9, color: [71, 85, 105], gap: 5 });
      }
      write(report.disclaimer, {
        size: 8,
        style: "bold",
        color: [220, 38, 38],
        gap: 0,
      });

      doc.save(`${report.investigationId}-${template}.pdf`);
    } catch (caught) {
      setExportError(
        caught instanceof Error
          ? `PDF export failed: ${caught.message}`
          : "PDF export failed. Retry the download.",
      );
    } finally {
      setDownloading(false);
    }
  };

  if (!investigation) {
    return (
      <div className="tl-view">
        <ViewHeader
          eyebrow="Report Studio"
          title="Turn evidence into a defensible review brief."
          description="Generate a controlled draft from an investigation, verify every conclusion, and export the reviewer copy as PDF."
          icon={ScrollText}
        />
        <section className="tl-card tl-panel-body">
          <EmptyState
            icon={FileText}
            title="Complete an investigation first"
            detail="Report Studio uses an investigation's agent decisions, evidence, risk findings, and safeguards."
          />
        </section>
      </div>
    );
  }

  return (
    <div className="tl-view">
      <ViewHeader
        eyebrow="Report Studio"
        title="Turn evidence into a defensible review brief."
        description="Generate a controlled draft from the selected investigation, verify every conclusion, and export the reviewer copy as PDF."
        icon={ScrollText}
        action={
          <span className="tl-pill tl-pill--ok">
            <ShieldCheck size={14} /> Human approval required
          </span>
        }
      />

      <div className="tl-report-workbench">
        <aside className="tl-card tl-report-controls" aria-label="Report preparation">
          <div className="tl-report-controls__head">
            <span className="tl-kicker">Preparation index</span>
            <h3>Draft settings</h3>
          </div>

          <label className="tl-field">
            <span>Source investigation</span>
            <select
              value={investigation.investigationId}
              disabled={loading}
              onChange={(event) => {
                generationSequence.current += 1;
                setSelectedInvestigationId(event.target.value);
                setReport(null);
                setError(null);
                setExportError(null);
                setReviewerConfirmed(false);
              }}
            >
              {investigations.map((item) => (
                <option key={item.investigationId} value={item.investigationId}>
                  {item.investigationId} · {item.metrics.flaggedEntities} flags
                </option>
              ))}
            </select>
          </label>

          <fieldset className="tl-template-list">
            <legend>Artifact type</legend>
            {REPORT_TEMPLATES.map((item) => (
              <label
                className={`tl-template-item ${template === item.id ? "is-selected" : ""}`}
                key={item.id}
              >
                <input
                  type="radio"
                  name="report-template"
                  value={item.id}
                  checked={template === item.id}
                  disabled={loading}
                  onChange={() => {
                    generationSequence.current += 1;
                    setTemplate(item.id);
                    setReport(null);
                    setError(null);
                    setExportError(null);
                    setReviewerConfirmed(false);
                  }}
                />
                <span>
                  <strong>{item.name}</strong>
                  <small>{item.detail}</small>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="tl-privacy-note">
            <ShieldCheck size={16} />
            <p>
              Gemini receives only the selected investigation summary and top findings.
              Without a server key, TraceLedger uses its deterministic local draft engine.
            </p>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={() => void createReport()}
            loading={loading}
            leadingIcon={<Sparkles size={16} />}
          >
            {report ? "Regenerate draft" : "Generate report"}
          </Button>
        </aside>

        <section className="tl-card tl-report-preview" aria-live="polite">
          {loading ? (
            <div className="tl-report-skeleton" aria-label="Generating report">
              <Skeleton />
              <Skeleton />
              <Skeleton />
            </div>
          ) : report ? (
            <article className="tl-report-paper">
              <header className="tl-report-paper__head">
                <span className={`tl-pill ${report.source === "gemini" ? "tl-pill--running" : "tl-pill--ok"}`}>
                  {report.source === "gemini" ? (
                    <BrainCircuit size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  {report.source === "gemini"
                    ? `Gemini · ${report.model}`
                    : "Local deterministic fallback"}
                </span>
                <div className="tl-report-paper__actions">
                  <label className="tl-check-label">
                    <input
                      type="checkbox"
                      checked={reviewerConfirmed}
                      onChange={(event) =>
                        setReviewerConfirmed(event.target.checked)
                      }
                    />
                    <span>Evidence reviewed</span>
                  </label>
                  <Button
                    onClick={() => void downloadPdf()}
                    loading={downloading}
                    disabled={!reviewerConfirmed}
                    leadingIcon={<Download size={15} />}
                  >
                    Download PDF
                  </Button>
                </div>
              </header>

              <div className="tl-report-meta">
                <span>{report.reportId}</span>
                <span>{report.investigationId}</span>
                <span><Clock3 size={12} /> {new Date(report.generatedAt).toLocaleString("en-IN")}</span>
              </div>

              <h2>{report.title}</h2>
              <p className="tl-report-subtitle">{report.subtitle}</p>

              <section className="tl-report-summary">
                <span className="tl-kicker">Executive summary</span>
                <p>{report.executiveSummary}</p>
              </section>

              {report.sections.map((section) => (
                <section className="tl-report-section" key={section.heading}>
                  <h3>{section.heading}</h3>
                  <p>{section.content}</p>
                </section>
              ))}

              <section className="tl-report-limitations">
                <h3>Limitations and reviewer controls</h3>
                <ul>
                  {report.limitations.map((limitation) => (
                    <li key={limitation}>{limitation}</li>
                  ))}
                </ul>
              </section>

              <footer className="tl-report-disclaimer">
                <AlertTriangle size={16} />
                <p>{report.disclaimer}</p>
              </footer>
            </article>
          ) : (
            <EmptyState
              icon={FileText}
              title="Evidence becomes a reviewer-ready dossier here."
              detail="Choose an artifact type and generate the draft."
            />
          )}

          {error ? (
            <div className="tl-error-banner" role="alert">
              <AlertTriangle size={17} />
              <span>{error}</span>
            </div>
          ) : null}
          {exportError ? (
            <div className="tl-error-banner" role="alert">
              <AlertTriangle size={17} />
              <span>{exportError}</span>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
