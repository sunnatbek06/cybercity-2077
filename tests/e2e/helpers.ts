import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const app = (page: Page) => page.locator('.app')
export const panel = (page: Page) => page.getByRole('dialog')
export const stage = (page: Page) => page.locator('.city-stage')
export const map = (page: Page) => page.getByRole('complementary', { name: 'Interactive city minimap' })
export const dock = (page: Page) => page.locator('.district-dock')

export function watchRuntime(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith('http://127.0.0.1')) errors.push(`${response.status()} ${response.url()}`)
  })
  return errors
}

export async function ready(page: Page) {
  await expect(app(page)).toHaveAttribute('data-world', 'ready', { timeout: 25000 })
  await expect(stage(page).locator('canvas')).toBeAttached()
}

export async function enter(page: Page, skip: boolean) {
  await page.getByRole('button', { name: 'Enter city', exact: true }).click()
  if (skip) await page.getByRole('button', { name: 'Skip cinematic', exact: true }).click()
  await expect(app(page)).toHaveAttribute('data-phase', 'explore', { timeout: 16000 })
  await expect(stage(page).locator('.scene-viewport--active')).toBeVisible()
}

export async function closePanel(page: Page) {
  await panel(page).getByRole('button', { name: 'Close panel' }).click()
  await expect(panel(page)).not.toBeVisible()
}

export async function holdAsset(page: Page, pattern: string) {
  let release = () => {}
  const resumed = new Promise<void>(resolve => { release = resolve })
  await page.route(pattern, async route => {
    await resumed
    await route.continue()
  })
  return release
}
