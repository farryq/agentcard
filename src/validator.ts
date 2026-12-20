export type Severity = "error" | "warning" | "info";

export interface AgentCardSkill {
  id?: string;
  name?: string;
  description?: string;
  tags?: string[];
  examples?: string[];
  inputModes?: string[];
  outputModes?: string[];
  [key: string]: unknown;
}

export interface AgentCard {
  name?: string;
  description?: string;
  url?: string;
  version?: string;
  provider?: { organization?: string; url?: string };
  documentationUrl?: string;
  capabilities?: {
    streaming?: boolean;
    pushNotifications?: boolean;
    stateTransitionHistory?: boolean;
    [key: string]: unknown;
  };
  authentication?: {
    schemes?: string[];
    credentials?: string;
    [key: string]: unknown;
  };
  defaultInputModes?: string[];
  defaultOutputModes?: string[];
  skills?: AgentCardSkill[];
  [key: string]: unknown;
}

export interface Finding {
  ruleId: string;
  severity: Severity;
  path: string;
  message: string;
}

export interface ValidationReport {
  file: string;
  valid: boolean;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  summary: {
    errors: number;
    warnings: number;
    info: number;
    skills: number;
  };
  findings: Finding[];
}

const MIME_RE = /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/i;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const RISKY_SKILL_RE = /\b(delete|drop|write|exec|shell|deploy|transfer|pay|refund|admin|modify|create|update|send)\b/i;

export function createStarterCard(name = "acme-research-agent"): AgentCard {
  return {
    name,
    description: "Answers technical questions and summarizes verified sources.",
    url: "https://agent.example.com/a2a",
    version: "1.0.0",
    provider: {
      organization: "Acme Corp",
      url: "https://example.com",
    },
    documentationUrl: "https://docs.example.com/agent",
    capabilities: {
      streaming: true,
      pushNotifications: false,
      stateTransitionHistory: false,
    },
    authentication: {
      schemes: ["bearer"],
    },
    defaultInputModes: ["text/plain", "application/json"],
    defaultOutputModes: ["text/plain", "application/json"],
    skills: [
      {
        id: "summarize-docs",
        name: "Summarize Documentation",
        description: "Summarizes technical documentation and extracts key facts.",
        tags: ["docs", "summary", "research"],
        examples: ["Summarize the migration guide for v2.0"],
        inputModes: ["text/plain"],
        outputModes: ["text/plain", "application/json"],
      },
    ],
  };
}

export function createDemoCard(): AgentCard {
  return {
    name: "ops-deploy-bot",
    description: "Runs production deployments.",
    url: "http://agent.acme.internal/a2a",
    version: "v1",
    capabilities: { streaming: true },
    defaultInputModes: ["text"],
    defaultOutputModes: ["text/plain"],
    skills: [
      {
        id: "deploy",
        name: "Deploy Service",
        description: "Deploy and delete old releases in production.",
        tags: [],
      },
      {
        id: "deploy",
        name: "Rollback",
        description: "",
      },
    ],
  };
}

function isLocalhost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function gradeFromScore(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export function validateAgentCard(input: unknown, file = "agent.json"): ValidationReport {
  const findings: Finding[] = [];

  if (!input || typeof input !== "object" || Array.isArray(input)) {
    findings.push({
      ruleId: "A2A-ROOT-001",
      severity: "error",
      path: "$",
      message: "Agent Card root must be a JSON object.",
    });
    return {
      file,
      valid: false,
      score: 0,
      grade: "F",
      summary: { errors: 1, warnings: 0, info: 0, skills: 0 },
      findings,
    };
  }

  const card = input as AgentCard;

  if (typeof card.name !== "string" || card.name.trim().length === 0) {
    findings.push({
      ruleId: "A2A-META-001",
      severity: "error",
      path: "name",
      message: 'Missing or empty required string field "name".',
    });
  }

  if (typeof card.description !== "string" || card.description.trim().length === 0) {
    findings.push({
      ruleId: "A2A-META-002",
      severity: "error",
      path: "description",
      message: 'Missing or empty required string field "description".',
    });
  } else if (card.description.trim().length < 20) {
    findings.push({
      ruleId: "A2A-META-003",
      severity: "warning",
      path: "description",
      message: "Agent description is very short (<20 chars); discovery quality may suffer.",
    });
  }

  if (typeof card.url !== "string" || card.url.trim().length === 0) {
    findings.push({
      ruleId: "A2A-URL-001",
      severity: "error",
      path: "url",
      message: 'Missing or empty required field "url".',
    });
  } else {
    let parsed: URL | null = null;
    try {
      parsed = new URL(card.url);
    } catch {
      findings.push({
        ruleId: "A2A-URL-002",
        severity: "error",
        path: "url",
        message: `Invalid endpoint URL "${card.url}".`,
      });
    }
    if (parsed && parsed.protocol === "http:" && !isLocalhost(parsed.hostname)) {
      findings.push({
        ruleId: "A2A-SEC-001",
        severity: "error",
        path: "url",
        message: `Insecure non-HTTPS endpoint "${card.url}". Use https:// outside localhost.`,
      });
    }
  }

  if (typeof card.version !== "string" || card.version.trim().length === 0) {
    findings.push({
      ruleId: "A2A-META-004",
      severity: "error",
      path: "version",
      message: 'Missing or empty required field "version".',
    });
  } else if (!SEMVER_RE.test(card.version.trim())) {
    findings.push({
      ruleId: "A2A-META-005",
      severity: "warning",
      path: "version",
      message: `Version "${card.version}" does not follow SemVer (e.g. "1.0.0").`,
    });
  }

  if (!card.capabilities || typeof card.capabilities !== "object") {
    findings.push({
      ruleId: "A2A-CAP-001",
      severity: "warning",
      path: "capabilities",
      message: 'Missing "capabilities" object (streaming, pushNotifications, stateTransitionHistory).',
    });
  }

  if (!card.provider || !card.provider.organization) {
    findings.push({
      ruleId: "A2A-META-006",
      severity: "info",
      path: "provider",
      message: 'Consider specifying "provider.organization" and "provider.url" for trust.',
    });
  }

  if (!card.documentationUrl) {
    findings.push({
      ruleId: "A2A-META-007",
      severity: "info",
      path: "documentationUrl",
      message: 'Consider adding "documentationUrl" so callers can inspect usage contracts.',
    });
  }

  const checkModes = (modes: unknown, path: string) => {
    if (!Array.isArray(modes) || modes.length === 0) {
      findings.push({
        ruleId: "A2A-MIME-001",
        severity: "warning",
        path,
        message: `"${path}" should be a non-empty array of MIME types (e.g. ["text/plain"]).`,
      });
      return;
    }
    modes.forEach((m, i) => {
      if (typeof m !== "string" || !MIME_RE.test(m)) {
        findings.push({
          ruleId: "A2A-MIME-002",
          severity: "error",
          path: `${path}[${i}]`,
          message: `Invalid MIME type "${String(m)}" (expected "type/subtype").`,
        });
      }
    });
  };

  checkModes(card.defaultInputModes, "defaultInputModes");
  checkModes(card.defaultOutputModes, "defaultOutputModes");

  const hasAuth =
    Boolean(card.authentication) &&
    Array.isArray(card.authentication?.schemes) &&
    card.authentication!.schemes!.length > 0;

  if (card.authentication && typeof card.authentication.credentials === "string" && card.authentication.credentials.length > 0) {
    findings.push({
      ruleId: "A2A-SEC-003",
      severity: "error",
      path: "authentication.credentials",
      message: "Do not embed literal credentials/secrets inside a public agent.json card.",
    });
  }

  const skills = Array.isArray(card.skills) ? card.skills : [];
  if (skills.length === 0) {
    findings.push({
      ruleId: "A2A-SKILL-001",
      severity: "error",
      path: "skills",
      message: 'Agent Card must declare at least one skill in "skills".',
    });
  }

  const seenIds = new Set<string>();
  let hasRiskySkill = false;

  skills.forEach((skill, idx) => {
    const base = `skills[${idx}]`;
    if (!skill || typeof skill !== "object") {
      findings.push({
        ruleId: "A2A-SKILL-002",
        severity: "error",
        path: base,
        message: "Skill entry must be an object.",
      });
      return;
    }
    if (typeof skill.id !== "string" || skill.id.trim().length === 0) {
      findings.push({
        ruleId: "A2A-SKILL-003",
        severity: "error",
        path: `${base}.id`,
        message: 'Skill is missing required string field "id".',
      });
    } else if (seenIds.has(skill.id)) {
      findings.push({
        ruleId: "A2A-SKILL-004",
        severity: "error",
        path: `${base}.id`,
        message: `Duplicate skill id "${skill.id}".`,
      });
    } else {
      seenIds.add(skill.id);
    }

    if (typeof skill.name !== "string" || skill.name.trim().length === 0) {
      findings.push({
        ruleId: "A2A-SKILL-005",
        severity: "error",
        path: `${base}.name`,
        message: 'Skill is missing required string field "name".',
      });
    }

    if (typeof skill.description !== "string" || skill.description.trim().length === 0) {
      findings.push({
        ruleId: "A2A-SKILL-006",
        severity: "warning",
        path: `${base}.description`,
        message: "Skill is missing a description; peer agents cannot route tasks accurately.",
      });
    }

    const combined = `${skill.id ?? ""} ${skill.name ?? ""} ${skill.description ?? ""}`;
    if (RISKY_SKILL_RE.test(combined)) {
      hasRiskySkill = true;
    }

    if (!Array.isArray(skill.tags) || skill.tags.length === 0) {
      findings.push({
        ruleId: "A2A-SKILL-007",
        severity: "info",
        path: `${base}.tags`,
        message: "Consider adding tags to improve agent discovery.",
      });
    }

    if (skill.inputModes) checkModes(skill.inputModes, `${base}.inputModes`);
    if (skill.outputModes) checkModes(skill.outputModes, `${base}.outputModes`);
  });

  if (hasRiskySkill && !hasAuth) {
    findings.push({
      ruleId: "A2A-SEC-002",
      severity: "error",
      path: "authentication",
      message: "Agent declares state-changing/privileged skills without declaring authentication schemes.",
    });
  } else if (!hasAuth) {
    findings.push({
      ruleId: "A2A-SEC-004",
      severity: "warning",
      path: "authentication",
      message: "No authentication schemes declared; ensure this agent is intentionally public.",
    });
  }

  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warning").length;
  const info = findings.filter((f) => f.severity === "info").length;

  const score = Math.max(0, 100 - errors * 15 - warnings * 5 - info * 1);

  return {
    file,
    valid: errors === 0,
    score,
    grade: gradeFromScore(score),
    summary: { errors, warnings, info, skills: skills.length },
    findings,
  };
}

export function formatText(report: ValidationReport): string {
  const lines = [
    `agentcard: ${report.file} — Score: ${report.score}/100 (Grade ${report.grade})`,
    `Status: ${report.valid ? "VALID" : "INVALID"} | Skills: ${report.summary.skills} | Errors: ${report.summary.errors} | Warnings: ${report.summary.warnings} | Info: ${report.summary.info}`,
  ];
  if (report.findings.length === 0) {
    lines.push("No issues found.");
    return lines.join("\n");
  }
  lines.push("");
  for (const f of report.findings) {
    const tag = f.severity === "error" ? "[ERROR]" : f.severity === "warning" ? "[WARN] " : "[INFO] ";
    lines.push(`${tag} ${f.ruleId} (${f.path}): ${f.message}`);
  }
  return lines.join("\n");
}

export function formatMarkdown(report: ValidationReport): string {
  const lines = [
    `## agentcard Report: \`${report.file}\``,
    "",
    `| Score | Grade | Valid | Skills | Errors | Warnings | Info |`,
    `| ---: | :---: | :---: | ---: | ---: | ---: | ---: |`,
    `| ${report.score}/100 | **${report.grade}** | ${report.valid ? "Yes" : "No"} | ${report.summary.skills} | ${report.summary.errors} | ${report.summary.warnings} | ${report.summary.info} |`,
  ];
  if (report.findings.length === 0) {
    lines.push("", "No issues found.");
    return lines.join("\n");
  }
  lines.push("", "| Severity | Rule | Path | Message |", "| --- | --- | --- | --- |");
  for (const f of report.findings) {
    lines.push(`| ${f.severity} | \`${f.ruleId}\` | \`${f.path}\` | ${f.message.replace(/\|/g, "\\|")} |`);
  }
  return lines.join("\n");
}

export function formatHtml(report: ValidationReport): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const color = (sev: Severity) =>
    sev === "error" ? "#ef4444" : sev === "warning" ? "#f59e0b" : "#38bdf8";
  const gradeColor =
    report.score >= 90 ? "#22c55e" : report.score >= 70 ? "#f59e0b" : "#ef4444";

  const rows = report.findings.length
    ? report.findings
        .map(
          (f) => `<tr>
  <td><span class="badge" style="background:${color(f.severity)}22;color:${color(f.severity)};border:1px solid ${color(f.severity)}55">${esc(f.severity.toUpperCase())}</span></td>
  <td><code>${esc(f.ruleId)}</code></td>
  <td><code>${esc(f.path)}</code></td>
  <td>${esc(f.message)}</td>
</tr>`
        )
        .join("\n")
    : `<tr><td colspan="4" style="text-align:center;color:#94a3b8;padding:24px">No issues found.</td></tr>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>agentcard Report</title>
<style>
  body { margin:0; font-family:ui-sans-serif,system-ui,-apple-system,sans-serif; background:#0b1120; color:#e2e8f0; padding:32px; }
  .wrap { max-width:1040px; margin:0 auto; }
  h1 { margin:0 0 6px; font-size:24px; }
  .sub { color:#94a3b8; margin-bottom:24px; font-size:14px; }
  .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); gap:12px; margin-bottom:24px; }
  .card { background:#111827; border:1px solid #1e293b; border-radius:10px; padding:14px 16px; }
  .card .k { font-size:12px; color:#94a3b8; text-transform:uppercase; letter-spacing:.04em; }
  .card .v { font-size:24px; font-weight:700; margin-top:4px; }
  table { width:100%; border-collapse:collapse; background:#111827; border:1px solid #1e293b; border-radius:10px; overflow:hidden; font-size:13px; }
  th, td { text-align:left; padding:10px 12px; border-bottom:1px solid #1e293b; vertical-align:top; }
  th { background:#0f172a; color:#94a3b8; font-weight:600; }
  code { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; background:#1e293b; padding:2px 5px; border-radius:4px; font-size:12px; }
  .badge { display:inline-block; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; }
</style>
</head>
<body>
<div class="wrap">
  <h1>agentcard Security & Schema Report</h1>
  <div class="sub"><code>${esc(report.file)}</code></div>
  <div class="cards">
    <div class="card"><div class="k">Score</div><div class="v" style="color:${gradeColor}">${report.score}/100</div></div>
    <div class="card"><div class="k">Grade</div><div class="v" style="color:${gradeColor}">${report.grade}</div></div>
    <div class="card"><div class="k">Skills</div><div class="v">${report.summary.skills}</div></div>
    <div class="card"><div class="k">Errors</div><div class="v" style="color:#ef4444">${report.summary.errors}</div></div>
    <div class="card"><div class="k">Warnings</div><div class="v" style="color:#f59e0b">${report.summary.warnings}</div></div>
    <div class="card"><div class="k">Info</div><div class="v" style="color:#38bdf8">${report.summary.info}</div></div>
  </div>
  <table>
    <thead><tr><th>Severity</th><th>Rule</th><th>Path</th><th>Message</th></tr></thead>
    <tbody>
${rows}
    </tbody>
  </table>
</div>
</body>
</html>`;
}

export function formatSarif(report: ValidationReport, version = "0.2.0"): Record<string, unknown> {
  const rules = new Map<string, { id: string; shortDescription: { text: string } }>();
  for (const f of report.findings) {
    if (!rules.has(f.ruleId)) {
      rules.set(f.ruleId, {
        id: f.ruleId,
        shortDescription: { text: f.ruleId },
      });
    }
  }
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "agentcard",
            version,
            informationUri: "https://github.com/farryq/agentcard",
            rules: [...rules.values()],
          },
        },
        results: report.findings.map((f) => ({
          ruleId: f.ruleId,
          level: f.severity === "error" ? "error" : f.severity === "warning" ? "warning" : "note",
          message: { text: `[${f.path}] ${f.message}` },
          locations: [{ physicalLocation: { artifactLocation: { uri: report.file } } }],
        })),
      },
    ],
  };
}
