import { defineConfig, devices } from '@playwright/test'

const executablePath = process.env.CYBERCITY_CHROME_EXECUTABLE
const baseURL = 'http://127.0.0.1:4173'
const ci = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests/e2e',
  timeout: ci ? 120_000 : 70_000,
  expect: { timeout: 9000 },
  retries: 0,
  fullyParallel: ci,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL,
    storageState: ci ? {
      cookies: [],
      origins: [{ origin: baseURL, localStorage: [{ name: 'cybercity.settings.v1', value: '{"graphics":"low"}' }] }],
    } : undefined,
    actionTimeout: 9000,
    navigationTimeout: 20000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath, args: ['--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', testIgnore: 'mobile.spec.ts', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
    { name: 'mobile', testMatch: 'mobile.spec.ts', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: baseURL,
    reuseExistingServer: !ci,
    timeout: 20_000,
  },
})
