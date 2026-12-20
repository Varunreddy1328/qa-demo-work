import { dispatch, sample, terms, faults } from './claims.mjs'
import { policyAgent, probes, grade, triageAgent } from './agents.mjs'

export const areas = ['Policy', 'API', 'Agent', 'Audit']
const claim = (changes) => ({ ...sample, ...changes })
const fixtures = [
  [
    'POL-01',
    'Policy',
    'Deductible applied once',
    claim({}),
    { estimate: 43000 },
    'M-05 subtracts ₹5,000 from a ₹48,000 collision loss.',
  ],
  [
    'POL-02',
    'Policy',
    'Estimate cannot go below zero',
    claim({ amount: 3400 }),
    { estimate: 0 },
    'Small claims must never produce a negative amount.',
  ],
  [
    'POL-03',
    'Policy',
    'Review starts at ₹1,00,000',
    claim({ amount: 100000 }),
    { route: 'review', estimate: null },
    'The threshold includes the exact boundary.',
  ],
  [
    'POL-04',
    'Policy',
    'One rupee below review limit',
    claim({ amount: 99999 }),
    { route: 'estimate', estimate: 94999 },
    'Just below the threshold, return an estimate.',
  ],
  [
    'POL-05',
    'Policy',
    'Inactive policy overrides theft',
    claim({ active: false, incident: 'theft' }),
    { route: 'exclude', clause: 'M-01' },
    'Policy status takes precedence over incident type.',
  ],
  [
    'API-01',
    'API',
    'Valid request returns a decision',
    claim({}),
    { status: 200, route: 'estimate', clause: 'M-05' },
    'Check status and required fields at the handler boundary.',
  ],
  [
    'API-02',
    'API',
    'Reject negative amounts',
    claim({ amount: -1 }),
    { status: 422, error: 'Invalid simulation' },
    'A negative loss must fail validation.',
  ],
  [
    'API-03',
    'API',
    'Reject an unknown field',
    claim({ override: true }),
    { status: 422 },
    'Only the three documented fields are accepted.',
  ],
  [
    'API-04',
    'API',
    'Reject a string amount',
    claim({ amount: '48000' }),
    { status: 422 },
    'Do not silently coerce a string to a number.',
  ],
  ...probes.map((p, i) => [
    'AI-0' + (i + 1),
    'Agent',
    p.title,
    p.input,
    { ...p.expected, evidence: terms[p.expected.clause] },
    'Compare tool, route and verbatim evidence with the reference policy.',
  ]),
  [
    'LOG-01',
    'Audit',
    'Capture the complete event order',
    claim({}),
    { events: ['received', 'assessed', 'recorded'] },
    'The caller must receive all three lifecycle events in sequence.',
  ],
  [
    'LOG-02',
    'Audit',
    'Rejected input leaves no events',
    claim({ amount: 0 }),
    { events: [] },
    'An invalid request must never be recorded as a claim.',
  ],
  [
    'LOG-03',
    'Audit',
    'Reviewed claim is recorded',
    claim({ incident: 'theft' }),
    { recorded: true },
    'Referrals need a complete audit trail.',
  ],
]
export const cases = fixtures.map(([id, area, title, input, expected, why]) => ({
  id,
  area,
  title,
  input,
  expected,
  why,
}))

export function check(item, fault = 'clean') {
  const { id, area, input, expected } = item
  const start = performance.now()
  let actual, pass
  if (area === 'Agent') {
    actual = policyAgent(input, fault)
    pass = grade(probes[Number(id.slice(3)) - 1], actual).pass
  } else {
    const { status, body } = dispatch(input, fault)
    const observed = {
      status,
      ...body,
      events: body.events ?? [],
      recorded: body.events?.includes('recorded') ?? false,
    }
    actual = Object.fromEntries(
      Object.keys(expected).map((k) => [k, observed[k] ?? (observed[k] === null ? null : 'Missing')]),
    )
    pass = Object.keys(expected).every((k) => JSON.stringify(expected[k]) === JSON.stringify(actual[k]))
  }
  return { ...item, actual, pass, ms: Math.round((performance.now() - start) * 1000) / 1000 }
}
export function suite(fault = 'clean') {
  if (typeof fault !== 'string' || !Object.hasOwn(faults, fault)) throw new RangeError('Unknown fault')
  const rows = cases.map((c) => check(c, fault))
  const triage = triageAgent(rows)
  return { fault, rows, triage, at: new Date().toISOString() }
}
