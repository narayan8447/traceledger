import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("TraceLedger App shell", () => {
  it("starts in a prepared state without running an automatic investigation", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain("TraceLedger");
    expect(markup).toContain("Ready to analyse");
    expect(markup).toContain("Analysis begins only after you select Investigate.");
    expect(markup).toContain("Awaiting query");
    expect(markup).not.toContain('aria-label="Investigation metrics"');
  });

  it("renders accessible navigation and bank-neutral compliance messaging", () => {
    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('aria-label="Collapse sidebar"');
    expect(markup).toContain('aria-label="Search workspace"');
    expect(markup).toContain('aria-label="Application navigation"');
    expect(markup).toContain("Financial Crime Compliance");
    expect(markup).toContain("Human review is required before escalation.");
  });
});
