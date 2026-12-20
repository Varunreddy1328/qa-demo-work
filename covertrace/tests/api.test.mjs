import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { app } from '../server/main.mjs'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'covertrace-test-')),
  filename = join(dir, 'test.sqlite')
const api = app(filename)
const db = new DatabaseSync(filename, { readOnly: true })
after(() => {
  api.emit('close')
  db.close()
  rmSync(dir, { recursive: true, force: true })
})
// Exercise Node's actual request handler and database in process. The Playwright
// project separately verifies the wire protocol against a listening server.
async function send(url, options = {}) {
  const req = Object.assign(Readable.from(options.body ? [Buffer.from(options.body)] : []), {
    url,
    method: options.method ?? 'GET',
    headers: { 'content-type': options.headers?.['Content-Type'] },
  })
  let response
  await api.listeners('request')[0](req, {
    setHeader() {},
    writeHead(status) {
      this.status = status
    },
    end(payload) {
      response = new Response(payload, { status: this.status })
    },
  })
  assert.ok(response)
  return response
}
function post(body, endpoint = '/api/claims', type = 'application/json') {
  return send(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}
const input = { incident: 'collision', amount: 48000, active: true }
test('HTTP response reconciles with a separate SQL connection', async () => {
  const res = await post(input)
  assert.equal(res.status, 200)
  const result = await res.json()
  assert.equal(result.estimate, 43000)
  const row = db
    .prepare(
      'SELECT d.estimate, d.route, count(e.position) AS total FROM decisions d JOIN events e ON e.decision=d.id WHERE d.id=? GROUP BY d.id',
    )
    .get(result.id)
  assert.deepEqual({ ...row }, { estimate: 43000, route: 'estimate', total: 3 })
  const audit = await (await send('/api/audit/' + result.id)).json()
  assert.equal(audit.eventCount, 3)
  assert.deepEqual(
    db
      .prepare('SELECT event FROM events WHERE decision=? ORDER BY position')
      .all(result.id)
      .map((r) => r.event),
    ['received', 'assessed', 'recorded'],
  )
})
for (const [label, raw, code] of [
  ['negative', { ...input, amount: -1 }, 422],
  ['fraction', { ...input, amount: 1.5 }, 422],
  ['string', { ...input, amount: '1000' }, 422],
  ['unknown property', { ...input, name: 'sample' }, 422],
  ['invalid JSON', '{', 400],
  ['oversized', 'x'.repeat(4100), 413],
]) {
  test(label + ' is rejected without writes', async () => {
    const count = () => db.prepare('SELECT COUNT(*) n FROM decisions').get().n
    const n = count()
    assert.equal((await post(raw)).status, code)
    assert.equal(count(), n)
  })
}
test('method, content type and missing audit record', async () => {
  assert.equal((await post(input, '/api/claims', 'text/plain')).status, 415)
  assert.equal((await send('/api/claims')).status, 405)
  assert.equal((await send('/api/audit/missing')).status, 404)
})
test('concurrent claims are isolated', async () => {
  const replies = await Promise.all(
    [99999, 100000, 5000, 7000].map((amount) => post({ ...input, amount }).then((r) => r.json())),
  )
  assert.equal(new Set(replies.map((r) => r.id)).size, 4)
  assert.deepEqual(
    replies.map((r) => r.estimate),
    [94999, null, 0, 2000],
  )
})
test('injecting a fault never mutates real claim requests', async () => {
  const r = await post({ fault: 'deductible' }, '/api/runs')
  assert.equal((await r.json()).triage.gate, 'Blocked')
  assert.equal((await (await post(input)).json()).estimate, 43000)
  assert.equal((await post({ fault: 'invalid' }, '/api/runs')).status, 422)
})
