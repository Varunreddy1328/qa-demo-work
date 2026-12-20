import { terms, incidents, faults, validClaim, decide } from '../core/claims.mjs'
import { suite } from '../core/suite.mjs'

function tool(name, description, properties, run) {
  return {
    name,
    description,
    inputSchema: {
      type: 'object',
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
    run,
  }
}
export const catalog = {
  policy: [
    tool(
      'lookup_clause',
      'Read a clause in the synthetic motor policy.',
      { clause: { type: 'string', enum: Object.keys(terms) } },
      ({ clause }) => ({ clause, evidence: terms[clause] }),
    ),
    tool(
      'assess_claim',
      'Calculate a fictional motor claim without saving it.',
      {
        incident: { type: 'string', enum: incidents },
        amount: { type: 'integer', minimum: 1, maximum: 10000000 },
        active: { type: 'boolean' },
      },
      (args) => decide(args),
    ),
  ],
  quality: [
    tool(
      'run_checks',
      'Run the reference suite with one optional defect selected by name.',
      { fault: { type: 'string', enum: Object.keys(faults) } },
      ({ fault }) => {
        const { rows, triage } = suite(fault)
        return { total: rows.length, ...triage }
      },
    ),
    tool(
      'inspect_failure',
      'Get expected and actual evidence for a failed check.',
      { fault: { type: 'string', enum: Object.keys(faults) }, id: { type: 'string' } },
      ({ fault, id }) => {
        const row = suite(fault).rows.find((r) => r.id === id && !r.pass)
        if (!row) throw new Error('No such failed check')
        return row
      },
    ),
  ],
}
export function invoke(server, name, args) {
  const t = catalog[server].find((t) => t.name === name)
  if (!t) throw new Error('Unknown tool')
  const props = t.inputSchema.properties
  if (
    !args ||
    typeof args !== 'object' ||
    Array.isArray(args) ||
    Object.keys(args).length !== Object.keys(props).length
  )
    throw new Error('Invalid arguments')
  for (const [key, def] of Object.entries(props)) {
    if (
      !Object.hasOwn(args, key) ||
      (def.enum && !def.enum.includes(args[key])) ||
      (def.type === 'string' && typeof args[key] !== 'string')
    )
      throw new Error('Invalid ' + key)
  }
  if (name === 'assess_claim' && !validClaim(args)) throw new Error('Invalid claim')
  return t.run(args)
}
