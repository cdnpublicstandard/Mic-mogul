import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const SCREENS = ['Dashboard', 'Weekly planner', 'Rex Calloway', 'Guests', 'Record', 'Episodes', 'Audience', 'Reputation & politics', 'Rankings', 'News & trends', 'Finances', 'Sponsors', 'Studio & gear', 'Company', 'Personal life', 'Crises & history', 'Achievements', 'Career log', 'Saves', 'Settings', 'How to play']

async function start(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'New career' }).click()
  await page.getByRole('button', { name: /In-depth/ }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Launch the podcast' }).click()
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible()
}
async function openNav(page: Page, label: string) {
  const toggle = page.getByRole('button', { name: 'Toggle navigation' })
  if (await toggle.isVisible()) await toggle.click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: label, exact: false }).first().click()
  await expect(page.locator('main h1')).toBeVisible()
}

for (const theme of ['Dark', 'Light'] as const) {
  test(`every main screen passes WCAG AA checks, including colour contrast (${theme} theme)`, async ({ page }) => {
    test.setTimeout(120_000)
    await start(page)
    await openNav(page, 'Settings')
    await page.getByRole('button', { name: theme, exact: true }).click()
    const problems: string[] = []
    for (const s of SCREENS) {
      await openNav(page, s)
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      for (const v of r.violations) for (const n of v.nodes) problems.push(`${s} | ${v.id} | ${n.target.join(' ')} | ${n.any[0]?.message ?? n.failureSummary ?? ''}`.slice(0, 260))
    }
    expect(problems, problems.join('\n')).toEqual([])
  })
}
