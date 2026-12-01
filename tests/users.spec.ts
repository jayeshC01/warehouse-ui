import { expect, type Page, test } from '@playwright/test'
import { apiBaseUrl, apiLogin, credentials, newTestUsername, openFromMenu, signIn, signInAs } from './support.ts'

async function signInAdminAndOpenUsers(page: Page) {
  await signIn(page, 'ADMIN')
  await openFromMenu(page, 'Users')
}

test('admin creates user, changes role, resets password, blocks and unblocks', async ({ page }) => {
  await signInAdminAndOpenUsers(page)

  const suffix = Date.now().toString(36)
  const newUsername = newTestUsername()
  const firstPassword = `first-pass-${suffix}-123`
  const resetPassword = `reset-pass-${suffix}-456`

  await page.getByRole('button', { name: 'Create user' }).click()
  const createDialog = page.getByRole('dialog')
  await createDialog.getByLabel('Username').fill(newUsername)
  await createDialog.getByRole('textbox', { name: 'Password', exact: true }).fill('short')
  await createDialog.getByRole('button', { name: 'Create user' }).click()
  await expect(createDialog.getByText('Must be at least 12 characters long (it has 5).')).toBeVisible()

  await createDialog.getByRole('textbox', { name: 'Password', exact: true }).fill(firstPassword)
  await createDialog.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByText(`Created technician account "${newUsername}".`)).toBeVisible()

  const userRow = page.locator(`[data-user="${newUsername}"]`)
  await expect(userRow).toBeVisible()
  await expect(userRow).toContainText('Technician')
  await expect(userRow).toContainText('Active')

  await userRow.getByRole('button', { name: 'Change role' }).click()
  const roleDialog = page.getByRole('dialog')
  await roleDialog.getByLabel('New role').click()
  await page.getByRole('option', { name: 'Auditor' }).click()
  await roleDialog.getByRole('button', { name: 'Save role' }).click()
  await expect(page.getByText(`Changed ${newUsername}'s role to Auditor.`)).toBeVisible()
  await expect(userRow).toContainText('Auditor')

  await userRow.getByRole('button', { name: 'Reset password' }).click()
  const resetDialog = page.getByRole('dialog')
  await resetDialog.getByRole('textbox', { name: 'New password', exact: true }).fill(resetPassword)
  await resetDialog.getByRole('button', { name: 'Reset password' }).click()
  await expect(page.getByText(`Reset password for ${newUsername} and ended active sessions.`)).toBeVisible()

  await userRow.getByRole('button', { name: 'Block' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Block user' }).click()
  await expect(page.getByText(`Blocked ${newUsername}.`)).toBeVisible()
  await expect(userRow).toContainText('Blocked')

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Sign out' }).click()
  await signInAs(page, newUsername, resetPassword)
  await expect(page.getByRole('alert')).toContainText('Your account has been blocked.')

  await signInAdminAndOpenUsers(page)
  const refreshedRow = page.locator(`[data-user="${newUsername}"]`)
  await refreshedRow.getByRole('button', { name: 'Unblock' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Unblock user' }).click()
  await expect(page.getByText(`Unblocked ${newUsername}.`)).toBeVisible()
  await expect(refreshedRow).toContainText('Active')

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Sign out' }).click()
  await signInAs(page, newUsername, resetPassword)
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' })).toBeVisible()
})

test('admin creates another admin who can manage users but cannot be changed', async ({ page }) => {
  await signInAdminAndOpenUsers(page)
  const username = newTestUsername()
  const password = `admin-pass-${Date.now()}`

  await page.getByRole('button', { name: 'Create user' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Username').fill(username)
  await dialog.getByLabel('Role').click()
  await page.getByRole('option', { name: 'Admin' }).click()
  await dialog.getByRole('textbox', { name: 'Password', exact: true }).fill(password)
  await dialog.getByRole('button', { name: 'Create user' }).click()
  await expect(page.getByText(`Created admin account "${username}".`)).toBeVisible()

  const row = page.locator(`[data-user="${username}"]`)
  await expect(row).toContainText('Protected')
  await expect(row.getByRole('button', { name: 'Block' })).toHaveCount(0)

  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: 'Sign out' }).click()
  await signInAs(page, username, password)
  await openFromMenu(page, 'Users')
  await expect(page.getByRole('heading', { name: 'Users' })).toBeVisible()
})

test('stale user update shows conflict alert and refreshes the user row', async ({ page, request }) => {
  const { token } = await apiLogin(request, 'ADMIN')
  const suffix = Date.now().toString(36)
  const username = newTestUsername()
  const createRes = await request.post(`${apiBaseUrl}/api/users/`, {
    headers: { Authorization: `Token ${token}` },
    data: { username, password: `stale-pass-${suffix}-123`, role: 'TECHNICIAN' },
  })
  expect(createRes.status()).toBe(201)
  const created = (await createRes.json()) as { id: string; version: number }

  await signInAdminAndOpenUsers(page)
  const row = page.locator(`[data-user="${username}"]`)
  await row.getByRole('button', { name: 'Change role' }).click()

  const blockRes = await request.post(`${apiBaseUrl}/api/users/${created.id}/block/`, {
    headers: { Authorization: `Token ${token}` },
    data: { version: created.version },
  })
  expect(blockRes.status()).toBe(200)

  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('New role').click()
  await page.getByRole('option', { name: 'Auditor' }).click()
  await dialog.getByRole('button', { name: 'Save role' }).click()

  await expect(dialog.getByRole('alert')).toContainText('changed by someone else')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toContainText('Blocked')
})

test('auditor cannot open users route directly', async ({ page }) => {
  const { username, password } = credentials('AUDITOR')
  await signInAs(page, username, password)
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()

  await page.goto('/users')
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
})
