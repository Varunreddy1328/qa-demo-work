import { mkdir, cp, readFile, writeFile } from 'node:fs/promises'
await mkdir('dist', { recursive: true })
await cp('web', 'dist', { recursive: true })
await cp('core', 'dist/core', { recursive: true })
const sources = {}
for (const path of [
  'core/workflow.mjs',
  'scripts/orchestrate.mjs',
  'scripts/ci-model.sh',
  '.github/workflows/covertrace.yml',
  'tests/workflow.test.mjs',
  'web/index.html',
  'web/app.mjs',
  'web/workflow-ui.mjs',
  'web/style.css',
  'web/visual.mjs',
  'core/claims.mjs',
  'server/main.mjs',
  'core/suite.mjs',
  'qa/claims.spec.ts',
  'tests/api.test.mjs',
  'core/agents.mjs',
  'scripts/evaluate.mjs',
  'mcp/agents.mjs',
  'mcp/server.mjs',
  'mcp/tools.mjs',
]) {
  sources[path] = path.startsWith('.github/')
    ? await readFile('../' + path, 'utf8').catch(() => readFile(path, 'utf8'))
    : await readFile(path, 'utf8')
}
await writeFile('dist/sources.json', JSON.stringify(sources))
console.log('Built CoverTrace in dist/')
await mkdir('dist/mcp', { recursive: true })
await cp('mcp/tools.mjs', 'dist/mcp/tools.mjs')
await import('./standalone.mjs')
