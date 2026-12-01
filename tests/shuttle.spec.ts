import { expect, type Page, test } from '@playwright/test'

function credentials(role: 'ADMIN' | 'AUDITOR' | 'TECHNICIAN') {
  const username = process.env[`EVAL_${role}_USERNAME`]
  const password = process.env[`EVAL_${role}_PASSWORD`]
  if (!username || !password) throw new Error(`Set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD`)
  return { username, password }
}

async function signIn(page: Page, role: 'ADMIN' | 'AUDITOR' | 'TECHNICIAN') {
  const { username, password } = credentials(role)
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
}

async function openShuttle(page: Page) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Shuttle' }).click()
  await expect(page.getByRole('heading', { name: 'Shuttle' })).toBeVisible()
}

for (const role of ['TECHNICIAN', 'AUDITOR', 'ADMIN'] as const) {
  test(`${role.toLowerCase()} views shuttle identifier, status and battery`, async ({ page }) => {
    await signIn(page, role)
    await openShuttle(page)

    await expect(page.getByText('SH-01')).toBeVisible()
    await expect(page.getByText('Idle', { exact: true })).toBeVisible()
    await expect(page.getByText('87%')).toBeVisible()
    await expect(page.getByRole('progressbar', { name: 'Battery level' })).toHaveAttribute('aria-valuenow', '87')

    await page.reload()
    await expect(page.getByText('SH-01')).toBeVisible()
    await expect(page.getByText('87%')).toBeVisible()
  })
}

test('shuttle page shows retry option when request fails and recovers', async ({ page }) => {
  await signIn(page, 'TECHNICIAN')

  let shouldFail = true
  await page.route('**/api/shuttle/', (route) => {
    if (shouldFail) {
      return route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ code: 'SERVICE_UNAVAILABLE', message: 'The database is temporarily unavailable.' }),
      })
    }
    return route.continue()
  })

  await openShuttle(page)
  await expect(page.getByRole('alert')).toContainText('The database is temporarily unavailable.')

  shouldFail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('SH-01')).toBeVisible()
  await expect(page.getByText('87%')).toBeVisible()
})
