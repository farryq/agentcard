import { describe, expect, it } from "vitest";
import { createDemoCard, formatHtml, validateAgentCard } from "../src/index.js";

describe("agentcard v0.2.0", () => {
  it("renders a dark-mode HTML audit report with score and findings", () => {
    const report = validateAgentCard(createDemoCard(), "demo-agent.json");
    const html = formatHtml(report);
    expect(html).toContain("agentcard Security & Schema Report");
    expect(html).toContain(`${report.score}/100`);
    expect(html).toContain("A2A-SEC-001");
  });
});
