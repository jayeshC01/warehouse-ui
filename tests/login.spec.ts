import { expect, test } from '@playwright/test'
import { apiBaseUrl, signIn } from './support.ts'

test('technician signs in, stays signed in after reload and signs out', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)

  const username = await signIn(page, 'TECHNICIAN')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByText(username)).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()

  await nav.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
})

test('wrong credentials show an error and keep the user on the login page', async ({ page }) => {
  await page.goto('/login')
  // Unknown username so repeated runs never lock out a demo account
  await page.getByLabel('Username').fill(`nobody_${Date.now()}`)
  await page.getByLabel('Password', { exact: true }).fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toContainText('Incorrect username or password.')
  await expect(page).toHaveURL(/\/login$/)
})

test('menu shows only the pages each role can open', async ({ page }) => {
  await signIn(page, 'TECHNICIAN')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'Shuttle' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
  await expect(nav.getByRole('link', { name: 'Users' })).toHaveCount(0)

  await page.goto('/users')
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()

  await nav.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'ADMIN')
  await nav.getByRole('link', { name: 'Users' }).click()
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toBeVisible()
})

test('mobile header opens side-panel navigation from the left menu button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, 'ADMIN')

  const menuButton = page.getByRole('button', { name: 'Open menu' })
  const accountButton = page.getByRole('button', { name: 'Account' })
  const menuBox = await menuButton.boundingBox()
  const accountBox = await accountButton.boundingBox()
  expect(menuBox).not.toBeNull()
  expect(accountBox).not.toBeNull()
  expect(menuBox!.x).toBeLessThan(accountBox!.x)
  expect(menuBox!.x).toBeLessThan(60)

  await menuButton.click()
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('link', { name: /Warehouse map/ })).toBeVisible()
  await expect(nav.getByRole('link', { name: /Dashboard/ })).toBeVisible()
  await expect(nav.getByRole('link', { name: /Users/ })).toBeVisible()

  await nav.getByRole('link', { name: /Shuttle/ }).click()
  await expect(page.getByRole('heading', { name: 'Shuttle' })).toBeVisible()
  await expect(nav).toHaveCount(0)
})

test('three wrong passwords lock the username and show the retry time', async ({ page }) => {
  await page.goto('/login')
  // Unknown username: the lockout is per username + IP, so no demo account is affected
  await page.getByLabel('Username').fill(`locked_${Date.now()}`)
  // The page clears the password after each failure, so it is typed again every time
  const submit = async () => {
    await page.getByLabel('Password', { exact: true }).fill('not-the-password')
    const response = page.waitForResponse((res) => res.url().endsWith('/api/auth/login/') && res.request().method() === 'POST')
    await page.getByRole('button', { name: 'Sign in' }).click()
    return (await response).status()
  }
  for (let attempt = 1; attempt <= 3; attempt++) expect(await submit()).toBe(401)
  expect(await submit()).toBe(429)
  await expect(page.getByRole('alert')).toContainText(/Too many failed login attempts\. Try again in \d+ seconds\./)
})

test('rate-limited login shows the API message', async ({ page }) => {
  // Real rate limiting would block the whole suite's IP for a minute, so this response is stubbed
  await page.route('**/api/auth/login/', (route) =>
    route.fulfill({
      status: 429,
      contentType: 'application/json',
      headers: { 'Retry-After': '30' },
      body: JSON.stringify({ code: 'RATE_LIMITED', message: 'Too many requests. Try again in 30 seconds.', requestId: 'pw-test' }),
    }),
  )
  await page.goto('/login')
  await page.getByLabel('Username').fill('anyone')
  await page.getByLabel('Password', { exact: true }).fill('any-password-123')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toContainText('Too many requests. Try again in 30 seconds.')
  await expect(page).toHaveURL(/\/login$/)
})

test('an ended session returns the user to login with a message', async ({ page, request }) => {
  await signIn(page, 'AUDITOR')
  // Revoking the token takes the same path as the 1-hour expiry (401 SESSION_EXPIRED)
  const token = await page.evaluate(() => localStorage.getItem('warehouse.token'))
  expect(token).toBeTruthy()
  const logoutRes = await request.post(`${apiBaseUrl}/api/auth/logout/`, { headers: { Authorization: `Token ${token}` } })
  expect(logoutRes.ok()).toBeTruthy()

  // The map polls every 3 s; the next poll is refused
  await expect(page).toHaveURL(/\/login$/, { timeout: 10_000 })
  await expect(page.getByText('Your session has expired. Please log in again.')).toBeVisible()
})

test('signing out in one tab signs out the other tabs', async ({ page, context }) => {
  await signIn(page, 'TECHNICIAN')
  const otherTab = await context.newPage()
  await otherTab.goto('/shuttle')
  await expect(otherTab.getByRole('heading', { name: 'Shuttle' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Sign out' }).click()
  await expect(otherTab).toHaveURL(/\/login$/)
  await expect(otherTab.getByText('You were signed out in another tab.')).toBeVisible()
})
