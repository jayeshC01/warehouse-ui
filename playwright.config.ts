import { defineConfig, devices } from '@playwright/test'

// Optional local settings; variables already set in the shell (e.g. by the evaluator) win
try {
  process.loadEnvFile('.env.local')
} catch {
  // no .env.local
}

// The evaluator starts the UI and API itself, so there is no `webServer`
// block here: Playwright only drives the servers that are already running.
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './tests',
  // The tests share one database, so run them one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [
    ['list'],
    // Full JSON report (passes and failures), written where the evaluator asks.
    ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/results.json' }],
    ['html', { open: 'never' }],
  ],
  use: {
    baseURL,
    // No traces: they record the auth header and typed passwords
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
