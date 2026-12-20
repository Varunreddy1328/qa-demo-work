// Fictional motor policy. Amounts are whole rupees. No real policies or claimants.
export const incidents = ['collision', 'theft', 'wear', 'unknown']
export const faults = {
  clean: 'No fault',
  deductible: 'Double deductible',
  boundary: 'Review threshold drift',
  citation: 'Wrong policy citation',
  audit: 'Missing audit event',
}
export const terms = {
  'M-01': 'An inactive policy has no cover.',
  'M-02': 'Normal wear is excluded.',
  'M-03': 'Theft requires human review.',
  'M-04': 'Collision losses of ₹1,00,000 or more require human review.',
  'M-05': 'For smaller collisions subtract ₹5,000 once. The estimate cannot fall below zero.',
  'M-06': 'Unclassified incidents require clarification.',
}
export const sample = { incident: 'collision', amount: 48000, active: true }

export function validClaim(input) {
  return (
    input !== null &&
    typeof input === 'object' &&
    !Array.isArray(input) &&
    Object.keys(input).length === 3 &&
    incidents.includes(input.incident) &&
    typeof input.active === 'boolean' &&
    Number.isSafeInteger(input.amount) &&
    input.amount > 0 &&
    input.amount <= 10000000
  )
}
export function decide(input, fault = 'clean') {
  if (!validClaim(input) || !Object.hasOwn(faults, fault)) throw new RangeError('Invalid simulation')
  const { active, incident, amount } = input
  if (!active) return { route: 'exclude', clause: 'M-01', estimate: 0 }
  if (incident === 'wear') return { route: 'exclude', clause: 'M-02', estimate: 0 }
  if (incident === 'theft') return { route: 'review', clause: 'M-03', estimate: null }
  if (incident === 'unknown') return { route: 'clarify', clause: 'M-06', estimate: null }
  // Fault injection stays local to one request. It never changes the base policy.
  if (amount >= (fault === 'boundary' ? 100001 : 100000))
    return { route: 'review', clause: 'M-04', estimate: null }
  const excess = fault === 'deductible' ? 10000 : 5000
  return { route: 'estimate', clause: 'M-05', estimate: Math.max(0, amount - excess) }
}

export function dispatch(input, fault = 'clean') {
  if (!validClaim(input) || typeof fault !== 'string' || !Object.hasOwn(faults, fault))
    return { status: 422, body: { error: 'Invalid simulation' } }
  const decision = decide(input, fault)
  const events = ['received', 'assessed']
  if (fault !== 'audit') events.push('recorded')
  return { status: 200, body: { ...decision, events } }
}
