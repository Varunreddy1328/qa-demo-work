# CoverTrace

[![CoverTrace quality gate](https://github.com/Varunreddy1328/qa-demo-work/actions/workflows/covertrace.yml/badge.svg?branch=main)](https://github.com/Varunreddy1328/qa-demo-work/actions/workflows/covertrace.yml)

**What happens between a new requirement and a release decision?**

[Explore the AI workflow](https://raw.githack.com/Varunreddy1328/qa-demo-work/main/covertrace/CoverTrace.html) · [Inspect a successful AI run](https://github.com/Varunreddy1328/qa-demo-work/actions/runs/50614155061) · [Generated Playwright spec](docs/CT-104.spec.ts) · [Recorded evidence](docs/CT-104.json)

CoverTrace is a motor claims quality engineering project by [Varunreddy Kesireddy](https://www.linkedin.com/in/varunreddy-kesireddy08/). A small language model runs inside GitHub Actions. Five constrained agent roles work with two MCP servers, a test compiler and Playwright. The application, requirements and defects are fictional.

## Try it in one minute

1. Open **AI workflow**. The default view is a recorded CI run, with the seven generated test results and timings.
2. Open **Requirements**. The model initially suggested the deductible clause. A validator checked the intended rule against the policy text and retained the review threshold instead.
3. Inspect **Test cases** and **Playwright**. Compare the developer's [claims engine](core/claims.mjs) with the generated API and UI assertions.
4. Choose **Try a defect**. A ₹1 change causes an estimate at the exact point a human should review the claim. Inspect expected and actual decisions. **Save report** exports a standalone HTML record.
5. Change the requirement to ₹90,000 and run a preview. The code still uses ₹1,00,000. This is a requirement gap even when the endpoint returns 200.

[Download the offline demo](https://github.com/Varunreddy1328/qa-demo-work/raw/refs/heads/main/covertrace/CoverTrace.html) or [read the failure analysis](docs/investigation.md). The preview host may ask for confirmation.

## Run a real AI pipeline

A push that changes this project on main triggers [CoverTrace quality gate](https://github.com/Varunreddy1328/qa-demo-work/actions/workflows/covertrace.yml). The AI job reads [requirements/feature.txt](requirements/feature.txt) from that same commit. Update that file alongside the implementation to verify the next supported feature. The committed example covers the ₹5,000 deductible (CT-105). The public walkthrough preserves the earlier collision threshold run (CT-104).

Users with repository write access can also choose **Run workflow** on main, select a sample and optionally enter one synthetic requirement. Fork the project to run it under your own account. Never enter employer or customer information in a public workflow.

The public browser view replays a recorded run and can compile and test edited rules in memory. **Run preview** does not call a model, write to a database or launch GitHub Actions. **Run in GitHub** opens instructions for the actual workflow. [The operator guide](docs/orchestration.md) explains the accepted grammar, tools, model and evidence.

| Handoff | Model decision | Enforced by code |
| --- | --- | --- |
| Analyst | Identify a relevant policy clause | Parse one supported rule and reconcile it with policy MCP evidence |
| Scenario designer | Select an exception to probe | Include required boundary and precedence scenarios |
| Case author | Select an extra loss partition | Generate six concrete inputs and independent expected results |
| Automation engineer | Select an additional audit assertion | Compile typed code from an allowlist and type-check it |
| Execution | No model judgment | Run the regression gate and actual API, database and browser tests |
| Reporter | Prioritize a follow-up | Read test outcomes, compute the verdict and attach evidence even on test failure |

The model is Qwen2.5-0.5B-Instruct running locally on a GitHub runner through llama.cpp. It chooses structured parameters. The compiler owns the executable template. The release status comes from recorded test results. [View the model decisions](web/receipt.mjs) for a successful example and [the earlier failed run](https://github.com/Varunreddy1328/qa-demo-work/actions/runs/50613853036) that prompted a selector fix.

## Explore the regression lab

Select **Test lab** before following these examples.

1. Choose **Inject fault → Double deductible**. The engine now subtracts ₹10,000 from a ₹48,000 loss. The inspector compares the ₹38,000 estimate with the ₹43,000 reference.
2. Select **Review threshold drift**. At exactly ₹1,00,000 the service produces an estimate where a human should review the claim. Two distinct tests catch the same cause.
3. Choose **Wrong policy citation** and open **Agents & MCP**. An agent can choose the right tool while citing a nonexistent rule. Inspect the evidence check and call `inspect_failure` with a failed case ID.
4. Reset the suite and download the JSON report. Open **Source code** to compare the implementation with its tests.

The public lab requires no account or API key.

## What runs where

| Layer | Implementation | Evidence |
| --- | --- | --- |
| Browser | [Dashboard](web/app.mjs) plus [18 executable cases](core/suite.mjs) | Expected and actual values, input, export and a pass or block decision |
| Service | [Node HTTP and SQLite](server/main.mjs) | Parameterized writes in a transaction, audit join and input validation |
| QA | [Playwright + TypeScript](qa/claims.spec.ts) and [handler tests](tests/api.test.mjs) | UI, API, exports, a11y smoke scan, independent SQL assertions |
| Agent evaluation | [Reference cases and scoring](core/agents.mjs) | Tool selection, routing, exact supporting clause and response shape |
| Agent tools | [Two MCP servers](mcp/server.mjs) and [client agents](mcp/agents.mjs) | Tool discovery, assessment, evidence lookup and failed-case investigation |

The dashboard runs the real policy and tool handlers in memory. Its pass rate covers the 18 browser checks only. SQLite persistence and HTTP require the local service. MCP process communication runs locally. The standalone agent explorer is deterministic. The GitHub Actions orchestration job runs five live model calls. An independent optional rubric can also evaluate a provider model against six reference cases.

## Run locally

Use Node.js 24. Run commands from the project folder.

```sh
git clone https://github.com/Varunreddy1328/qa-demo-work.git
cd qa-demo-work/covertrace
npm ci
npm start
```

Open [the local app](http://127.0.0.1:4173). In **Claim simulator**, submit a claim to see the joined SQLite event count. The server binds to loopback. The default database is `claims.sqlite`. Set `DB_PATH=:memory:` for an ephemeral run.

```sh
npm run check
npm test
npm run gate
npm run agents -- boundary
npx playwright install chromium firefox webkit
npm run test:e2e
npx playwright show-report
```

`npm run gate -- deductible` intentionally exits with code 1. The test suite itself asserts the exact failed IDs for each defect. Playwright starts an isolated server on port 4187 and retains traces and screenshots on failure. The [CI workflow](../.github/workflows/covertrace.yml) checks the build, runs the tests on Chromium, Firefox and mobile WebKit, and uploads reports for seven days. On a push to main it also compares the public demo with the committed HTML.

## Reproduce an API check

```sh
curl -s http://127.0.0.1:4173/api/claims \
  -H 'Content-Type: application/json' \
  -d '{"incident":"collision","amount":48000,"active":true}'
```

Expect a new ID, a ₹43,000 estimate, clause `M-05` and three ordered events. Request `GET /api/audit/{id}` to check the stored record. `POST /api/runs` takes a JSON object such as `{"fault":"boundary"}`. A fault affects that run only.

## MCP and model evaluation

Copy the two entries in [mcp.example.json](mcp.example.json) into a compatible MCP client after replacing the absolute path. Both expose the tools subset of the 2025-06-18 protocol over stdio.

| Server | Tools | Scope |
| --- | --- | --- |
| policy | `assess_claim`, `lookup_clause` | Read-only assessment and clause retrieval |
| quality | `run_checks`, `inspect_failure` | Reproduce a named configuration and return evidence |

The optional [live evaluation](scripts/evaluate.mjs) requires `OPENAI_API_KEY` and `OPENAI_MODEL` in the local environment. Choose a Responses API model that supports structured output. Running `npm run eval:live` makes six potentially billable requests with synthetic inputs. It writes `reports/live.json` and exits nonzero for a missed check. No keys are read by the browser or required for CI. The rubric tests structured tool selection and evidence, not general language quality.

## Rebuild the public copy

```sh
npm run build
cp dist/CoverTrace.html CoverTrace.html
```

The copy contains the CSS, SVG, application logic and selected source files. Keep the modular sources as the editable version. This is a portfolio sandbox with a deliberately small policy, no authentication and no real payment integrations. Do not submit personal or production data.
