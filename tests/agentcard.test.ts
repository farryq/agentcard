import { describe, expect, it } from "vitest";
import {
  createDemoCard,
  createStarterCard,
  formatMarkdown,
  formatSarif,
  formatText,
  validateAgentCard,
} from "../src/index.js";

describe("agentcard", () => {
  it("validates the starter card with 100/100 Grade A", () => {
    const report = validateAgentCard(createStarterCard("my-agent"), "agent.json");
    expect(report.valid).toBe(true);
    expect(report.score).toBe(100);
    expect(report.grade).toBe("A");
    expect(report.findings).toHaveLength(0);
    expect(formatText(report)).toContain("100/100");
  });

  it("catches security, URL, MIME, SemVer, duplicate skill ID, and auth errors in demo card", () => {
    const report = validateAgentCard(createDemoCard(), "demo-agent.json");
    const ids = report.findings.map((f) => f.ruleId);

    expect(report.valid).toBe(false);
    expect(ids).toContain("A2A-SEC-001"); // non-HTTPS
    expect(ids).toContain("A2A-SEC-002"); // risky skill without auth
    expect(ids).toContain("A2A-META-005"); // non-semver
    expect(ids).toContain("A2A-MIME-002"); // invalid MIME
    expect(ids).toContain("A2A-SKILL-004"); // duplicate skill id
    expect(ids).toContain("A2A-SKILL-006"); // empty skill description

    expect(formatMarkdown(report)).toContain("| Severity | Rule | Path | Message |");
    const sarif = formatSarif(report, "0.1.0") as { version: string; runs: Array<{ results: unknown[] }> };
    expect(sarif.version).toBe("2.1.0");
    expect(sarif.runs[0].results.length).toBe(report.findings.length);
  });

  it("flags embedded credentials inside authentication.credentials", () => {
    const card = createStarterCard();
    card.authentication = { schemes: ["bearer"], credentials: "sk-live-secret" };
    const report = validateAgentCard(card, "bad.json");
    expect(report.findings.some((f) => f.ruleId === "A2A-SEC-003")).toBe(true);
  });
});
