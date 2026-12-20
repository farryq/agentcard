# @farryq/agentcard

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

## License

MIT © farryq
