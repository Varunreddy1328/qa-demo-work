# Feature verification guide

## Inputs and limits

The [workflow](../../.github/workflows/covertrace.yml) reads [the committed feature brief](../requirements/feature.txt) on pushes to main affecting CoverTrace. Change the single rule in that file alongside the implementation. This text file can change independently of the demo build. Each push tests the brief from its own revision. Pull requests run the baseline checks and validate the brief format. Manual runs use the selected sample, and a custom requirement takes precedence over the sample. Keep the requirement to one of these three English patterns.

| Supported feature | Example | Mandatory examples |
| --- | --- | --- |
| Collision review | Refer active collision claims of ₹1,00,000 or more for human review. | One rupee below, exactly at the limit, one above and maximum loss |
| Single deductible | For a collision, subtract a deductible of ₹5,000 once. | Below, equal, one above and ordinary loss |
| Theft referral | Refer theft to a human reviewer. | Low loss, high loss, inactive cover and unrelated collision |

Amounts must be positive integer rupees. The parser is intentionally narrow. Read the derived criteria before trusting an edited requirement. It rejects missing limits, multiple amounts and unsupported story categories. It does not parse arbitrary business prose or replace review of requirements.

Example for a deliberately red run — set the review requirement to ₹90,000. The app implements ₹1,00,000. This should block the pipeline. Return to the supplied review story for a clean run.

## Run on a workstation

From the covertrace folder, install the dependencies with `npm ci` and install Chromium with `npx playwright install chromium`. Node.js 24 is required.

```sh
npm run orchestrate
STORY=theft npm run orchestrate
REQUIREMENT='Refer collision claims of ₹90000 or more for human review.' npm run orchestrate
```

The first command uses the same versioned feature file as a push. These commands use deterministic choices and run actual tests. For model decisions, run a llama.cpp server locally on 127.0.0.1 port 8091 with the alias `covertrace` and structured JSON output support. Then use `npm run orchestrate:ai`. On a clean Ubuntu x64 runner, `bash scripts/ci-model.sh` downloads and verifies the [Qwen weights](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) and [llama.cpp build](https://github.com/ggml-org/llama.cpp/releases/tag/b13538) and starts the server for this run. The model download is about 491 MB. No hosted model credentials are used.

## How to inspect a decision

1. The policy MCP server returns the text for M-03, M-04 and M-05. The analyst picks one. A deterministic comparison retains the supported story clause and records any mismatch.
2. Designer, author and engineer each receive the earlier choices and relevant evidence. Their outputs are constrained to enumerated values. No requirement text is inserted into executable source.
3. The quality MCP server runs the clean checks and inspects a seeded failure. This negative control establishes that a named mutation is detectable. It does not alter subsequent API calls.
4. The generated Playwright file is created exclusively, checked with TypeScript and executed against a local Node service and an isolated SQLite database. The runner attaches API responses and a screenshot of the UI decision. The test file is removed from the working test directory after execution.
5. The reporter sees the result summary and recommends a review action. The release gate requires a full passing generated suite plus the clean reference checks. A failure cannot be voted away by the model.

## Report handoff

Open a run and inspect its summary, then download the `covertrace-orchestration-<run id>` artifact. GitHub may require login. The AI artifacts are retained for 30 days. The general regression artifacts are retained for seven days. If an early setup step fails before artifacts are generated, use that step's log.

| File | Evidence |
| --- | --- |
| `requirement.txt` | The exact rule used by this run, with surrounding whitespace removed |
| `test-plan.json` | Interpreted story, six concrete cases and selected assertion |
| `claims.spec.ts` and `implementation.mjs` | Generated tests and the developer code under test |
| `mutation-proof.json` | Seeded defect, expected value and actual outcome |
| `report.html`, `report.md` and `run.json` | Human-readable results and structured handoffs |
| `playwright-report/` and `results/` | Browser report, test attachments and traces on failure |
| `junit.xml` and `playwright.json` | Machine-readable test results |
| `receipt.json` | Decisions, timings, source revision and workflow run ID |

The checked-in example is a durable snapshot of [run 50614155061](https://github.com/Varunreddy1328/qa-demo-work/actions/runs/50614155061). It includes the recorded outcome and model decisions without copying personal or customer records. The UI regenerates its sample script using the same checked-in template. Public visitors can download a compact HTML summary directly.

## What to show in an interview

Start with the requirement and the exact ₹1 boundary. Ask what a status-only test would miss. Walk from the developer rule to the independently generated expectation and the SQL record. Show the model's M-05 suggestion and the M-04 correction. End with the first failed UI run, the selector change and the passing execution.

This repo does not connect to an employer's Rally workspace or production environments. The only external write made by the CI jobs is their own GitHub evidence. A future Rally adapter would need approved credentials, a target work item and an agreed mapping between test results and defect status.
