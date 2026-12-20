import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createDemoCard,
  createStarterCard,
  formatMarkdown,
  formatSarif,
  formatText,
  validateAgentCard,
} from "./validator.js";

const VERSION = "0.1.0";

function printHelp(): void {
  console.log(`agentcard v${VERSION} — A2A Agent Card (agent.json) validator, linter & scaffolder

Usage:
  agentcard check <agent.json> [options]
  agentcard init [--out agent.json] [--name my-agent]
  agentcard --demo [options]

Options:
  --format <fmt>   Output format: text | json | markdown | sarif (default: text)
  --markdown       Shortcut for --format markdown
  --ci             Exit 1 if validation errors are found
  --out <file>     Output path for init command (default: agent.json)
  --name <name>    Agent name for init command
  -h, --help       Show help
  -v, --version    Show version
`);
}

function main(): void {
  const args = process.argv.slice(2);
  let format: "text" | "json" | "markdown" | "sarif" = "text";
  let ci = false;
  let demo = false;
  let outFile = "agent.json";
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
    if (a === "--out") {
      outFile = args[++i] ?? "agent.json";
      continue;
    }
    if (a === "--name") {
      agentName = args[++i] ?? agentName;
      continue;
    }
    if (a === "--format") {
      const next = args[++i];
      if (next !== "text" && next !== "json" && next !== "markdown" && next !== "sarif") {
        console.error(`Error: invalid --format "${next}". Use text, json, markdown, or sarif.`);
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
    const dest = resolve(outFile);
    writeFileSync(dest, JSON.stringify(card, null, 2) + "\n", "utf8");
    console.log(`Created starter A2A Agent Card at ${outFile}`);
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
  if (format === "json") {
    console.log(JSON.stringify(report, null, 2));
  } else if (format === "markdown") {
    console.log(formatMarkdown(report));
  } else if (format === "sarif") {
    console.log(JSON.stringify(formatSarif(report, VERSION), null, 2));
  } else {
    console.log(formatText(report));
  }

  if (ci && !report.valid) {
    process.exit(1);
  }
}

main();
