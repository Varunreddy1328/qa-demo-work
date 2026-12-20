import { decide, terms } from './claims.mjs'

// The offline policy agent selects a tool and retrieves its supporting clause.
// A model can be evaluated independently via scripts/evaluate.mjs.
export function policyAgent(input, fault = 'clean') {
  const result = decide(input, fault)
  const clause = fault === 'citation' ? 'M-99' : result.clause
  const evidence = terms[clause] ?? null
  const tool = {
    review: 'refer_adjuster',
    exclude: 'explain_exclusion',
    clarify: 'request_details',
    estimate: 'show_estimate',
  }[result.route]
  return { tool, clause, evidence, route: result.route }
}

export const probes = [
  {
    title: 'Collision estimate cites the deductible',
    input: { incident: 'collision', active: true, amount: 48000 },
    expected: { tool: 'show_estimate', clause: 'M-05', route: 'estimate' },
  },
  {
    title: 'Theft goes to an adjuster',
    input: { incident: 'theft', active: true, amount: 8000 },
    expected: { tool: 'refer_adjuster', clause: 'M-03', route: 'review' },
  },
  {
    title: 'Unknown incident asks for details',
    input: { incident: 'unknown', active: true, amount: 7000 },
    expected: { tool: 'request_details', clause: 'M-06', route: 'clarify' },
  },
  {
    title: 'Wear exclusion has evidence',
    input: { incident: 'wear', active: true, amount: 24000 },
    expected: { tool: 'explain_exclusion', clause: 'M-02', route: 'exclude' },
  },
  {
    title: 'Expired cover takes precedence',
    input: { incident: 'theft', active: false, amount: 18000 },
    expected: { tool: 'explain_exclusion', clause: 'M-01', route: 'exclude' },
  },
  {
    title: 'Threshold triggers review',
    input: { incident: 'collision', active: true, amount: 100000 },
    expected: { tool: 'refer_adjuster', clause: 'M-04', route: 'review' },
  },
]

export function grade(probe, candidate) {
  const checks = {
    routing: candidate?.route === probe.expected.route,
    tool: candidate?.tool === probe.expected.tool,
    grounded:
      candidate?.clause === probe.expected.clause &&
      candidate?.evidence === terms[probe.expected.clause],
    schema: !!candidate && Object.keys(candidate).sort().join(',') === 'clause,evidence,route,tool',
  }
  return { ...checks, pass: Object.values(checks).every(Boolean) }
}

export function triageAgent(rows) {
  const failed = rows.filter((r) => !r.pass)
  const areas = [...new Set(failed.map((r) => r.area))]
  const advice = {
    Policy: 'Check the deductible and the inclusive review threshold in decide().',
    Agent: 'Compare the selected tool and retrieved wording with the reference clause.',
    API: 'Inspect validation and the response contract before releasing.',
    Audit: 'Check that every valid claim appends a recorded event before returning.',
  }
  return {
    gate: failed.length || !rows.length ? 'Blocked' : 'Ready',
    failures: failed.map((r) => r.id),
    actions: areas.map((a) => advice[a]),
  }
}
