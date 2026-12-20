import test from 'node:test'
import assert from 'node:assert/strict'
import { suite } from '../core/suite.mjs'
import { decide, sample } from '../core/claims.mjs'
import { probes, grade, policyAgent } from '../core/agents.mjs'
import { connect } from '../mcp/client.mjs'
import { examine, investigate } from '../mcp/agents.mjs'

test('all reference tests are unique and green', () => {
  const result = suite()
  assert.equal(new Set(result.rows.map((r) => r.id)).size, 18)
  assert.equal(result.triage.gate, 'Ready')
})
for (const [fault, ids] of Object.entries({
  deductible: ['POL-01', 'POL-04'],
  boundary: ['POL-03', 'AI-06'],
  citation: ['AI-01', 'AI-02', 'AI-03', 'AI-04', 'AI-05', 'AI-06'],
  audit: ['LOG-01', 'LOG-03'],
})) {
  test(fault + ' blocks the release for the right reasons', () => {
    const { triage } = suite(fault)
    assert.equal(triage.gate, 'Blocked')
    assert.deepEqual(triage.failures, ids)
  })
}
test('estimates increase monotonically within the estimate band', () => {
  let last = 0
  for (let i = 1; i < 100000; i += 17) {
    const { estimate } = decide({ ...sample, amount: i })
    assert.ok(estimate >= last && estimate <= i)
    last = estimate
  }
})
test('fabricated evidence, extra fields and wrong tools fail grading', () => {
  const p = probes[0],
    original = policyAgent(p.input)
  for (const change of [
    { evidence: 'Made up' },
    { tool: 'refer_adjuster' },
    { bonus: 1 },
    { route: 'review' },
  ]) {
    assert.equal(grade(p, { ...original, ...change }).pass, false)
  }
  assert.equal(grade(p, null).pass, false)
})
test('MCP discovery and invalid arguments over stdio', async () => {
  const client = await connect('policy')
  try {
    assert.deepEqual(
      client.tools.map((t) => t.name),
      ['lookup_clause', 'assess_claim'],
    )
    await assert.rejects(client.call('lookup_clause', { clause: 'M-99' }), /Invalid/)
    await assert.rejects(client.call('other', {}), /Unknown tool/)
    assert.equal((await client.call('assess_claim', sample)).estimate, 43000)
  } finally {
    client.close()
  }
})
test('tool agents obtain evidence and investigate failed cases only', async () => {
  assert.equal((await examine()).clause, 'M-05')
  assert.deepEqual((await investigate('clean')).evidence, [])
  const result = await investigate('boundary')
  assert.deepEqual(
    result.evidence.map((e) => e.id),
    ['POL-03', 'AI-06'],
  )
})
