import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function newCareer(page: Page) {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'New career' }).click()
  await expect(page.getByRole('heading', { name: 'New career' })).toBeVisible()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Launch the podcast' }).click()
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible()
}

async function openNav(page: Page, label: string) {
  const toggle = page.getByRole('button', { name: 'Toggle navigation' })
  if (await toggle.isVisible()) await toggle.click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: label, exact: false }).first().click()
}

test('create a career, record and publish a solo episode, advance a week, save and reload', async ({ page }) => {
  await newCareer(page)
  await openNav(page, 'Record')
  await expect(page.getByRole('heading', { name: 'Record', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Record solo episode' }).click()
  await expect(page.getByRole('heading', { name: 'Solo recording' })).toBeVisible()
  for (let i = 0; i < 4; i++) {
    const q = page.locator('button:has(span.uppercase)').first()
    await q.click()
  }
  await page.getByRole('button', { name: /Edit & publish/ }).click()
  await page.getByRole('button', { name: 'Publish episode' }).click()
  await expect(page.getByRole('heading', { name: 'Episodes', exact: true })).toBeVisible()
  await expect(page.locator('table tbody tr')).toHaveCount(1)
  await page.getByRole('button', { name: /Next week/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('banner').getByText(/Week 2, 2027/)).toBeVisible()
  // reload: autosave should allow continuing
  await page.reload()
  await page.getByRole('button', { name: 'Continue career' }).click()
  await expect(page.getByRole('banner').getByText(/Week 2, 2027/)).toBeVisible()
})

test('guest directory search, profile and invitation explanation', async ({ page }) => {
  await newCareer(page)
  await openNav(page, 'Guests')
  await page.getByLabel('Search', { exact: true }).fill('comedian')
  await page.getByRole('button', { name: 'View' }).first().click()
  await page.getByRole('button', { name: 'Invite to the show' }).click()
  // some guests charge more than a new show can afford; a zero offer is always sendable
  await page.getByRole('spinbutton', { name: /Appearance fee/ }).fill('0')
  await page.getByRole('button', { name: 'Send invitation' }).click()
  await expect(page.getByText('Why (visible factors)')).toBeVisible()
})

test('every main screen renders without placeholder errors', async ({ page }) => {
  await newCareer(page)
  const screens = ['Dashboard', 'Weekly planner', 'Rex Calloway', 'Guests', 'Record', 'Episodes', 'Audience', 'Reputation & politics', 'Rankings', 'News & trends', 'Finances', 'Sponsors', 'Studio & gear', 'Company', 'Personal life', 'Crises & history', 'Achievements', 'Career log', 'Saves', 'Settings', 'How to play']
  for (const s of screens) {
    await openNav(page, s)
    await expect(page.locator('main h1')).toBeVisible()
  }
})

test('dashboard has no serious accessibility violations', async ({ page }) => {
  await newCareer(page)
  await openNav(page, 'Dashboard')
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
})

test('a custom guest pack loads at career start and its guests appear in the directory', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'New career' }).click()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByLabel('Custom guest pack file').setInputFiles('examples/custom-guests.pack.json')
  await expect(page.getByText(/Harbour Town Locals.*4 guests will join/)).toBeVisible()
  await page.getByRole('button', { name: 'Launch the podcast' }).click()
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible()
  await openNav(page, 'Guests')
  await page.getByLabel('Search', { exact: true }).fill('Marguerite')
  await expect(page.getByText('Marguerite Fogg').first()).toBeVisible()
})

test('after a victory the player can keep playing in legacy mode and later retire', async ({ page }, info) => {
  const { newGame, randomPlayerInput } = await import('../../src/engine/systems/newGame')
  const { evaluateLegendEpisode } = await import('../../src/engine/systems/endgame')
  const { serialize } = await import('../../src/engine/save')
  const base = randomPlayerInput(4242)
  const s = newGame({ seed: 4242, difficulty: 'normal', player: base.player, podcast: base.podcast })
  evaluateLegendEpisode(s, { id: 'e1', week: 0, title: 'x', guestId: 'legend', isLegend: true, metrics: { guestSatisfaction: 99, quality: 99 } } as never, 'completed')
  const file = info.outputPath('won.json')
  const fs = await import('node:fs')
  fs.writeFileSync(file, serialize(s, 'won'))
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByLabel('Import save file').setInputFiles(file)
  await expect(page.getByRole('heading', { name: 'VICTORY' })).toBeVisible()
  await expect(page.getByText(/Legacy score: \d+ \/ 1000/)).toBeVisible()
  await page.getByRole('button', { name: 'Keep playing (legacy mode)' }).click()
  await expect(page.getByRole('heading', { name: 'Legacy mode' })).toBeVisible()
  await page.getByRole('button', { name: 'Retire', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Retire' }).click()
  await expect(page.getByRole('heading', { name: 'VICTORY' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Keep playing (legacy mode)' })).toHaveCount(0)
})

test('first-week guide walks through steps and can be skipped and restored', async ({ page }) => {
  await newCareer(page)
  const tour = page.getByRole('region', { name: 'Guided tour' })
  await expect(tour.getByRole('heading', { name: 'Know the goal' })).toBeVisible()
  await tour.getByRole('button', { name: /Open Rex Calloway/ }).click()
  await expect(tour.getByRole('heading', { name: 'Plan your hours' })).toBeVisible()
  await tour.getByRole('button', { name: /Open the planner/ }).click()
  await expect(tour.getByRole('heading', { name: 'Invite your first guest' })).toBeVisible()
  await tour.getByRole('button', { name: 'Skip tour' }).click()
  await expect(tour).toHaveCount(0)
  await openNav(page, 'How to play')
  await page.getByRole('button', { name: 'Show the first-week guide' }).click()
  await expect(page.getByRole('region', { name: 'Guided tour' }).getByRole('heading', { name: 'Invite your first guest' })).toBeVisible()
})

test('number fields can be cleared and retyped (age in the new-career form)', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New career' }).click()
  const age = page.getByRole('spinbutton', { name: 'Age' })
  await age.click()
  await age.press('Control+a')
  await age.press('Backspace')
  await age.pressSequentially('47')
  await expect(age).toHaveValue('47')
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Character' }).click()
  await expect(page.getByRole('spinbutton', { name: 'Age' })).toHaveValue('47')
  await page.getByRole('spinbutton', { name: 'Age' }).fill('5')
  await page.getByRole('spinbutton', { name: 'Age' }).blur()
  await expect(page.getByRole('spinbutton', { name: 'Age' })).toHaveValue('18')
})

test('next week with an unfinished recording takes you back to it instead of doing nothing', async ({ page }) => {
  await newCareer(page)
  await openNav(page, 'Record')
  await page.getByRole('button', { name: 'Record solo episode' }).click()
  await expect(page.getByRole('heading', { name: 'Solo recording' })).toBeVisible()
  await openNav(page, 'Dashboard')
  await page.getByRole('button', { name: /Next week/ }).click()
  await expect(page.getByRole('heading', { name: 'Solo recording' })).toBeVisible()
  await expect(page.getByText(/Finish the recording/)).toBeVisible()
})
