import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 20_000,
  use: {
    baseURL: 'http://127.0.0.1:5827',
    headless: true,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5827 --strictPort',
    cwd: '../frontend',
    url: 'http://127.0.0.1:5827',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
