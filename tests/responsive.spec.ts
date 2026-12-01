import { expect, test } from '@playwright/test'
import { type Role, signIn } from './support.ts'

// Each page is opened by the role that uses it, spreading requests over the per-user rate limit
const pages: { role: Role; path: string; heading: string }[] = [
  { role: 'TECHNICIAN', path: '/', heading: 'Warehouse map' },
  { role: 'TECHNICIAN', path: '/shuttle', heading: 'Shuttle' },
  { role: 'AUDITOR', path: '/dashboard', heading: 'Dashboard' },
  { role: 'ADMIN', path: '/users', heading: 'Users' },
]

for (const viewport of [
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'wide desktop', width: 1440, height: 900 },
]) {
  test(`every page fits a ${viewport.name} screen without sideways scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    for (const target of pages) {
      await page.goto('/login')
      await page.evaluate('localStorage.clear()')
      await signIn(page, target.role)
      await page.goto(target.path)
      await expect(page.getByRole('heading', { name: target.heading, exact: true })).toBeVisible()
      const overflow = await page.evaluate<number>('document.documentElement.scrollWidth - window.innerWidth')
      expect(overflow, `${target.path} overflows by ${overflow}px`).toBeLessThanOrEqual(0)
    }
  })
}
