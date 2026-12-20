// Minimal MCP tools server. One JSON-RPC message per line, logs stay on stderr.
import { createInterface } from 'node:readline'
import { catalog, invoke } from './tools.mjs'
const target = process.argv[2]
if (!Object.hasOwn(catalog, target)) throw new Error('Choose policy or quality')
let phase = 'start'
const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...message }) + '\n')
for await (const line of createInterface({ input: process.stdin })) {
  let msg
  try {
    msg = JSON.parse(line)
  } catch {
    send({ id: null, error: { code: -32700, message: 'Parse error' } })
    continue
  }
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    send({ id: null, error: { code: -32600, message: 'Invalid request' } })
    continue
  }
  const { id, method, params } = msg
  if (id === undefined) {
    if (method === 'notifications/initialized' && phase === 'handshake') phase = 'ready'
    continue
  }
  const result = (value) => send({ id, result: value })
  const error = (code, message) => send({ id, error: { code, message } })
  if (method === 'initialize') {
    phase = 'handshake'
    result({
      protocolVersion: '2025-06-18',
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'covertrace-' + target, version: '1.0.0' },
    })
  } else if (method === 'ping') result({})
  else if (phase !== 'ready') error(-32002, 'Initialize first')
  else if (method === 'tools/list') result({ tools: catalog[target].map(({ run, ...spec }) => spec) })
  else if (method === 'tools/call') {
    if (!catalog[target].some((t) => t.name === params?.name)) {
      error(-32602, 'Unknown tool')
      continue
    }
    try {
      const output = invoke(target, params.name, params.arguments)
      result({ content: [{ type: 'text', text: JSON.stringify(output) }], isError: false })
    } catch (e) {
      result({ content: [{ type: 'text', text: e.message }], isError: true })
    }
  } else error(-32601, 'Method not found')
}
