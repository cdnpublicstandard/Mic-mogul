import { test, expect } from '@playwright/test'

test('Quick Run: play a whole season from the front door to the result card', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('/')
  await page.getByRole('button', { name: /Play Quick Run/ }).click()
  await page.getByRole('radio', { name: /Random run/ }).click()
  await page.getByRole('button', { name: /The Comic/ }).click()
  await expect(page.getByText('Who’s on the show this week?')).toBeVisible()
  for (let i = 0; i < 150; i++) {
    if (await page.getByTestId('result-card').count()) break
    const call = page.getByRole('button', { name: 'Take the interview' })
    if (await call.count()) { await call.click(); continue }
    const bomb = page.getByRole('button', { name: /Fact-check it/ })
    if (await bomb.count()) { await bomb.click(); continue }
    const next = page.getByRole('button', { name: /^Week \d+ →|See how your season/ })
    if (await next.count()) { await next.click(); continue }
    const ask = page.locator('button', { has: page.locator('span.text-2xl') })
    if (await ask.count()) { await ask.first().click(); continue }
    const guests = page.locator('#main button').filter({ hasText: '🎧' })
    const n = await guests.count()
    for (let k = n - 1; k >= 0; k--) if (await guests.nth(k).isEnabled()) { await guests.nth(k).click(); break }
  }
  await expect(page.getByTestId('result-card')).toBeVisible()
  await expect(page.getByRole('button', { name: /Share result/ })).toBeVisible()
  // the Career game is still one tap away
  await page.getByRole('button', { name: /Main menu/ }).click()
  await expect(page.getByRole('button', { name: 'New career' })).toBeVisible()
  expect(errors).toEqual([])
})

test('Quick Run: a run in progress survives a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Play Quick Run/ }).click()
  await page.getByRole('button', { name: /The Heart/ }).click()
  await page.locator('#main button').filter({ hasText: '🎧' }).first().click()
  await expect(page.getByText('Read the room')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Continue run/ }).click()
  await expect(page.getByText('Read the room')).toBeVisible()
})
