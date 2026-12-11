import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { app, closePanel, enter, holdAsset, map, panel, ready, stage, watchRuntime } from './helpers'

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `screenshots/${name}.png`, animations: 'disabled' })
}

test('captures the opening, the city modes, landmarks, lab, and weather from the production build', async ({ page }) => {
  test.setTimeout(process.env.CI ? 270_000 : 120_000)
  const errors = watchRuntime(page)
  const release = await holdAsset(page, '**/assets/World-*.js')
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: 'Cybercity Systems' })).toBeVisible()
    await expect.poll(() => page.locator('.arrival-picture img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await capture(page, '01-boot')
  } finally {
    release()
  }
  await ready(page)
  await expect(page.getByText('CITY ACCESS GRANTED', { exact: true })).toBeVisible()
  await capture(page, '02-arrival')

  await enter(page, false)
  await capture(page, '03-central-plaza')
  await page.getByRole('button', { name: 'Reset camera' }).click()
  await expect(page.getByRole('button', { name: 'Landmark: Nexus AI' })).toBeVisible()
  await capture(page, '04-city-overview')

  await page.getByRole('button', { name: 'Street', exact: true }).click()
  await expect(page.locator('.mode-guide')).toContainText('Street explorer')
  await capture(page, '05-street-explorer')
  await page.getByRole('button', { name: 'Drone', exact: true }).click()
  await expect(page.locator('.mode-guide')).toContainText('Drone view')
  await capture(page, '06-drone-view')

  await map(page).getByRole('button', { name: 'Map: Nexus AI' }).click()
  await expect(panel(page).getByRole('heading', { name: 'Nexus AI', exact: true })).toBeVisible()
  await page.waitForTimeout(2100)
  await capture(page, '07-district-information')
  await closePanel(page)
  await page.mouse.move(10, 90)
  await capture(page, '08-nexus-ai')

  await map(page).getByRole('button', { name: 'Map: Quantum Core' }).click()
  await expect(panel(page).getByRole('heading', { name: 'Quantum Core', exact: true })).toBeVisible()
  await page.waitForTimeout(2100)
  await closePanel(page)
  await page.mouse.move(10, 90)
  await capture(page, '09-quantum-core')

  await map(page).getByRole('button', { name: 'Map: Quantum Core' }).click()
  await panel(page).getByRole('button', { name: 'Interactive lab' }).click()
  await panel(page).getByRole('button', { name: 'Measure qubit' }).click()
  await panel(page).getByRole('heading', { name: 'Qubit workbench' }).scrollIntoViewIfNeeded()
  await capture(page, '10-qubit-lab')
  await closePanel(page)
  await page.getByRole('button', { name: 'Street', exact: true }).click()
  const weather = page.getByRole('combobox', { name: 'Environmental mode' })
  await weather.selectOption('rain')
  await expect(stage(page)).toHaveClass(/city-stage--rain/)
  await page.waitForTimeout(1200)
  await capture(page, '11-rainstorm')
  await page.getByRole('button', { name: 'Overview', exact: true }).click()
  await weather.selectOption('sunset')
  await page.waitForTimeout(1500)
  await capture(page, '12-sunset')
  await expect(app(page)).toHaveAttribute('data-world', 'ready')
  expect(errors).toEqual([])
})
