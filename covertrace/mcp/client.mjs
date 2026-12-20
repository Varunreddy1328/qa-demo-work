import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'

export async function connect(target) {
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL('./server.mjs', import.meta.url)), target],
    { stdio: ['pipe', 'pipe', 'inherit'] },
  )
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  let seq = 0
  const send = (msg) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n')
  const close = () => child.stdin.end()
  // Requests on each connection are deliberately sequential.
  async function request(method, params = {}) {
    const id = ++seq
    send({ id, method, params })
    const timeout = setTimeout(() => child.kill(), 5000)
    try {
      const { value, done } = await lines.next()
      if (done) throw new Error('MCP connection closed')
      const msg = JSON.parse(value)
      if (msg.id !== id || msg.error) throw new Error(msg.error?.message || 'Unexpected response')
      return msg.result
    } finally {
      clearTimeout(timeout)
    }
  }
  try {
    const info = await request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'covertrace-cli', version: '1.0.0' },
    })
    if (info.protocolVersion !== '2025-06-18') throw new Error('Unsupported protocol')
    send({ method: 'notifications/initialized' })
    const { tools } = await request('tools/list')
    return {
      tools,
      request,
      close,
      async call(name, args) {
        const r = await request('tools/call', { name, arguments: args })
        if (r.isError) throw new Error(r.content[0].text)
        return JSON.parse(r.content[0].text)
      },
    }
  } catch (e) {
    close()
    throw e
  }
}
