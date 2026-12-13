import { defineConfig, devices } from '@playwright/test'

/**
 * E2E tests. Uses a locally installed Chrome if PLAYWRIGHT_CHROME is set or /usr/bin/google-chrome exists,
 * otherwise Playwright's bundled Chromium (run `npx playwright install chromium`).
 */
import { existsSync } from 'node:fs'
const chrome = process.env.PLAYWRIGHT_CHROME ?? (existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined)
const launchOptions = chrome ? { executablePath: chrome } : {}

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: false,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'off', launchOptions },
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
    // Tablet: layout, contrast and the visual dashboards at iPad width (Chromium engine).
    { name: 'tablet', use: { ...devices['iPad (gen 7)'], defaultBrowserType: 'chromium', launchOptions }, testMatch: /contrast\.spec|career\.spec/, grep: /WCAG AA|visual dashboards|every main screen|Quick mode|create a career/ },
  ],
})
