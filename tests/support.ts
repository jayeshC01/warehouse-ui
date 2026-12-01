import { type APIRequestContext, expect, type Page } from '@playwright/test'

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

// Same precedence as vite.config.ts, so tests and UI always talk to the same API
export const apiBaseUrl = (
  process.env.VITE_API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export function credentials(role: Role) {
  const username = process.env[`EVAL_${role}_USERNAME`]
  const password = process.env[`EVAL_${role}_PASSWORD`]
  if (!username || !password) throw new Error(`Set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD`)
  return { username, password }
}

export async function signInAs(page: Page, username: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

export async function signIn(page: Page, role: Role) {
  const { username, password } = credentials(role)
  await signInAs(page, username, password)
  await expect(page.getByRole('heading', { name: 'Warehouse map' })).toBeVisible()
  return username
}

export async function openFromMenu(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

export async function apiLogin(request: APIRequestContext, role: Role) {
  const res = await request.post(`${apiBaseUrl}/api/auth/login/`, { data: credentials(role) })
  expect(res.ok()).toBeTruthy()
  return (await res.json()) as { token: string }
}

// Users are listed by name, 20 a page; a falling suffix keeps the newest test user at the top of page 1
export function newTestUsername(): string {
  return `aa_pw_${(1e13 - Date.now()).toString(36)}`
}
