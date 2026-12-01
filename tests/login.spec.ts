import { expect, test } from '@playwright/test'

const username = process.env.EVAL_TECHNICIAN_USERNAME ?? ''
const password = process.env.EVAL_TECHNICIAN_PASSWORD ?? ''

test.beforeAll(() => {
  if (!username || !password) throw new Error('Set EVAL_TECHNICIAN_USERNAME and EVAL_TECHNICIAN_PASSWORD')
})

test('technician signs in and stays signed in after reload', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/login$/)

  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('heading', { name: `Signed in as ${username}` })).toBeVisible()
  await expect(page.getByText('Role: Technician')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: `Signed in as ${username}` })).toBeVisible()

  await page.getByRole('button', { name: 'Sign out' }).click()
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
