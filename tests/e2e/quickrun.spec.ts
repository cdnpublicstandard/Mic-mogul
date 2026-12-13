import { test, expect, type Page } from '@playwright/test'

/** Plays until the result card: takes the Legend's call, fact-checks bombshells, prefers situational questions. */
async function playToEnd(page: Page) {
  for (let i = 0; i < 200; i++) {
    if (await page.getByTestId('result-card').count()) break
    const call = page.getByRole('button', { name: 'Take the interview' })
    if (await call.count()) { await call.click(); continue }
    const bomb = page.getByRole('button', { name: /Fact-check it/ })
    if (await bomb.count()) { await bomb.click(); continue }
    const next = page.getByRole('button', { name: /^Week \d+ →|See how your season/ })
    if (await next.count()) { await next.click(); continue }
    const ask = page.locator('#main button').filter({ has: page.locator('span.text-2xl') })
    if (await ask.count()) { await ask.last().click(); continue }
    const guests = page.locator('#main button').filter({ hasText: '🎧' })
    const n = await guests.count()
    for (let k = n - 1; k >= 0; k--) if (await guests.nth(k).isEnabled()) { await guests.nth(k).click(); break }
  }
}

test('Quick Run: play a whole season from the front door to the result card', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/')
  await expect(page.getByText(/unknown podcast host/)).toBeVisible()
  await page.getByRole('button', { name: /Play Quick Run/ }).click()
  await page.getByRole('radio', { name: /Random run/ }).click()
  await page.getByRole('button', { name: /The Comic/ }).click()
  await expect(page.getByText('Who’s on the show this week?')).toBeVisible()
  await expect(page.getByLabel('Off air')).toBeVisible()
  await page.locator('#main button').filter({ hasText: '🎧' }).first().click()
  await expect(page.getByLabel('On air')).toBeVisible()
  await expect(page.getByText('You notice:')).toBeVisible()
  await playToEnd(page)
  await expect(page.getByTestId('result-card')).toBeVisible()
  await expect(page.getByRole('button', { name: /Share and challenge/ })).toBeVisible()
  await expect(page.getByText(/#qr=2\.r\./)).toBeVisible()
  // the Career game is still one tap away
  await page.getByRole('button', { name: /Main menu/ }).click()
  await expect(page.getByRole('button', { name: 'New career' })).toBeVisible()
  expect(errors).toEqual([])
})

test('Quick Run: a run in progress survives a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Play Quick Run/ }).click()
  await page.getByRole('button', { name: /Start today’s challenge/ }).click()
  await page.locator('#main button').filter({ hasText: '🎧' }).first().click()
  await expect(page.getByText('You notice:')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Continue run/ }).click()
  await expect(page.getByText('You notice:')).toBeVisible()
})

test('Quick Run: a damaged saved run is refused with a message, not a crash', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('mic-mogul/quickrun/current', JSON.stringify({ v: 2, seed: 1, week: 40, phase: 'pick' })))
  await page.reload()
  await expect(page.getByRole('button', { name: /Play Quick Run/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Continue run/ })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Quick Run: a challenge link opens the same season', async ({ page }) => {
  await page.goto('/#qr=2.r.abc123.f.n')
  await expect(page.getByText('You’ve been challenged!')).toBeVisible()
  await expect(page.getByText(/The Nerd/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Play this challenge' }).click()
  await expect(page.getByText('Who’s on the show this week?')).toBeVisible()
  const first = await page.locator('#main button').filter({ hasText: '🎧' }).allInnerTexts()
  // the same link always gives the same guests
  await page.evaluate(() => localStorage.removeItem('mic-mogul/quickrun/current'))
  await page.goto('about:blank')
  await page.goto('/#qr=2.r.abc123.f.n')
  await page.getByRole('button', { name: 'Play this challenge' }).click()
  expect(await page.locator('#main button').filter({ hasText: '🎧' }).allInnerTexts()).toEqual(first)
  // junk links are ignored
  await page.goto('about:blank')
  await page.goto('/#qr=9.x.<b>')
  await expect(page.getByRole('button', { name: 'New career' })).toBeVisible()
  await expect(page.getByText('You’ve been challenged!')).toHaveCount(0)
})

test('Quick Run: sound and motion can be switched off', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Play Quick Run/ }).click()
  await page.getByRole('button', { name: 'Mute sound' }).click()
  await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible()
  await page.getByRole('button', { name: 'Reduce motion' }).click()
  await expect(page.locator('html')).toHaveClass(/reduce-motion/)
  expect(await page.evaluate(() => localStorage.getItem('mic-mogul/sound'))).toBe('off')
})
