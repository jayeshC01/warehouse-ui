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
  return username
}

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
