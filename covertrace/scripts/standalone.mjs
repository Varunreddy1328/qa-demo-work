// Produce a no-install copy with the same source viewer and no network imports.
// The entry points below only use named, single-line imports from this project.
import { readFile, writeFile } from 'node:fs/promises'
const read = (path) => readFile('dist/' + path, 'utf8')
const modules = [
  'core/claims.mjs',
  'core/agents.mjs',
  'core/suite.mjs',
  'mcp/tools.mjs',
  'visual.mjs',
  'core/workflow.mjs',
  'receipt.mjs',
  'workflow-ui.mjs',
  'app.mjs',
]
const body = []
for (const path of modules) {
  const js = await read(path)
  body.push(js.replace(/^import\s+\{[^}]+\}\s+from\s+['"][^'"]+['"];?/gm, '').replace(/^export /gm, ''))
}
const sources = (await read('sources.json')).replaceAll('<', '\\u003c')
const script = 'const offlineSources=' + sources + ';\n' + body.join('\n;\n')
const mark = 'data:image/svg+xml;base64,' + Buffer.from(await read('mark.svg')).toString('base64')
const css = await read('style.css')
const html = (await read('index.html'))
  .replaceAll('./mark.svg', mark)
  .replace(/<link rel="stylesheet" href="\.\/style.css"\s*\/?>/, () => '<style>' + css + '</style>')
  .replace(
    /<script type="module" src="\.\/app.mjs"><\/script>/,
    () => '<script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (html.includes('src="./app.mjs"') || html.includes('href="./style.css"') || /^import\s/m.test(script))
  throw new Error('Failed to bundle modules')
await writeFile('dist/CoverTrace.html', html)
