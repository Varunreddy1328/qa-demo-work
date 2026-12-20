import { test, expect, type Page } from '@playwright/test'
class ReleaseLab {
  constructor(readonly page: Page) {}
  async inject(name: string) {
    await this.page.getByRole('button', { name: 'Inject fault' }).click()
    await this.page
      .getByRole('dialog')
      .getByRole('button', { name: new RegExp(name) })
      .click()
    await expect(this.page.getByText('Release blocked', { exact: true })).toBeVisible()
  }
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
})
test('catch the double deduction and restore the clean release', async ({ page }) => {
  const lab = new ReleaseLab(page)
  await expect(page.getByText('Release ready', { exact: true })).toBeVisible()
  await lab.inject('Double deductible')
  const inspector = page.getByRole('region', { name: 'Test inspector' })
  await expect(inspector.getByText('₹43,000', { exact: true })).toBeVisible()
  await expect(inspector.getByText('₹38,000', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Reset & rerun' }).click()
  await expect(page.getByText('Release ready', { exact: true })).toBeVisible()
})
test('search, inspect and export evidence', async ({ page }) => {
  await page.getByRole('searchbox').fill('theft goes')
  await page.getByRole('button', { name: /Theft goes to an adjuster/ }).click()
  await page.getByRole('button', { name: 'Input', exact: true }).click()
  const input = page.getByRole('region', { name: 'Test inspector' }).locator('pre')
  await expect(input).toBeVisible()
  await expect(input).toContainText('"theft"')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON report' }).click()
  expect((await download).suggestedFilename()).toBe('covertrace-clean.json')
})
test('a boundary claim has a persisted audit trail', async ({ page }) => {
  await page.getByRole('link', { name: 'Claim simulator' }).click()
  await page.getByLabel('Loss amount').fill('100000')
  await page.getByRole('button', { name: 'Assess claim' }).click()
  await expect(page.getByText('Human review', { exact: true })).toBeVisible()
  await expect(page.getByText('3 SQL events')).toBeVisible()
})
test('agent evaluation catches an unsupported clause', async ({ page }) => {
  await page.getByRole('link', { name: 'Agents & MCP' }).click()
  await page.getByLabel('Substitute a missing citation').check()
  await expect(page.getByText('Failed', { exact: true })).toBeVisible()
  await page.getByLabel('Server and tool').selectOption({ label: 'quality / inspect_failure' })
  await expect(page.locator('#reply')).toContainText('POL-03')
})
test('API response agrees with audit resource', async ({ request }) => {
  const response = await request.post('/api/claims', {
    data: { amount: 50000, incident: 'collision', active: true },
  })
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body).toMatchObject({ route: 'estimate', estimate: 45000, clause: 'M-05' })
  expect(await (await request.get('/api/audit/' + body.id)).json()).toMatchObject({
    eventCount: 3,
    estimate: 45000,
  })
})
test('source viewer exposes test files', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Workspace' })
    .getByRole('link', { name: 'Source code' })
    .click()
  await page.getByRole('button', { name: 'qa/claims.spec.ts' }).click()
  await expect(page.locator('pre')).toContainText('class ReleaseLab')
})
test('dashboard has no serious or critical axe findings', async ({ page }) => {
  await expect(page.getByText('Release ready', { exact: true })).toBeVisible()
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
  const violations = await page.evaluate(async () => {
    const { violations } = await (
      window as Window & typeof globalThis & { axe: typeof import('axe-core') }
    ).axe.run()
    return violations
      .filter((v) => ['serious', 'critical'].includes(v.impact ?? ''))
      .map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  expect(violations).toEqual([])
})

test('standalone demo works offline and exposes agent failure evidence', async ({ page }, testInfo) => {
  await page.goto('/CoverTrace.html')
  await expect(page.getByText('Release ready', { exact: true })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
  await testInfo.attach('dashboard', { body: await page.screenshot(), contentType: 'image/png' })
  await page.context().setOffline(true)
  await new ReleaseLab(page).inject('Wrong policy citation')
  const panel = page.getByRole('region', { name: 'Test inspector' })
  await expect(panel.getByText('M-99', { exact: true })).toBeVisible()
  await panel.getByRole('button', { name: 'Code', exact: true }).click()
  await panel.getByRole('link', { name: 'View full source' }).click()
  await expect(page.locator('pre')).toContainText('function grade(')
})
