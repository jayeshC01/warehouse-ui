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
  await expect(page.locator('[data-location]')).toHaveCount(25)
}

async function apiLogin(request: APIRequestContext, role: 'ADMIN' | 'AUDITOR' | 'TECHNICIAN') {
  const res = await request.post(`${apiBaseUrl}/api/auth/login/`, { data: credentials(role) })
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { token: string }
}

async function cleanupLocation(request: APIRequestContext, token: string, code: string) {
  const locRes = await request.get(`${apiBaseUrl}/api/locations/${code}/`, {
    headers: { Authorization: `Token ${token}` },
  })
  if (!locRes.ok()) return
  const loc = (await locRes.json()) as { occupied: boolean; pallet: { id: string } | null }
  if (!loc.occupied || !loc.pallet) return
  await request.post(`${apiBaseUrl}/api/locations/${code}/unload/`, {
    headers: { Authorization: `Token ${token}` },
    data: { palletId: loc.pallet.id },
  })
}

test('map displays all 25 locations, A1 transfer point, legend and pallet details', async ({ page }) => {
  await signIn(page, 'TECHNICIAN')

  await expect(page.getByText('Free', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Occupied', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('A1 Transfer point')).toBeVisible()

  const a1 = page.locator('[data-location="A1"]')
  await expect(a1).toHaveAttribute('data-state', 'transfer')
  await expect(a1).toContainText('Transfer')
  await a1.click()
  await expect(page.getByText('A1 is the warehouse entry and exit point.')).toBeVisible()

  const occupied = page.locator('[data-state="occupied"]').first()
  await occupied.click()
  await expect(page.getByText('Barcode', { exact: true })).toBeVisible()
  await expect(page.getByText('Quantity', { exact: true })).toBeVisible()
  await expect(page.getByText('Loaded by', { exact: true })).toBeVisible()
  await expect(page.getByText('Loaded at', { exact: true })).toBeVisible()
})

test('technician loads and unloads a pallet, persists across reload, and sees conflict errors', async ({
  page,
  request,
}) => {
  await signIn(page, 'TECHNICIAN')

  const freeCells = page.locator('[data-state="free"]')
  const targetCode = await freeCells.nth(0).getAttribute('data-location')
  const secondFreeCode = await freeCells.nth(1).getAttribute('data-location')
  if (!targetCode || !secondFreeCode) throw new Error('Need at least two free storage locations for this test')

  const suffix = Date.now().toString(36).toUpperCase()
  const palletNumber = `PW-${suffix}`
  const barcode = `BC${suffix}01`
  const productName = 'Playwright Rice Sacks'

  const { token } = await apiLogin(request, 'TECHNICIAN')
  try {
    await page.locator(`[data-location="${targetCode}"]`).click()
    await page.getByRole('button', { name: `Load into ${targetCode}` }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Load pallet' })).toBeVisible()

    await dialog.getByLabel('Quantity').fill('0')
    await dialog.getByRole('button', { name: 'Load pallet' }).click()
    await expect(dialog.getByText("Enter 1–30 letters, digits or '-'.")).toBeVisible()
    await expect(dialog.getByText('Enter a whole number from 1 to 100,000.')).toBeVisible()

    await dialog.getByLabel('Pallet number').fill(palletNumber)
    await dialog.getByLabel('Barcode').fill(barcode)
    await dialog.getByLabel('Product name').fill(productName)
    await dialog.getByLabel('Quantity').fill('25')
    await dialog.getByRole('button', { name: 'Load pallet' }).click()

    await expect(page.getByText(`Loaded ${palletNumber} via A1 into ${targetCode}.`)).toBeVisible()
    await expect(page.locator(`[data-location="${targetCode}"]`)).toHaveAttribute('data-state', 'occupied')
    await expect(page.locator(`[data-location="${targetCode}"]`)).toContainText(palletNumber)
    await expect(page.getByText(productName)).toBeVisible()

    await page.reload()
    await expect(page.locator(`[data-location="${targetCode}"]`)).toHaveAttribute('data-state', 'occupied')
    await expect(page.locator(`[data-location="${targetCode}"]`)).toContainText(palletNumber)

    await page.getByRole('button', { name: 'Load pallet' }).click()
    const duplicateDialog = page.getByRole('dialog')
    await duplicateDialog.getByLabel('Pallet number').fill(palletNumber)
    await duplicateDialog.getByLabel('Barcode').fill(`OTHER${suffix}`)
    await duplicateDialog.getByLabel('Product name').fill('Duplicate Check')
    await duplicateDialog.getByLabel('Quantity').fill('10')
    await duplicateDialog.getByLabel('Destination location').click()
    await page.getByRole('option', { name: new RegExp(`^${secondFreeCode}\\b`) }).click()
    await duplicateDialog.getByRole('button', { name: 'Load pallet' }).click()

    await expect(duplicateDialog.getByRole('alert')).toContainText('already in the warehouse')
    await duplicateDialog.getByRole('button', { name: 'Cancel' }).click()

    await page.locator(`[data-location="${targetCode}"]`).click()
    await page.getByRole('button', { name: 'Unload pallet' }).click()
    await page.getByRole('button', { name: 'Confirm unload' }).click()

    await expect(page.getByText(`Unloaded ${palletNumber} from ${targetCode} via A1.`)).toBeVisible()
    await expect(page.locator(`[data-location="${targetCode}"]`)).toHaveAttribute('data-state', 'free')
  } finally {
    await cleanupLocation(request, token, targetCode)
    await cleanupLocation(request, token, secondFreeCode)
  }
})

test('auditor inspects map and pallet details without load or unload controls', async ({ page }) => {
  await signIn(page, 'AUDITOR')

  await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0)

  await page.locator('[data-state="occupied"]').first().click()
  await expect(page.getByText('Barcode', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Unload pallet' })).toHaveCount(0)

  await page.locator('[data-state="free"]').first().click()
  await expect(page.getByText('Read-only view.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Load into/ })).toHaveCount(0)
})

test('changes from another session appear within five seconds without reloading', async ({ page, request }) => {
  await signIn(page, 'TECHNICIAN')

  const targetCode = await page.locator('[data-state="free"]').first().getAttribute('data-location')
  if (!targetCode) throw new Error('Need a free storage location for live sync test')

  const suffix = Date.now().toString(36).toUpperCase()
  const palletNumber = `SYNC-${suffix}`
  const { token } = await apiLogin(request, 'TECHNICIAN')

  try {
    const loadRes = await request.post(`${apiBaseUrl}/api/locations/${targetCode}/load/`, {
      headers: { Authorization: `Token ${token}` },
      data: {
        palletNumber,
        barcode: `SYNCBC${suffix}`,
        productName: 'Live Sync Item',
        quantity: 12,
      },
    })
    expect(loadRes.status()).toBe(201)
    const loaded = (await loadRes.json()) as { pallet: { id: string } }

    const cell = page.locator(`[data-location="${targetCode}"]`)
    await expect(cell).toHaveAttribute('data-state', 'occupied', { timeout: 5_000 })
    await expect(cell).toContainText(palletNumber)

    const unloadRes = await request.post(`${apiBaseUrl}/api/locations/${targetCode}/unload/`, {
      headers: { Authorization: `Token ${token}` },
      data: { palletId: loaded.pallet.id },
    })
    expect(unloadRes.status()).toBe(200)

    await expect(cell).toHaveAttribute('data-state', 'free', { timeout: 5_000 })
  } finally {
    await cleanupLocation(request, token, targetCode)
  }
})

test('mobile viewport fits the 5x5 grid and opens cell details in a drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, 'TECHNICIAN')

  const gridBox = await page.getByRole('grid', { name: 'Warehouse floor grid' }).boundingBox()
  expect(gridBox).not.toBeNull()
  expect(gridBox!.x).toBeGreaterThanOrEqual(0)
  expect(gridBox!.x + gridBox!.width).toBeLessThanOrEqual(390)

  await page.locator('[data-state="occupied"]').first().click()
  const closeButton = page.getByRole('button', { name: 'Close details' })
  await expect(closeButton).toBeVisible()
  await expect(page.getByText('Barcode', { exact: true })).toBeVisible()
  await closeButton.click()
  await expect(closeButton).toHaveCount(0)
})
