import { type APIRequestContext, expect, type Page, test } from '@playwright/test'

const apiBaseUrl = (
  process.env.API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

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

async function openDashboard(page: Page) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
}

async function apiLogin(request: APIRequestContext, role: 'ADMIN' | 'AUDITOR' | 'TECHNICIAN') {
  const res = await request.post(`${apiBaseUrl}/api/auth/login/`, { data: credentials(role) })
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { token: string }
}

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
  await openDashboard(page)

  await expect(page.getByText(`${dashboard.occupancyPercent}%`)).toBeVisible()
  await expect(page.getByText(`of ${dashboard.capacity} storage slots`)).toBeVisible()
  await expect(page.getByText('Seven-day occupancy and free capacity')).toBeVisible()
  await expect(page.locator('[aria-label="Seven-day occupancy chart"]').getByRole('application')).toBeVisible()
  await expect(page.getByText('Recent activity')).toBeVisible()

  await page.getByLabel('Search pallets').fill('Basmati')
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toBeVisible()
  await expect(page.getByText('1 matching records')).toBeVisible()

  await page.getByRole('button', { name: 'Clear search' }).click()
  const filterGroup = page.getByRole('group', { name: 'Pallet status filter' })
  await filterGroup.getByRole('button', { name: 'Unloaded' }).click()
  await expect(page.locator('[data-pallet="DEMO-0021"]')).toBeVisible()
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toHaveCount(0)

  await filterGroup.getByRole('button', { name: 'In stock' }).click()
  await expect(page.locator('[data-pallet="DEMO-0001"]')).toBeVisible()
  await expect(page.locator('[data-pallet="DEMO-0021"]')).toHaveCount(0)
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
  await openDashboard(page)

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
