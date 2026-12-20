// The reference stories are synthetic. Keep the oracle independent of decide().
import { dispatch } from './claims.mjs'
export const stories = {
  review:
    'Send active collision claims of ₹1,00,000 or more for human review. Return no estimate on referral.',
  deductible:
    'For an active collision claim, subtract a deductible of ₹5,000 exactly once. Never return a negative estimate.',
  theft:
    'Refer theft claims for human review when the policy is active. An inactive policy takes precedence.',
}
export const storyLabels = {
  review: 'Collision review',
  deductible: 'Single deductible',
  theft: 'Theft referral',
}
export const workflowRoles = [
  'Requirements',
  'Scenarios',
  'Test cases',
  'Playwright',
  'Execution',
  'Report',
]
export function analyzeStory(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw.length > 600)
    throw new Error('Enter a motor claim requirement of up to 600 characters.')
  const text = raw.trim()
  const s = text.toLowerCase()
  const candidates = []
  if (/theft|stolen/.test(s)) candidates.push('theft')
  if (/deductible|subtract|deduct\b/.test(s)) candidates.push('deductible')
  if (/collision/.test(s) && /review|refer|adjuster/.test(s)) candidates.push('review')
  if (
    candidates.length !== 1 ||
    /do not|don.t |without review|never refer|instead of|less than|below the limit|unless/.test(s)
  )
    throw new Error(
      'Clarify one rule at a time. Choose collision review, a fixed deductible or theft referral.',
    )
  const kind = candidates[0]
  if (kind === 'theft' && !/review|refer|adjuster/.test(s))
    throw new Error('Specify human review for theft.')
  const numbers = s.match(/[0-9][0-9,]*/g) ?? []
  if (
    kind !== 'theft' &&
    (numbers.length !== 1 || /[.][0-9]|[-−][₹\s]*[0-9]|\d\s*(?:[kl]\b|lakh|thousand|%)/.test(s))
  )
    throw new Error('Specify one positive whole-rupee amount in digits.')
  if (kind === 'theft' && numbers.length)
    throw new Error('The theft rule is independent of the amount. Remove the limit.')
  const value = kind === 'theft' ? null : Number(numbers[0].replaceAll(',', ''))
  if (
    kind === 'review' &&
    (!/at least|or more|and above|>=|≥|or above|and over/.test(s) || value < 5002 || value > 9999999)
  )
    throw new Error(
      'Specify an inclusive review limit from ₹5,002 to ₹99,99,999 using “at least” or “or more”.',
    )
  if (kind === 'deductible' && (value < 2 || value > 90000))
    throw new Error('Use a deductible between ₹2 and ₹90,000.')
  const clause = { review: 'M-04', deductible: 'M-05', theft: 'M-03' }[kind]
  const id = { review: 'CT-104', deductible: 'CT-105', theft: 'CT-103' }[kind]
  const acceptance = {
    review: [
      'Refer collisions at or above ₹' + value + ' to a reviewer.',
      'Withhold the estimate on referral.',
      'Below the limit, apply the existing ₹5,000 deductible.',
    ],
    deductible: [
      'Subtract ₹' + value + ' once for eligible collisions.',
      'Floor the estimate at zero.',
      'Keep the existing ₹1,00,000 review limit.',
    ],
    theft: [
      'Refer active theft claims regardless of amount.',
      'Return no estimate for referred claims.',
      'Exclude inactive policies first.',
    ],
  }[kind]
  return { id, kind, clause, value, text, acceptance }
}

export function optionsFor(kind) {
  return {
    analyst: ['M-03', 'M-04', 'M-05'],
    designer: ['inactive policy', 'unknown incident', 'wear exclusion'],
    author: ['low loss', 'ordinary loss', 'near review limit'],
    engineer: ['ordered audit events', 'claim ID link', 'stored incident'],
    reporter: ['review the boundary pair', 'compare stored decisions', 'inspect the UI trace'],
  }
}
export const defaults = {
  designer: 'inactive policy',
  author: 'ordinary loss',
  engineer: 'ordered audit events',
  reporter: 'review the boundary pair',
}

export function design(story, choices = {}) {
  const opts = optionsFor(story.kind)
  const pick = (key) => (opts[key].includes(choices[key]) ? choices[key] : defaults[key])
  const value = story.value,
    rows = []
  function row(scenario, title, amount, route, clause, estimate, incident = 'collision', active = true) {
    rows.push({
      id: story.id + '-' + String(rows.length + 1).padStart(2, '0'),
      scenario,
      title,
      input: { amount, incident, active },
      expected: { route, clause, estimate },
    })
  }
  const refer = (scenario, title, n) => row(scenario, title, n, 'review', 'M-04', null)
  const estimate = (scenario, title, n, excess) =>
    row(scenario, title, n, 'estimate', 'M-05', Math.max(n - excess, 0))
  if (story.kind === 'review') {
    estimate('Threshold', 'One rupee below', value - 1, 5000)
    refer('Threshold', 'Exactly at the limit', value)
    refer('Threshold', 'One rupee above', value + 1)
    refer('High exposure', 'Maximum supported amount', 10000000)
  } else if (story.kind === 'deductible') {
    estimate('Floor', 'Below the deductible', value - 1, value)
    estimate('Floor', 'Exactly at the deductible', value, value)
    estimate('Floor', 'First payable rupee', value + 1, value)
    estimate('Calculation', 'Apply only once', Math.max(48000, value + 500), value)
  } else {
    row('Referral', 'Smallest valid theft', 1, 'review', 'M-03', null, 'theft')
    row('Referral', 'High-value theft', 150000, 'review', 'M-03', null, 'theft')
    row('Precedence', 'Inactive theft policy', 48000, 'exclude', 'M-01', 0, 'theft', false)
    estimate('Isolation', 'Unaffected collision', 48000, 5000)
  }
  const extra = pick('designer'),
    partition = pick('author')
  const amount = { 'low loss': 1200, 'ordinary loss': 36000, 'near review limit': 99999 }[partition]
  if (extra === 'inactive policy')
    row('Exception', 'Inactive policy', amount, 'exclude', 'M-01', 0, 'collision', false)
  if (extra === 'unknown incident')
    row('Exception', 'Request more information', amount, 'clarify', 'M-06', null, 'unknown')
  if (extra === 'wear exclusion')
    row('Exception', 'Wear is excluded', amount, 'exclude', 'M-02', 0, 'wear')
  if (story.kind === 'theft') row('Risk sample', partition, amount, 'review', 'M-03', null, 'theft')
  else if (amount >= (story.kind === 'review' ? value : 100000)) refer('Risk sample', partition, amount)
  else estimate('Risk sample', partition, amount, story.kind === 'deductible' ? value : 5000)
  return {
    story,
    rows,
    assertion: pick('engineer'),
    scenarios: [...new Set(rows.map((row) => row.scenario))],
  }
}

// Only closed enums and bounded numbers can enter the test file. No model-generated JS is executed.
export function compileSpec(plan) {
  const extra = {
    'ordered audit events': "expect(body.events).toEqual(['received','assessed','recorded'])",
    'claim ID link': 'expect(audit.id).toBe(body.id)',
    'stored incident': 'expect(audit.incident).toBe(item.input.incident)',
  }[plan.assertion]
  if (!extra) throw new Error('Unknown assertion')
  const fixtures = JSON.stringify(plan.rows, null, 2)
  return `import { test, expect } from '@playwright/test'

// Generated by CoverTrace. Independent expected values come from the acceptance rules.
const examples = ${fixtures}
for (const item of examples) {
  test(item.id + ' · ' + item.title, async ({ request }, info) => {
    const response = await request.post('/api/claims', { data: item.input })
    const body = await response.json()
    await info.attach('claim evidence', {
      body: JSON.stringify({case: item, status: response.status(), body}, null, 2),
      contentType: 'application/json'
    })
    expect(response.status()).toBe(200)
    expect(body).toMatchObject(item.expected)
    const stored = await request.get('/api/audit/' + body.id)
    expect(stored.status()).toBe(200)
    const audit = await stored.json()
    expect(audit).toMatchObject({...item.expected, eventCount: 3})
    ${extra}
  })
}

test('UI · ' + examples[1].id, async ({page}, info) => {
  const item = examples[1]
  await page.goto('/#sim')
  await page.getByRole('combobox', {name:/^Incident/}).selectOption(item.input.incident)
  await page.getByLabel('Loss amount').fill(String(item.input.amount))
  await page.getByRole('button',{name:'Assess claim'}).click()
  const decision = page.locator('#decision')
  await expect(decision).toContainText('3 SQL events')
  await expect(decision).toContainText(item.expected.clause)
  await expect(decision).toContainText(item.expected.route)
  await info.attach('Decision', {body:await decision.screenshot(), contentType:'image/png'})
})
`
}

export function runPreview(plan, fault = 'clean') {
  return plan.rows.map((row) => {
    const response = dispatch(row.input, fault)
    const { route, clause, estimate } = response.body
    const actual = { route, clause, estimate }
    return {
      ...row,
      actual,
      pass: response.status === 200 && Object.keys(actual).every((k) => row.expected[k] === actual[k]),
    }
  })
}
export function reportHTML(record) {
  const escape = (x) =>
    String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const { plan, results, mode, verdict } = record
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>CoverTrace · ${escape(plan.story.id)}</title>
  <style>body{font:16px/1.6 system-ui;color:#152633;margin:4% auto;max-width:1000px;padding:0 16px}h1{line-height:1.2}h2{margin-top:30px}code,pre{white-space:pre-wrap;overflow-wrap:anywhere}article{break-inside:avoid;padding:14px 18px;border-left:4px solid #00835c;background:#f3f8fa;margin:12px 0}article.fail{border-color:#bb2538}small{color:#4c5d71}a{color:#006747}</style>
  <small>COVERTRACE · ${escape(mode)} · ${escape(record.at)}</small>
  <h1>${escape(plan.story.id)} · ${escape(verdict)}</h1><p>${escape(plan.story.text)}</p>
  <h2>Acceptance criteria</h2><ul>${plan.story.acceptance.map((x) => '<li>' + escape(x) + '</li>').join('')}</ul>
  <h2>Execution evidence</h2>
  ${results.map((r) => `<article class="${r.pass ? '' : 'fail'}"><b>${escape(r.id)} · ${escape(r.title)} · ${r.pass ? 'PASS' : 'CHECK'}</b><pre>${escape(JSON.stringify(r, null, 2))}</pre></article>`).join('')}
  <h2>Agent handoffs</h2><pre>${escape(JSON.stringify(record.trace, null, 2))}</pre>
  <h2>Generated Playwright source</h2><pre>${escape(compileSpec(plan))}</pre></html>`
}
