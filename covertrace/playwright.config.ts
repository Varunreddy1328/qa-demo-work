import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './qa',
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4187', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'] },
    { name: 'firefox', use: devices['Desktop Firefox'] },
    { name: 'mobile', use: devices['iPhone 13'] },
  ],
  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:4187/api/health',
    env: { PORT: '4187', DB_PATH: ':memory:' },
    reuseExistingServer: false,
  },
})
