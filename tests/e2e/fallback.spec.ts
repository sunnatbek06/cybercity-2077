import { expect, test } from '@playwright/test'
import { app, enter, panel, ready, stage, watchRuntime } from './helpers'

test('opens the directory and labs when WebGL and valid saved data are absent', async ({ page }) => {
  const errors = watchRuntime(page)
  await page.addInitScript(() => {
    localStorage.setItem('cybercity.progress.v1', '{broken')
    localStorage.setItem('cybercity.settings.v1', '3')
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.startsWith('webgl')) return null
      return Reflect.apply(context, this, [type, ...args])
    } as typeof context
  })
  await page.goto('/')
  await expect(app(page)).toHaveAttribute('data-world', 'unavailable')
  await expect(page.getByText('3D is unavailable.', { exact: false })).toBeVisible()
  await expect(stage(page).locator('canvas')).toHaveCount(0)
  await page.getByRole('button', { name: 'Explore districts', exact: true }).click()
  await expect(panel(page).locator('.district-card')).toHaveCount(8)
  await panel(page).getByRole('button', { name: /Open Orbital Gate/ }).click()
  await panel(page).getByRole('button', { name: 'Interactive lab' }).click()
  await panel(page).getByRole('slider', { name: /Orbital altitude/ }).press('End')
  await expect(panel(page).getByTestId('orbit-result')).toContainText('1446')
  expect(errors).toEqual([])
})

test('recovers from a GPU context loss into the directory', async ({ page }) => {
  await page.goto('/')
  await ready(page)
  await enter(page, true)
  await stage(page).locator('canvas').evaluate(canvas => {
    const extension = (canvas as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!extension) throw new Error('This browser does not expose WEBGL_lose_context')
    extension.loseContext()
  })
  await expect(app(page)).toHaveAttribute('data-world', 'unavailable')
  await expect(panel(page).getByRole('heading', { name: 'City Directory' })).toBeVisible()
})
