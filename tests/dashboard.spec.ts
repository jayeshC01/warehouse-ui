import { expect, test } from '@playwright/test'
import { apiBaseUrl, apiLogin, openFromMenu, signIn } from './support.ts'

test('auditor views occupancy counts, 7-day chart, recent activity and searches pallets', async ({ page, request }) => {
  const { token } = await apiLogin(request, 'AUDITOR')
  const dashRes = await request.get(`${apiBaseUrl}/api/dashboard/`, {
    headers: { Authorization: `Token ${token}` },
  })
  expect(dashRes.ok()).toBeTruthy()
  const dashboard = (await dashRes.json()) as {
    capacity: number
    occupied: number
    free: number
    occupancyPercent: number
  }

  await signIn(page, 'AUDITOR')
  await openFromMenu(page, 'Dashboard')

  await expect(page.getByText(`${dashboard.occupancyPercent}%`)).toBeVisible()
  await expect(page.getByText(`of ${dashboard.capacity} storage slots`)).toBeVisible()
  await expect(page.getByText('Seven-day occupancy and free capacity')).toBeVisible()
  await expect(page.locator('[aria-label="Seven-day occupancy chart"]').getByRole('application')).toBeVisible()
  await expect(page.getByText('Recent activity')).toBeVisible()

  await page.getByLabel('Search pallets').fill('Basmati')
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toBeVisible()
  await expect(page.getByText('1 matching records')).toBeVisible()

  // Search for specific seed pallets so earlier runs' pallets can't push them off page one
  const filterGroup = page.getByRole('group', { name: 'Pallet status filter' })
  await page.getByLabel('Search pallets').fill('DEMO-0021')
  await filterGroup.getByRole('button', { name: 'Unloaded' }).click()
  await expect(page.locator('[data-pallet="DEMO-0021"]')).toBeVisible()
  await filterGroup.getByRole('button', { name: 'In stock' }).click()
  await expect(page.locator('[data-pallet="DEMO-0021"]')).toHaveCount(0)

  await page.getByLabel('Search pallets').fill('DEMO-0001')
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toBeVisible()
  await filterGroup.getByRole('button', { name: 'Unloaded' }).click()
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toHaveCount(0)
})

test('dashboard updates counts and recent activity after warehouse operations', async ({ page, request }) => {
  const { token: techToken } = await apiLogin(request, 'TECHNICIAN')
  const locRes = await request.get(`${apiBaseUrl}/api/locations/`, {
    headers: { Authorization: `Token ${techToken}` },
  })
  const locations = (await locRes.json()) as { code: string; type: string; occupied: boolean }[]
  const freeCell = locations.find((loc) => loc.type === 'STORAGE' && !loc.occupied)
  if (!freeCell) throw new Error('Need a free storage cell for dashboard live update test')

  await signIn(page, 'AUDITOR')
  await openFromMenu(page, 'Dashboard')

  const suffix = Date.now().toString(36).toUpperCase()
  const palletNumber = `DASH-${suffix}`
  let loadedPalletId: string | null = null

  try {
    const loadRes = await request.post(`${apiBaseUrl}/api/locations/${freeCell.code}/load/`, {
      headers: { Authorization: `Token ${techToken}` },
      data: {
        palletNumber,
        barcode: `DASHBC${suffix}`,
        productName: 'Dashboard Check Crate',
        quantity: 15,
      },
    })
    expect(loadRes.status()).toBe(201)
    loadedPalletId = ((await loadRes.json()) as { pallet: { id: string } }).pallet.id

    await page.getByRole('button', { name: 'Refresh' }).click()
    await expect(page.getByText(palletNumber).first()).toBeVisible()
    await expect(page.locator(`[data-pallet="${palletNumber}"]`)).toBeVisible()
  } finally {
    if (loadedPalletId) {
      await request.post(`${apiBaseUrl}/api/locations/${freeCell.code}/unload/`, {
        headers: { Authorization: `Token ${techToken}` },
        data: { palletId: loadedPalletId },
      })
    }
  }
})

test('technician cannot open dashboard route directly', async ({ page }) => {
  await signIn(page, 'TECHNICIAN')
  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
})
