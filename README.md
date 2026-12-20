# @farryq/agentcard

[![npm version](https://img.shields.io/npm/v/@farryq/agentcard.svg)](https://www.npmjs.com/package/@farryq/agentcard)
[![CI](https://github.com/farryq/agentcard/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/agentcard/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency A2A Agent Card (`/.well-known/agent.json`) validator, security linter & scaffolder for CI/CD.

## Quick Start

```bash
# Try it instantly with built-in demo card
npx @farryq/agentcard --demo

# Scaffold a 100/100 Grade A starter A2A Agent Card
npx @farryq/agentcard init --out agent.json --name my-research-agent

# Validate in CI with Markdown, dark HTML, or SARIF 2.1.0 output
npx @farryq/agentcard check agent.json --ci --min-score 90 --format markdown
npx @farryq/agentcard check agent.json --html --out agentcard.html
npx @farryq/agentcard check agent.json --format sarif --out agentcard.sarif
```

## GitHub Actions

```yaml
- uses: farryq/agentcard@v0.1.0
  with:
    file: .well-known/agent.json
    fail-on-error: "true"
    sarif-file: agentcard.sarif
```

## Related Tools

- [`@farryq/evalcov`](https://github.com/farryq/evalcov) — AI Agent tool & skill eval coverage analyzer
- [`@farryq/promptvar`](https://github.com/farryq/promptvar) — Prompt template variable contract checker & renderer
- [`@farryq/promptpack`](https://github.com/farryq/promptpack) — Deterministic prompt bundle compiler & SHA-256 lock

## License

MIT © farryq
