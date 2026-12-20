# Release investigation

## A successful response with a wrong amount

The example collision is ₹48,000. Policy M-05 sets one deductible of ₹5,000. A regression applies that deduction twice. The result has the expected status, currency and type, yet underestimates the claim by ₹5,000.

| Check | Clean | Double deductible | Why it matters |
| --- | ---: | ---: | --- |
| API-01 | 200 | 200 | A successful request alone cannot establish correctness. |
| POL-01 | ₹43,000 | ₹38,000 | A fixed business example catches the extra deduction. |
| POL-02 | ₹0 | ₹0 | The zero floor masks the defect for small amounts. |
| POL-04 | ₹94,999 | ₹89,999 | A second failure reproduces the problem near the review limit. |

Block the release. Verify that the estimate subtracts the deductible once before applying the zero floor. Rerun the small, ordinary and near-limit examples, then compare the result with the database audit record. The lab's reset restores the reference configuration.

## Why multiple layers matter

| Injected change | Failed cases | What a narrower test could miss |
| --- | --- | --- |
| Double deductible | POL-01, POL-04 | Shape and status still look correct. |
| Review threshold drift | POL-03, AI-06 | The service now estimates at the exact limit. The agent also selects the wrong next tool. |
| Wrong policy citation | AI-01 through AI-06 | The chosen route can be correct while its evidence is fabricated. |
| Missing audit event | LOG-01, LOG-03 | A visible decision can lack the final audit marker. |

These four mutations are designed examples. Catching them demonstrates sensitivity to these specific errors. It does not measure production accuracy, exhaustive coverage or model reliability.

## Engineering choices

- Keep reference data separate from the decision function. Assertions use known outputs, not a second call to the implementation.
- Validate actual storage with a second SQLite connection. The JavaScript event checks alone do not establish persistence.
- Exercise the protocol boundary by starting both MCP processes and making real JSON-RPC calls.
- Separate deterministic regression gates from optional, variable and billable model calls.
- If the policy grows, version the reference set, sample more edge cases per incident type, and measure repeated model trials before setting thresholds.
