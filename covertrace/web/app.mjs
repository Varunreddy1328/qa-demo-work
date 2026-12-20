import { suite, areas, cases, check } from './core/suite.mjs'
import { sample, faults, terms, dispatch } from './core/claims.mjs'
import { policyAgent, triageAgent, grade, probes } from './core/agents.mjs'
import { catalog, invoke } from './mcp/tools.mjs'
import { renderWorkflow } from './workflow-ui.mjs'
import { icon, stack } from './visual.mjs'

const $ = (s) => document.querySelector(s),
  main = $('#main')
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const labels = ['Policy rules', 'API contract', 'Agent evals', 'Audit trail']
const money = (n) => '₹' + n.toLocaleString('en-IN')
const json = (x) => esc(JSON.stringify(x, null, 2))
const routes = {
  flow: 'AI workflow',
  lab: 'Test lab',
  sim: 'Claim simulator',
  agents: 'Agents & MCP',
  code: 'Source code',
}
const repo = $('#repo').href
$('#repo').innerHTML = icon('github', 19) + '<span>GitHub</span>'
$('#nav').innerHTML = Object.entries(routes)
  .map(([key, label]) => `<a href="#${key}">${icon(key)}${label}</a>`)
  .join('')
let report = suite(),
  selected = report.rows[0],
  filter = 'All',
  query = '',
  detail = 'Evidence',
  busy = false,
  notifyTimer
let chosen = 'core/claims.mjs',
  simInput = sample,
  sourceCache = typeof offlineSources === 'undefined' ? undefined : offlineSources,
  live = false
const modal = $('#modal')
function notify(text) {
  $('#toast').textContent = text
  $('#toast').classList.add('on')
  clearTimeout(notifyTimer)
  notifyTimer = setTimeout(() => $('#toast').classList.remove('on'), 3000)
}
function pop(title, body) {
  modal.innerHTML = `<div class="split"><h2 id="modal-title">${title}</h2><button aria-label="Close" class="square">${icon('close')}</button></div>${body}`
  modal.querySelector('button').onclick = () => modal.close()
  modal.showModal()
}
$('#author').onclick = $('#about').onclick = () =>
  pop(
    'Varunreddy Kesireddy',
    `<p>Quality automation engineer · Hyderabad, India</p><p>I built CoverTrace to show how I investigate a release risk across business rules, APIs, data and agent behavior. The motor policy and all examples are fictional.</p><div class="actions"><a href="${repo}" class="btn" target="_blank" rel="noopener">GitHub project</a><a href="https://www.linkedin.com/in/varunreddy-kesireddy08/" class="btn primary" target="_blank" rel="noopener">LinkedIn profile</a></div>`,
  )
function heading(title, description, buttons = '') {
  return `<div class="head"><div><h1>${title}</h1><p>${description}</p></div><div class="actions">${buttons}</div></div>`
}
const tag = (pass) =>
  `<span class="state ${pass ? '' : 'bad'}">${icon(pass ? 'check' : 'fail', 16)}${pass ? 'Passed' : 'Failed'}</span>`
const field = (key, v) =>
  `<div class="field"><span>${esc(key)}</span><strong>${esc(typeof v === 'number' && (key === 'estimate' || key === 'amount') ? money(v) : Array.isArray(v) ? v.join(' · ') : v === null ? 'None' : String(v))}</strong></div>`
const obj = (o) =>
  Object.entries(o)
    .map(([k, v]) => field(k, v))
    .join('')
function dashboard() {
  const { rows, triage, fault } = report,
    failed = triage.failures.length,
    total = rows.length,
    passed = total - failed
  const groups = areas.map((a) => rows.filter((r) => r.area === a))
  const states = groups.map((g) => g.every((r) => r.pass))
  const pct = Number(((passed * 100) / total).toFixed(1))
  main.innerHTML =
    heading(
      'Release dashboard',
      'Test a motor claims engine and trace failures to their source.',
      `<button id="inject" class="btn ${failed ? 'alert' : ''}">${icon('bug')}${failed ? faults[fault] : 'Inject fault'}${icon('down', 16)}</button><button class="btn primary" id="run">${icon('play', 16)}Run suite</button>`,
    ) +
    `
 <section class="summary panel ${failed ? 'blocked' : ''}" aria-label="Release summary">
 <div class="score">
 <div class="release">${icon(failed ? 'fail' : 'check', 17)} Release ${failed ? 'blocked' : 'ready'}</div>
 <div class="number"><strong>${pct}<span>%</span></strong><span>Pass rate</span></div>
 <div class="metrics"><div><strong>${total}</strong>Checks</div><div><strong class="mint">${passed}</strong>Passed</div><div><strong class="${failed ? 'red' : ''}">${failed}</strong>Failed</div></div></div>
 <div class="art">${stack(states)}</div>
 <div class="groups">${groups.map((g, i) => `<button data-layer="${areas[i]}" aria-pressed="${filter === areas[i]}"><i class="swatch c${i}"></i>${labels[i]}<b>${g.filter((r) => r.pass).length}<span> / ${g.length}</span></b><span class="${states[i] ? 'mint' : 'red'}">${icon(states[i] ? 'check' : 'fail', 17)}</span></button>`).join('')}</div>
 </section>
 ${failed ? `<div class="warning">${icon('bug')}<span>${failed} checks caught <strong>${faults[fault]}</strong>. Select a failed check to see why.</span><button id="clear">Reset & rerun</button></div>` : ''}
 <div class="columns"><section class="panel scenarios"><div class="panelhead split"><h2>Test cases <span id="count"></span></h2><button class="square" id="export" aria-label="Download JSON report" title="Download JSON report">${icon('download')}</button></div>
 <div class="tools"><div class="find">${icon('search', 17)}<input id="search" aria-label="Search tests" placeholder="Search tests" type="search" value="${esc(query)}"></div>
 <div class="select"><select aria-label="Filter tests" id="filter">${['All', 'Passed', 'Failed', ...areas].map((x) => `<option value="${x}" ${filter === x ? 'selected' : ''}>${x === 'All' ? 'All tests' : x}</option>`).join('')}</select>${icon('down', 16)}</div></div>
 <div class="row headers"><span>Test case</span><span>Layer</span><span>Status</span></div>
 <div id="rows"></div></section>
 <section class="panel inspector" id="inspector" aria-label="Test inspector"></section></div>
 <div class="footnote">Browser checks use the same rules as the Node API. Run the full Playwright and SQLite tests from <a href="#code">Source code</a>.</div>`
  $('#run').onclick = () => run(report.fault)
  $('#inject').onclick = chooseFault
  if ($('#clear')) $('#clear').onclick = () => run('clean')
  $('#filter').onchange = (e) => setFilter(e.target.value)
  $('#search').oninput = (e) => {
    query = e.target.value
    list()
  }
  document
    .querySelectorAll('[data-layer]')
    .forEach((b) => (b.onclick = () => setFilter(filter === b.dataset.layer ? 'All' : b.dataset.layer)))
  $('#export').onclick = () => {
    const href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.download = 'covertrace-' + report.fault + '.json'
    a.href = href
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 2500)
  }
  list()
}
function setFilter(value) {
  filter = value
  $('#filter').value = filter
  document
    .querySelectorAll('[data-layer]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layer === filter)))
  list()
}
function list() {
  const visible = report.rows.filter(
    (r) =>
      (filter === 'All' || filter === r.area || filter === (r.pass ? 'Passed' : 'Failed')) &&
      [r.id, r.area, r.title].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  if (!visible.includes(selected)) selected = visible[0]
  $('#count').textContent = visible.length
  $('#rows').innerHTML =
    visible
      .map(
        (r) =>
          `<button class="row" aria-pressed="${r === selected}" data-id="${r.id}"><span>${r.title}</span><span class="chip c${areas.indexOf(r.area)}">${r.area}</span>${tag(r.pass)}</button>`,
      )
      .join('') ||
    '<div class="empty">No matching tests. <button id="reset">Clear filters</button></div>'
  if ($('#reset'))
    $('#reset').onclick = () => {
      query = ''
      $('#search').value = ''
      setFilter('All')
    }
  document.querySelectorAll('[data-id]').forEach(
    (b) =>
      (b.onclick = () => {
        selected = visible.find((r) => r.id === b.dataset.id)
        detail = 'Evidence'
        document
          .querySelectorAll('[data-id]')
          .forEach((n) => n.setAttribute('aria-pressed', String(n === b)))
        inspect()
        if (matchMedia('(max-width: 840px)').matches) $('#inspector').scrollIntoView({ block: 'start' })
      }),
  )
  inspect()
}
function inspect() {
  const r = selected
  const panel = $('#inspector')
  panel.innerHTML = `<div class="panelhead split"><h2>${icon('inspect', 19)}Test inspector</h2>${r ? '<code>' + r.id + '</code>' : ''}</div>`
  if (!r) {
    panel.innerHTML += '<p class="empty">Select a test to inspect its result.</p>'
    return
  }
  panel.innerHTML += `<div class="inner"><div class="split title"><h3>${r.title}</h3>${tag(r.pass)}</div><p>${r.why}</p>
 <div class="tabs">${['Evidence', 'Input', 'Code'].map((x) => `<button data-detail="${x}" aria-pressed="${detail === x}">${x}</button>`).join('')}</div>
 ${
   detail === 'Input'
     ? `<pre>${json(r.input)}</pre><button class="textbtn" id="simulate">Open in simulator</button>`
     : detail === 'Code'
       ? `<pre>${esc(r.area === 'Agent' ? grade.toString() : check.toString())}</pre><a class="textbtn" id="viewfile" href="#code">View full source</a>`
       : `
 <div class="results"><div><h4>Expected</h4>${obj(r.expected)}</div><div class="${r.pass ? 'match' : 'mismatch'}"><h4>Actual</h4>${obj(r.actual)}</div></div>
 ${r.pass ? '' : `<p class="tip">${triageAgent([r]).actions[0]}</p>`}
 <details><summary>Claim input</summary><pre>${json(r.input)}</pre></details>`
 }</div>`
  panel.querySelectorAll('[data-detail]').forEach((button) => {
    button.onclick = () => {
      detail = button.dataset.detail
      inspect()
      panel.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
    }
  })
  if ($('#simulate'))
    $('#simulate').onclick = () => {
      simInput = r.input
      location.hash = 'sim'
    }
  if ($('#viewfile'))
    $('#viewfile').onclick = () => (chosen = r.area === 'Agent' ? 'core/agents.mjs' : 'core/suite.mjs')
}
const faultNotes = {
  clean: 'Run the original policy with all defects switched off.',
  deductible: 'Subtract ₹10,000 instead of ₹5,000 from collision estimates.',
  boundary: 'Move human review one rupee above the policy limit.',
  citation: 'Make the agent cite a clause that does not exist.',
  audit: 'Skip the final event on every accepted claim.',
}
function chooseFault() {
  if (busy) return
  pop(
    'Inject a fault',
    '<p>Choose one change to run all 18 checks against it. Only this browser session is affected.</p>' +
      Object.entries(faults)
        .map(
          ([k, v]) =>
            `<button class="choice" data-fault="${k}">${icon(k === 'clean' ? 'reset' : 'bug')}<span><strong>${v}</strong>${faultNotes[k]}</span></button>`,
        )
        .join(''),
  )
  modal.querySelectorAll('button[data-fault]').forEach(
    (b) =>
      (b.onclick = () => {
        modal.close()
        run(b.dataset.fault)
      }),
  )
}
async function run(fault) {
  if (busy) return
  busy = true
  $('#run').disabled = true
  $('#inject').disabled = true
  $('.summary').classList.add('running')
  try {
    const rows = []
    for (const c of cases) {
      rows.push(check(c, fault))
      if ($('#run')) $('#run').textContent = `Testing ${rows.length}/${cases.length}`
      await new Promise((r) =>
        setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 38),
      )
    }
    report = { rows, fault, triage: triageAgent(rows), at: new Date().toISOString() }
    selected = rows.find((r) => !r.pass) || rows[0]
    query = ''
    filter = report.triage.failures.length ? 'Failed' : 'All'
    detail = 'Evidence'
    if (route() === 'lab') dashboard()
    notify(`${rows.length} checks complete · ${report.triage.failures.length} failed`)
  } finally {
    busy = false
  }
}
function simulator() {
  const invalid = dispatch(simInput).status !== 200
  const input = invalid ? sample : simInput
  main.innerHTML =
    heading('Claim simulator', 'Follow a synthetic claim from intake to an estimate or referral.') +
    `<div class="columns even">
 <section class="panel pad"><h2>Motor claim</h2>${invalid ? `<p class="tip">This negative case returns 422. The editable form uses a valid example.</p><pre>${json(simInput)}</pre>` : ''}
 <form id="claim">
 <label>Incident<select name="incident">${Object.entries({
   collision: 'Collision',
   theft: 'Theft',
   wear: 'Normal wear',
   unknown: 'Unclassified',
 })
   .map(([k, v]) => `<option value="${k}" ${input.incident === k ? 'selected' : ''}>${v}</option>`)
   .join('')}</select></label>
 <label>Loss amount (₹)<input type="number" min="1" step="1" max="10000000" required name="amount" value="${input.amount}"></label>
 <label>Policy status<select name="active"><option value="yes">Active</option><option value="no" ${input.active ? '' : 'selected'}>Inactive</option></select></label>
 <button class="btn primary">${icon('play', 15)}Assess claim</button>
 </form><p id="mode">Browser mode · No personal data collected</p></section><section class="panel pad" id="decision" aria-live="polite"></section></div>
 <section class="panel pad block"><h2>Reference policy</h2>${obj(terms)}</section>`
  function output(body, audit) {
    $('#decision').innerHTML =
      `<h2>Claim decision</h2><div class="big">${{ exclude: 'Excluded', review: 'Human review', estimate: money(body.estimate ?? 0), clarify: 'Ask for details' }[body.route]}</div><p>${body.clause} · ${terms[body.clause]}</p>${obj({ route: body.route, events: body.events })}${audit ? obj({ audit: audit.eventCount + ' SQL events', id: audit.id }) : ''}<details><summary>Response JSON</summary><pre>${json(body)}</pre></details><p>Uses the clean policy. Faults only affect the test lab.</p>`
  }
  output(dispatch(input).body)
  if (live) $('#mode').textContent = 'Local API · Synthetic decisions saved in SQLite'
  $('#claim').onsubmit = async (e) => {
    e.preventDefault()
    const data = new FormData(e.target)
    const input = {
      incident: data.get('incident'),
      amount: Number(data.get('amount')),
      active: data.get('active') === 'yes',
    }
    simInput = input
    if (!live) return output(dispatch(input).body)
    const btn = e.target.querySelector('button')
    btn.disabled = true
    try {
      const r = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!r.ok) throw new Error()
      const body = await r.json(),
        audit = await fetch('/api/audit/' + body.id)
      if (!audit.ok) throw new Error()
      if ($('#decision')) output(body, await audit.json())
    } catch {
      notify('Unable to verify the local API decision.')
    } finally {
      btn.disabled = false
    }
  }
}
function agents() {
  main.innerHTML =
    heading(
      'Agents & MCP',
      'Inspect agent decisions, then call the same tools the local MCP servers expose.',
    ) +
    `<div class="columns even"><section class="panel pad"><h2>Policy agent</h2><p>Evaluate a rule-based tool choice against a reference answer.</p><label>Reference case<select id="probe">${probes.map((p, i) => `<option value="${i}">${p.title}</option>`).join('')}</select></label><label><input type="checkbox" id="corrupt"> Substitute a missing citation</label><div id="grade"></div></section>
 <section class="panel pad"><h2>Triage agent</h2><p>Investigate the current release. Only failed checks require a follow-up call.</p>
 ${obj({ configuration: faults[report.fault], decision: report.triage.gate, failures: report.triage.failures.join(', ') || 'None' })}
 ${report.triage.actions.map((t) => `<p class="tip">${t}</p>`).join('')}
 <a class="btn" href="#lab">Test lab</a></section></div>
 <section class="panel pad block"><h2>MCP tool explorer</h2><p>This page executes the tool handlers in your browser. Run <code>npm run agents -- boundary</code> locally to exercise both JSON-RPC servers over stdio.</p>
 <div class="columns even"><div><label>Server and tool<select id="tool">${Object.entries(catalog)
   .map(([s, ts]) => ts.map((t) => `<option value="${s}/${t.name}">${s} / ${t.name}</option>`).join(''))
   .join(
     '',
   )}</select></label><label>Arguments<textarea rows="6" id="args" spellcheck="false"></textarea></label><button id="call" class="btn primary">Call tool</button></div>
 <div><h3>Tool response</h3><pre id="reply" aria-live="polite"></pre></div></div>
 <details><summary>Live model evaluation</summary><p>Optional local run only. Set OPENAI_API_KEY and OPENAI_MODEL, then run <code>npm run eval:live</code>. Six synthetic examples are sent to the provider and may incur charges. The public lab never requests a key.</p></details></section>`
  const update = () => {
    const p = probes[Number($('#probe').value)],
      candidate = policyAgent(p.input, $('#corrupt').checked ? 'citation' : 'clean'),
      score = grade(p, candidate)
    $('#grade').innerHTML =
      tag(score.pass) +
      obj(candidate) +
      '<details><summary>Evaluation breakdown</summary><pre>' +
      json(score) +
      '</pre></details>'
  }
  $('#probe').onchange = $('#corrupt').onchange = update
  update()
  const tools = {
    assess_claim: sample,
    lookup_clause: { clause: 'M-05' },
    run_checks: { fault: 'boundary' },
    inspect_failure: { fault: 'boundary', id: 'POL-03' },
  }
  const call = () => {
    const [s, t] = $('#tool').value.split('/')
    try {
      $('#reply').textContent = JSON.stringify(invoke(s, t, JSON.parse($('#args').value)), null, 2)
    } catch (e) {
      $('#reply').textContent = e.message
    }
  }
  $('#call').onclick = call
  $('#tool').onchange = () => {
    $('#args').value = JSON.stringify(tools[$('#tool').value.split('/')[1]], null, 2)
    call()
  }
  $('#tool').onchange()
}
async function code() {
  main.innerHTML =
    heading(
      'Source code',
      'Explore the implementation and the tests that challenge it.',
      `<a class="btn" href="${repo}" target="_blank" rel="noopener">${icon('github')}Repository</a>`,
    ) + `<section id="files" class="panel pad">Loading files…</section>`
  try {
    sourceCache ??= await (await fetch('./sources.json')).json()
    if (!$('#files')) return
    const groups = {
      Developer: [
        'core/claims.mjs',
        'server/main.mjs',
        'web/index.html',
        'web/app.mjs',
        'web/workflow-ui.mjs',
        'web/style.css',
        'web/visual.mjs',
      ],
      Orchestration: [
        'core/workflow.mjs',
        'scripts/orchestrate.mjs',
        'scripts/ci-model.sh',
        '.github/workflows/covertrace.yml',
        'tests/workflow.test.mjs',
      ],
      Tester: ['core/suite.mjs', 'qa/claims.spec.ts', 'tests/api.test.mjs'],
      'Agents & MCP': [
        'core/agents.mjs',
        'scripts/evaluate.mjs',
        'mcp/agents.mjs',
        'mcp/server.mjs',
        'mcp/tools.mjs',
      ],
    }
    $('#files').innerHTML = `<aside>${Object.entries(groups)
      .map(
        ([label, files]) =>
          `<h4>${label}</h4>${files.map((f) => `<button data-file="${f}" aria-pressed="${f === chosen}">${f}</button>`).join('')}`,
      )
      .join(
        '',
      )}</aside><div class="file"><div class="split"><code>${chosen}</code><button class="square" id="copy" aria-label="Copy source">${icon('copy')}</button></div><pre tabindex="0">${esc(sourceCache[chosen])}</pre></div>`
    document.querySelectorAll('[data-file]').forEach(
      (b) =>
        (b.onclick = () => {
          chosen = b.dataset.file
          code()
        }),
    )
    $('#copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(sourceCache[chosen])
        notify('Source copied')
      } catch {
        notify('Select the code to copy it manually.')
      }
    }
  } catch {
    if ($('#files'))
      $('#files').textContent = 'Source unavailable here. Open the repository to read the files.'
  }
}
function route() {
  const key = location.hash.slice(1)
  return Object.hasOwn(routes, key) ? key : 'flow'
}
function render() {
  const page = route()
  document
    .querySelectorAll('nav a')
    .forEach((n) => n.setAttribute('aria-current', n.hash === '#' + page ? 'page' : 'false'))
  document.title = routes[page] + ' · CoverTrace'
  ;({
    flow: () =>
      renderWorkflow({
        main,
        icon,
        esc,
        heading,
        notify,
        pop,
        codeLink: (file) => {
          chosen = file
          location.hash = 'code'
        },
      }),
    lab: dashboard,
    sim: simulator,
    agents,
    code,
  })[page]()
  window.scrollTo(0, 0)
}
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  try {
    live = (await (await fetch('/api/health')).json()).status === 'ok'
  } catch {}
}
window.onhashchange = render
render()
