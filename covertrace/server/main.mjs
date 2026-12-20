import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { dispatch } from '../core/claims.mjs'
import { suite } from '../core/suite.mjs'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}
export function app(filename = ':memory:') {
  const db = new DatabaseSync(filename)
  db.exec(`CREATE TABLE IF NOT EXISTS decisions(
 id TEXT PRIMARY KEY, incident TEXT NOT NULL, amount INTEGER NOT NULL,
 active INTEGER NOT NULL, route TEXT NOT NULL, clause TEXT NOT NULL, estimate INTEGER);
 CREATE TABLE IF NOT EXISTS events(
 decision TEXT NOT NULL REFERENCES decisions(id), position INTEGER NOT NULL,
 event TEXT NOT NULL, PRIMARY KEY(decision,position));`)
  const save = db.prepare('INSERT INTO decisions VALUES (?,?,?,?,?,?,?)')
  const record = db.prepare('INSERT INTO events VALUES (?,?,?)')
  const summary =
    db.prepare(`SELECT d.id,d.incident,d.route,d.clause,d.estimate,COUNT(e.event) AS eventCount
 FROM decisions d LEFT JOIN events e ON e.decision=d.id WHERE d.id=? GROUP BY d.id`)
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    function json(status, payload) {
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(payload))
    }
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = url.pathname
      if (path.startsWith('/api/')) {
        if (req.method === 'GET' && path === '/api/health') return json(200, { status: 'ok' })
        if (req.method === 'GET' && path.startsWith('/api/audit/')) {
          const row = summary.get(path.slice('/api/audit/'.length))
          return row ? json(200, row) : json(404, { error: 'Decision not found' })
        }
        if (!['/api/claims', '/api/runs'].includes(path))
          return json(404, { error: 'Unknown endpoint' })
        if (req.method !== 'POST') return json(405, { error: 'POST required' })
        if (req.headers['content-type']?.split(';')[0] !== 'application/json')
          return json(415, { error: 'JSON required' })
        const chunks = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size > 4096) return json(413, { error: 'Payload too large' })
          chunks.push(chunk)
        }
        let body
        try {
          body = JSON.parse(Buffer.concat(chunks).toString())
        } catch {
          return json(400, { error: 'Malformed JSON' })
        }
        if (path === '/api/runs') {
          if (!body || typeof body.fault !== 'string')
            return json(422, { error: 'Provide a fault name' })
          try {
            return json(200, suite(body.fault))
          } catch (e) {
            if (e instanceof RangeError) return json(422, { error: 'Unknown fault' })
            throw e
          }
        }
        const result = dispatch(body)
        if (result.status !== 200) return json(result.status, result.body)
        const id = randomUUID(),
          { route, clause, estimate, events } = result.body
        db.exec('BEGIN IMMEDIATE')
        try {
          save.run(id, body.incident, body.amount, Number(body.active), route, clause, estimate)
          events.forEach((event, i) => record.run(id, i, event))
          db.exec('COMMIT')
        } catch (e) {
          db.exec('ROLLBACK')
          throw e
        }
        return json(200, { id, ...result.body })
      }
      if (!['GET', 'HEAD'].includes(req.method)) return json(405, { error: 'GET required' })
      const file = resolve(root, path === '/' ? 'index.html' : '.' + decodeURIComponent(path))
      const type = types[extname(file)]
      if (!file.startsWith(resolve(root) + sep) || !type) return json(404, { error: 'Not found' })
      let data
      try {
        data = await readFile(file)
      } catch {
        return json(404, { error: 'Not found' })
      }
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' })
      res.end(data)
    } catch (e) {
      console.error(e.message)
      json(500, { error: 'Unexpected error' })
    }
  })
  server.on('close', () => db.close())
  return server
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT || 4173)
  app(process.env.DB_PATH || 'claims.sqlite').listen(port, '127.0.0.1', () =>
    console.log('Local: http://127.0.0.1:' + port + '/'),
  )
}
