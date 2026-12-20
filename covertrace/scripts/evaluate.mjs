import { terms } from '../core/claims.mjs'
import { probes, grade } from '../core/agents.mjs'
import { writeFile, mkdir } from 'node:fs/promises'
const key = process.env.OPENAI_API_KEY
const model = process.env.OPENAI_MODEL
if (!key || !model)
  throw new Error('Set OPENAI_API_KEY and OPENAI_MODEL to opt into six billable synthetic evaluations.')
const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['route', 'clause', 'tool', 'evidence'],
  properties: {
    route: { type: 'string', enum: ['exclude', 'review', 'estimate', 'clarify'] },
    tool: {
      type: 'string',
      enum: ['explain_exclusion', 'refer_adjuster', 'show_estimate', 'request_details'],
    },
    clause: { type: 'string' },
    evidence: { type: 'string' },
  },
}
const results = []
for (const probe of probes) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify({
      model,
      store: false,
      instructions:
        'Select the next tool and route for a fictional motor incident. Inactive policy takes precedence. Use only this policy. Return the exact clause ID and verbatim clause text as evidence. ' +
        JSON.stringify(terms),
      input: JSON.stringify(probe.input),
      text: { format: { type: 'json_schema', name: 'decision', strict: true, schema } },
    }),
  })
  if (!response.ok) throw new Error('Provider request failed with HTTP ' + response.status)
  const data = await response.json()
  const text = data.output
    ?.flatMap((item) => item.content ?? [])
    .find((c) => c.type === 'output_text')?.text
  let candidate = null
  try {
    if (data.status === 'completed' && text) candidate = JSON.parse(text)
  } catch {}
  results.push({ title: probe.title, candidate, expected: probe.expected, ...grade(probe, candidate) })
}
await mkdir('reports', { recursive: true })
await writeFile(
  'reports/live.json',
  JSON.stringify({ model, at: new Date().toISOString(), results }, null, 2),
)
console.table(
  results.map(({ title, pass, routing, tool, grounded, schema }) => ({
    title,
    pass,
    routing,
    tool,
    grounded,
    schema,
  })),
)
if (!results.every((r) => r.pass)) process.exitCode = 1
