import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createDemoCard,
  createStarterCard,
  formatHtml,
  formatMarkdown,
  formatSarif,
  formatText,
  validateAgentCard,
} from "./validator.js";

const VERSION = "0.2.0";

function printHelp(): void {
  console.log(`agentcard v${VERSION} — A2A Agent Card (agent.json) validator, linter & scaffolder

Usage:
  agentcard check <agent.json> [options]
  agentcard init [--out agent.json] [--name my-agent]
  agentcard --demo [options]

Options:
  --format <fmt>      Output format: text | json | markdown | html | sarif (default: text)
  --markdown          Shortcut for --format markdown
  --html              Shortcut for --format html
  --ci                Exit 1 if validation errors are found
  --min-score <n>     Exit 1 if score is below n (0..100)
  --out <file>        Output path (init card or report file)
  --name <name>       Agent name for init command
  -h, --help          Show help
  -v, --version       Show version
`);
}

function main(): void {
  const args = process.argv.slice(2);
  let format: "text" | "json" | "markdown" | "html" | "sarif" = "text";
  let ci = false;
  let demo = false;
  let minScore: number | undefined;
  let outFile: string | undefined;
  let agentName = "acme-research-agent";
  const positional: string[] = [];

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-h" || a === "--help") {
      printHelp();
      return;
    }
    if (a === "-v" || a === "--version") {
      console.log(VERSION);
      return;
    }
    if (a === "--ci") {
      ci = true;
      continue;
    }
    if (a === "--demo") {
      demo = true;
      continue;
    }
    if (a === "--markdown") {
      format = "markdown";
      continue;
    }
    if (a === "--html") {
      format = "html";
      continue;
    }
    if (a === "--min-score") {
      const val = Number(args[++i]);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        console.error("Error: --min-score must be a number between 0 and 100.");
        process.exit(2);
      }
      minScore = val;
      continue;
    }
    if (a === "--out") {
      outFile = args[++i];
      if (!outFile) {
        console.error("Error: --out requires a file path.");
        process.exit(2);
      }
      continue;
    }
    if (a === "--name") {
      agentName = args[++i] ?? agentName;
      continue;
    }
    if (a === "--format") {
      const next = args[++i];
      if (next !== "text" && next !== "json" && next !== "markdown" && next !== "html" && next !== "sarif") {
        console.error(`Error: invalid --format "${next}". Use text, json, markdown, html, or sarif.`);
        process.exit(2);
      }
      format = next;
      continue;
    }
    if (a.startsWith("-")) {
      console.error(`Error: unknown option "${a}". Use --help for usage.`);
      process.exit(2);
    }
    positional.push(a);
  }

  if (positional[0] === "init") {
    const card = createStarterCard(agentName);
    const destPath = outFile ?? "agent.json";
    writeFileSync(resolve(destPath), JSON.stringify(card, null, 2) + "\n", "utf8");
    console.log(`Created starter A2A Agent Card at ${destPath}`);
    return;
  }

  let data: unknown;
  let label = "demo-agent.json";

  if (demo) {
    data = createDemoCard();
  } else {
    const fileArg = positional[0] === "check" ? positional[1] : positional[0];
    if (!fileArg) {
      printHelp();
      process.exit(2);
    }
    label = fileArg;
    try {
      data = JSON.parse(readFileSync(resolve(fileArg), "utf8"));
    } catch (err) {
      console.error(`Error reading "${fileArg}": ${(err as Error).message}`);
      process.exit(2);
    }
  }

  const report = validateAgentCard(data, label);
  let output = "";
  if (format === "json") {
    output = JSON.stringify(report, null, 2);
  } else if (format === "markdown") {
    output = formatMarkdown(report);
  } else if (format === "html") {
    output = formatHtml(report);
  } else if (format === "sarif") {
    output = JSON.stringify(formatSarif(report, VERSION), null, 2);
  } else {
    output = formatText(report);
  }

  if (outFile) {
    writeFileSync(resolve(outFile), output + "\n", "utf8");
  } else {
    console.log(output);
  }

  if ((ci && !report.valid) || (minScore !== undefined && report.score < minScore)) {
    process.exit(1);
  }
}

main();
