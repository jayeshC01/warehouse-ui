import { expect, test } from '@playwright/test'
import { openFromMenu, signIn } from './support.ts'

for (const role of ['TECHNICIAN', 'AUDITOR', 'ADMIN'] as const) {
  test(`${role.toLowerCase()} views shuttle identifier, status and battery`, async ({ page }) => {
    await signIn(page, role)
    await openFromMenu(page, 'Shuttle')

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

  await openFromMenu(page, 'Shuttle')
  await expect(page.getByRole('alert')).toContainText('The database is temporarily unavailable.')

  shouldFail = false
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('SH-01')).toBeVisible()
  await expect(page.getByText('87%')).toBeVisible()
})
