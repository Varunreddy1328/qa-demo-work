import { readFile } from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  analyzeStory,
  design,
  compileSpec,
  stories,
  runPreview,
  reportHTML,
  optionsFor,
} from '../core/workflow.mjs'
for (const [kind, raw] of Object.entries(stories)) {
  test(kind + ' has independent oracles, six unique cases and an executable template', () => {
    const story = analyzeStory(raw)
    assert.equal(story.kind, kind)
    const opts = optionsFor(kind)
    for (const designer of opts.designer)
      for (const author of opts.author)
        for (const engineer of opts.engineer) {
          const plan = design(story, { designer, author, engineer })
          assert.equal(new Set(plan.rows.map((r) => r.id)).size, 6)
          assert.ok(runPreview(plan).every((r) => r.pass))
          assert.match(compileSpec(plan), /test\('UI/)
        }
  })
}
test('an edited requirement catches drift in developer code', () => {
  const changed = analyzeStory(stories.review.replace('1,00,000', '80,000'))
  const plan = design(changed)
  assert.equal(plan.rows[1].input.amount, 80000)
  assert.equal(plan.rows[1].expected.route, 'review')
  assert.equal(runPreview(plan)[1].actual.route, 'estimate')
  assert.equal(runPreview(plan)[1].pass, false)
})
test('the threshold and deductible mutations are observable', () => {
  for (const [kind, fault] of [
    ['review', 'boundary'],
    ['deductible', 'deductible'],
  ]) {
    const plan = design(analyzeStory(stories[kind]))
    assert.ok(runPreview(plan, fault).some((r) => !r.pass))
  }
})
test('ambiguous requirements stop before code generation', () => {
  for (const text of [
    '',
    'hello world',
    'Review collision above 90',
    'theft coverage',
    'subtract a deductible of -200',
    'deductible of 2.5',
    'review collision at least 900 and 800',
  ]) {
    assert.throws(() => analyzeStory(text))
  }
})
test('requirement prose is escaped in the report and excluded from the spec', () => {
  const plan = design(analyzeStory(stories.theft + ' <b>sample</b>'))
  assert.ok(!compileSpec(plan).includes('sample</b>'))
  const output = reportHTML({ plan, results: [], trace: [], mode: 'test', at: 'now', verdict: 'test' })
  assert.ok(output.includes('&lt;b&gt;sample&lt;/b&gt;'))
})

test('the feature brief in this revision produces a complete test plan', async () => {
  const brief = await readFile(new URL('../requirements/feature.txt', import.meta.url), 'utf8')
  const story = analyzeStory(brief.trim())
  const plan = design(story)
  assert.equal(plan.story.text, brief.trim())
  assert.equal(plan.rows.length, 6)
  assert.ok(plan.rows.every((row) => row.id.startsWith(story.id + '-')))
  assert.ok(compileSpec(plan).includes(plan.rows[1].id))
})
