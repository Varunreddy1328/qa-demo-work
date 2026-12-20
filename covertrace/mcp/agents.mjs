import { connect } from './client.mjs'
import { sample } from '../core/claims.mjs'

// Two bounded, deterministic agents. The second investigates only failed cases.
export async function examine(input = sample) {
  const policy = await connect('policy')
  try {
    const decision = await policy.call('assess_claim', input)
    const support = await policy.call('lookup_clause', { clause: decision.clause })
    return { ...decision, ...support }
  } finally {
    policy.close()
  }
}
export async function investigate(fault) {
  const quality = await connect('quality')
  try {
    const run = await quality.call('run_checks', { fault })
    const evidence = []
    for (const id of run.failures) evidence.push(await quality.call('inspect_failure', { id, fault }))
    return { ...run, evidence }
  } finally {
    quality.close()
  }
}
if (
  process.argv[1] &&
  (await import('node:url')).pathToFileURL(process.argv[1]).href === import.meta.url
) {
  console.log(
    JSON.stringify(
      { policy: await examine(), triage: await investigate(process.argv[2] || 'boundary') },
      null,
      2,
    ),
  )
}
