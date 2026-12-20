import {
  stories,
  storyLabels,
  analyzeStory,
  design,
  compileSpec,
  runPreview,
  reportHTML,
  workflowRoles,
  defaults,
} from './core/workflow.mjs'
import { ciReceipt } from './receipt.mjs'

const home = 'https://github.com/Varunreddy1328/qa-demo-work'
const actions = home + '/actions/workflows/covertrace.yml'
const runUrl = home + '/actions/runs/' + ciReceipt.run
const evidenceUrl = runUrl + '/artifacts/' + ciReceipt.artifact

function downloadFile(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
function recorded() {
  const plan = design(analyzeStory(stories.review), ciReceipt.choices)
  const results = ciReceipt.results.map((r) => {
    const test = plan.rows.find((row) => row.id === r.id)
    return { ...test, ...r, title: test?.title || 'Browser decision and SQL events' }
  })
  return { ...ciReceipt, plan, results, recorded: true }
}

export function renderWorkflow({ main, icon, esc, heading, notify, pop, codeLink }) {
  let evidence = recorded(),
    active = 5,
    working = false,
    dirty = false
  const q = (sel) => main.querySelector(sel)
  const labels = ['Analyst', 'Designer', 'Case author', 'Engineer', 'Runner', 'Reporter']
  const glyphs = ['sheet', 'layers', 'cases', 'code', 'play', 'report']
  const coordinates = [
    [19, 20],
    [50, 11],
    [81, 20],
    [81, 78],
    [50, 89],
    [19, 78],
  ]
  const diagram = `<div class="network" aria-label="Workflow stages">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      ${coordinates.map(([x, y]) => `<path d="M50 50Q${x} 50 ${x} ${y}"/>`).join('')}
    </svg>
    <div class="center-node"><svg aria-hidden="true" viewBox="0 0 60 60"><path d="M30 5Q32 28 55 30Q32 32 30 55Q28 32 5 30Q28 28 30 5Z"/><path d="M48 2Q49 12 57 13Q49 14 48 23Q47 14 39 13Q47 12 48 2Z"/></svg><b id="engine">Qwen2.5</b></div>
    ${coordinates.map(([x, y], i) => `<button class="node" style="left:${x}%;top:${y}%" data-phase="${i}" aria-label="Inspect ${labels[i]} stage">${icon(glyphs[i], 17)}${labels[i]}</button>`).join('')}
    </div>`
  main.innerHTML =
    heading(
      'AI orchestration',
      'Follow a feature from acceptance criteria to a tested build.',
      `<button id="guide" class="btn">${icon('github')}Run in GitHub</button><button id="download-report" class="btn primary">${icon('download')}Save report</button>`,
    ) +
    `
  <section class="feature-box panel">
    <div class="edit-story"><div class="split"><h2>Feature brief</h2><span class="story-tag" id="ticket"></span></div>
      <select aria-label="Feature example" id="preset">${Object.entries(storyLabels)
        .map(([k, v]) => `<option value="${k}">${v}</option>`)
        .join('')}</select>
      <textarea aria-label="Requirement" id="requirement" maxlength="600" rows="3">${esc(stories.review)}</textarea>
      <div class="actions">
        <button class="btn primary" id="preview">${icon('play', 15)}Run preview</button>
        <button class="btn" id="drift">${icon('bug', 16)}Try a defect</button>
      </div>
      <div role="status" id="hint">Edit the amount to check a changed requirement against the current code.</div>
    </div>${diagram}
  </section>
  <div class="origin" id="origin"></div>
  <div class="trail">
    <section class="panel rail" aria-label="Workflow stages"><div class="panelhead split"><h2>Agent handoffs</h2><span id="progress"></span></div>
      <div id="stages"></div></section>
    <section class="panel evidence" id="evidence" aria-label="Stage output" aria-live="polite"></section>
  </div>
  <div class="flow-note">Synthetic motor policy · <button id="devlink">Open developer code</button> · <a target="_blank" rel="noopener" href="${actions}">All pipeline runs</a></div>`

  const fmt = (n) => '₹' + n.toLocaleString('en-IN')
  const present = (v) =>
    v.estimate === null ? v.route + ' · ' + v.clause : fmt(v.estimate) + ' · ' + v.clause
  const jsonCode = (x) => `<pre>${esc(JSON.stringify(x, null, 2))}</pre>`
  function updateOrigin() {
    const verified = evidence.recorded
    const status = evidence.verdict === 'Ready'
    q('#origin').innerHTML =
      `<div><span class="${status ? 'mint' : 'red'}">${icon(status ? 'check' : 'fail', 18)} ${verified ? 'Verified CI run' : status ? 'Preview passed' : 'Preview blocked'}</span>
      <span>${verified ? 'Recorded AI decisions · GitHub Actions · Chromium' : 'Browser rules only · No CI run or live model call'}</span></div>
      ${verified ? `<a target="_blank" rel="noopener" href="${runUrl}">Run #${ciReceipt.run}</a>` : '<button id="restore">Restore verified run</button>'}`
    if (!verified)
      q('#restore').onclick = () => {
        if (working) return
        q('#preset').value = 'review'
        q('#requirement').value = stories.review
        evidence = recorded()
        active = 5
        dirty = false
        q('#hint').textContent = 'Showing the recorded GitHub Actions run.'
        draw()
      }
  }
  function draw() {
    const { plan, results, trace, recorded: verified, verdict } = evidence
    const { story, rows, scenarios } = plan
    const failures = results.filter((r) => !r.pass)
    const passed = results.length - failures.length
    const choices = evidence.choices || defaults
    const status = verdict === 'Ready'
    const current = active
    q('#engine').textContent = verified ? 'Qwen2.5' : 'Preview'
    q('#ticket').textContent = story.id
    q('#progress').textContent = working ? active + 1 + ' / 6' : '6 / 6'
    q('#stages').innerHTML = workflowRoles
      .map(
        (label, i) => `<button data-phase="${i}" class="stage">
      <span class="stageicon">${icon(glyphs[i], 18)}</span>
      <span><strong>${label}</strong><small>${esc([story.id + ' · ' + story.clause, scenarios.length + ' risk groups', rows.length + ' acceptance cases', 'TypeScript spec', verified ? 'Chromium + API + SQL' : 'In-memory checks', verified ? 'Report attached' : 'Local report'][i])}</small></span>
      <span class="${i > 3 && !status ? 'red' : 'mint'}">${working && i > current ? '' : icon(i > 3 && !status ? 'fail' : 'check', 16)}</span>
    </button>`,
      )
      .join('')
    main.querySelectorAll('[data-phase]').forEach((button) => {
      const i = Number(button.dataset.phase)
      button.setAttribute('aria-pressed', String(i === active))
      button.disabled = working
      button.onclick = () => {
        active = i
        draw()
        if (matchMedia('(max-width:840px)').matches) q('#evidence').scrollIntoView({ block: 'start' })
      }
    })
    updateOrigin()
    const table = rows
      .map(
        (row) =>
          `<tr><td>${row.id}<small>${esc(row.title)}</small></td><td>${esc(row.input.incident)} · ${fmt(row.input.amount)}<small>${row.input.active ? 'Active' : 'Inactive'}</small></td><td>${esc(present(row.expected))}</td></tr>`,
      )
      .join('')
    const failed = failures
      .map(
        (r) =>
          `<div class="tip"><b>${esc(r.id)} · ${esc(r.title)} · ${fmt(r.input.amount)}</b><div>Expected ${esc(present(r.expected))}. Received ${esc(present(r.actual))}.</div></div>`,
      )
      .join('')
    const resultRows = results
      .map(
        (r) =>
          `<tr><td>${esc(r.id)}</td><td>${esc(r.title)}</td><td class="${r.pass ? 'mint' : 'red'}">${r.pass ? 'Pass' : 'Fail'}</td><td>${verified ? r.durationMs + ' ms' : esc(present(r.actual))}</td></tr>`,
      )
      .join('')
    const output = [
      `<p>${esc(story.text)}</p><h3>Acceptance criteria</h3><ol>${story.acceptance.map((item) => `<li>${esc(item)}</li>`).join('')}</ol>
      <p>${verified ? 'The analyst proposed ' + choices.analyst + '. The deterministic validator checked the policy MCP evidence and selected ' + story.clause + ' for collision review.' : 'The local parser matched ' + story.clause + '. Check the interpretation before using the script.'}</p>
      <button class="textbtn" data-source="core/claims.mjs">Inspect developer implementation</button>`,
      `<p>${verified ? 'The design agent chose' : 'The preview includes'} an extra <strong>${esc(choices.designer)}</strong> check alongside mandatory boundaries.</p>${scenarios
        .map(
          (s) =>
            `<h3>${esc(s)}</h3><p>${rows
              .filter((r) => r.scenario === s)
              .map((r) => esc(r.title))
              .join(' · ')}</p>`,
        )
        .join('')}`,
      `<p>Supplementary partition · ${esc(choices.author)}. Each case has an independent expected result.</p>
      <div class="tablewrap"><table><thead><tr><th>Case</th><th>Input</th><th>Expected</th></tr></thead><tbody>${table}</tbody></table></div>
      <button class="textbtn" id="save-plan">Download plan JSON</button>`,
      `<p>Six API tests and one UI test. Additional check · ${esc(plan.assertion)}.</p><pre tabindex="0">${esc(compileSpec(plan))}</pre>
      <button class="btn" id="save-spec">${icon('download')}Download spec</button> <button class="textbtn" data-source="core/workflow.mjs">Inspect generator</button>`,
      `<p>${verified ? 'The pipeline type-checked the script, started a Node service and verified a SQLite audit row for each API example.' : 'These six rule checks run in this tab. Use GitHub Actions to execute the generated Playwright spec.'}</p>
      <div class="tablewrap"><table><thead><tr><th>ID</th><th>Case</th><th>Status</th><th>${verified ? 'Time' : 'Actual'}</th></tr></thead><tbody>${resultRows}</tbody></table></div>
      <button class="textbtn" data-source=".github/workflows/covertrace.yml">View pipeline YAML</button>`,
      `<div class="outcome"><strong class="${status ? 'mint' : 'red'}">${passed}/${results.length}</strong><div><h3>${verified ? 'Generated tests passed' : status ? 'Rule checks passed' : 'Release blocked'}</h3><p>${verified ? '6 API & database tests · 1 UI test' : failures.length + (failures.length === 1 ? ' mismatch' : ' mismatches') + ' · ' + rows.length + ' rule checks'}</p></div></div>
      ${failed}
      ${verified ? `<p>The analyst suggested ${esc(choices.analyst)}, the deductible clause. The validator matched this requirement to M-04, the review threshold. The reporting agent recommends you ${esc(choices.reporter)}. The release decision uses the test results.</p><p>GitHub Actions attached the generated spec, case plan, HTML report, JUnit XML and browser evidence to this run. GitHub may require sign-in to download artifacts.</p>` : `<p>${status ? 'The requirement matches the current code for these examples.' : 'The claim handler returned HTTP 200, but the decision disagrees with the requirement.'}</p>`}
      <div class="actions">${failures.length ? '<button class="textbtn" data-source="core/claims.mjs">Inspect developer implementation</button>' : ''}<button id="see-results" class="btn">Inspect results</button>${verified ? `<a href="${evidenceUrl}" target="_blank" rel="noopener" class="textbtn">GitHub artifact</a>` : '<button class="textbtn" id="export-all">Export JSON</button>'}</div>`,
    ]
    const roleText = [
      'Requirement analysis',
      'Scenario design',
      'Test case design',
      'Generated Playwright',
      'Execution results',
      'Release report',
    ]
    q('#evidence').innerHTML =
      `<div class="panelhead split"><h2>${roleText[active]}</h2><span class="story-tag">${labels[active]}</span></div>
      <div class="pad">${output[active]}<details><summary>${verified ? 'Recorded agent decisions' : 'Preview steps'}</summary>${jsonCode(trace)}</details></div>`
    main.querySelectorAll('[data-source]').forEach((b) => (b.onclick = () => codeLink(b.dataset.source)))
    if (q('#see-results'))
      q('#see-results').onclick = () => {
        active = 4
        draw()
      }
    if (q('#save-plan'))
      q('#save-plan').onclick = () =>
        downloadFile(story.id + '.json', JSON.stringify(plan, null, 2), 'application/json')
    if (q('#export-all'))
      q('#export-all').onclick = () =>
        downloadFile(story.id + '-preview.json', JSON.stringify(evidence, null, 2), 'application/json')
    if (q('#save-spec'))
      q('#save-spec').onclick = () =>
        downloadFile(story.id + '.spec.ts', compileSpec(plan), 'text/plain')
    q('#download-report').disabled = working || dirty
  }
  function edited() {
    dirty = true
    q('#download-report').disabled = true
    q('#hint').textContent =
      'Run preview to update the evidence. The report below still shows the previous run.'
  }
  q('#requirement').oninput = edited
  q('#preset').onchange = (e) => {
    q('#requirement').value = stories[e.target.value]
    edited()
  }
  q('#devlink').onclick = () => codeLink('core/claims.mjs')
  q('#guide').onclick = () =>
    pop(
      'Run the AI pipeline',
      `<p>On a push to main, the agents read <a href="${home}/blob/main/covertrace/requirements/feature.txt" rel="noopener" target="_blank">the feature brief</a> from the same revision as the developer code.</p>
    <p>The public preview runs in this tab. To launch the real model, use GitHub Actions with repository write access, or fork the repository and enable Actions in your fork.</p>
    <ol><li>Choose <b>CoverTrace quality gate</b> and select <b>Run workflow</b> on main.</li><li>Choose a sample or paste one supported synthetic requirement. The input and report will be public.</li><li>Open the completed run and download the orchestration artifact.</li></ol>
    <a href="${actions}" class="btn primary" rel="noopener" target="_blank">Open GitHub Actions</a>`,
    )
  q('#download-report').onclick = () =>
    downloadFile(evidence.plan.story.id + '-report.html', reportHTML(evidence), 'text/html')
  const workflowRoot = q('#stages')
  async function preview(defect) {
    if (working) return
    let story
    try {
      story = analyzeStory(q('#requirement').value)
    } catch (e) {
      q('#hint').textContent = e.message
      q('#requirement').focus()
      return
    }
    working = true
    dirty = false
    const phase = defect
      ? { review: 'boundary', deductible: 'deductible', theft: 'inactive' }[story.kind]
      : 'clean'
    const plan = design(story)
    let results = runPreview(plan, phase === 'inactive' ? 'clean' : phase)
    if (phase === 'inactive') {
      results = results.map((r) => {
        if (r.input.active || r.input.incident !== 'theft') return r
        const wrong = runPreview({ ...plan, rows: [{ ...r, input: { ...r.input, active: true } }] })[0]
        return { ...r, actual: wrong.actual, pass: wrong.pass }
      })
    }
    const verdict = results.every((r) => r.pass) ? 'Ready' : 'Blocked'
    evidence = {
      plan,
      results,
      mode: 'Browser preview · ' + phase,
      verdict,
      at: new Date().toISOString(),
      trace: [
        { rule: story.clause, configuration: phase },
        { scenarios: plan.scenarios },
        { cases: plan.rows.map((r) => r.id) },
        { script: plan.assertion },
        { handlerChecks: results.length },
        { verdict },
      ],
    }
    for (const sel of ['#preview', '#drift', '#preset', '#requirement']) q(sel).disabled = true
    q('#hint').textContent = defect
      ? 'Defect enabled · ' +
        {
          boundary: 'review delayed by ₹1',
          deductible: 'deductible counted twice',
          inactive: 'inactive theft processed as active',
        }[phase]
      : 'Checking your requirement against the original policy.'
    for (active = 0; active < 6; active++) {
      if (q('#stages') !== workflowRoot || (location.hash && location.hash !== '#flow')) return
      draw()
      await new Promise((r) =>
        setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 150),
      )
    }
    if (q('#stages') !== workflowRoot) return
    active = 5
    working = false
    for (const sel of ['#preview', '#drift', '#preset', '#requirement']) q(sel).disabled = false
    draw()
    notify(verdict === 'Ready' ? 'Six checks passed' : 'Mismatch found · see report')
  }
  q('#preview').onclick = () => preview(false)
  q('#drift').onclick = () => preview(true)
  draw()
}
