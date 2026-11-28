import { defineConfig, devices } from '@playwright/test'

// End-to-end tests run the real stack on their own ports and their own database, so they can run
// while `npm run dev` (8000 / 5173) is open, and never change the development data.
const API_PORT = 8100
const WEB_PORT = 5174

export default defineConfig({
  testDir: './e2e',
  // One test at a time: `php artisan serve` (PHP's built-in server) handles a single request at a time,
  // so parallel browsers queue behind each other and time out. The whole suite still takes ~20 s.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    // Locally every test is recorded (evidence of the app working); in CI only failures are kept.
    video: process.env.CI ? 'retain-on-failure' : 'on',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: [
    {
      name: 'api',
      cwd: 'backend',
      command: `node ../e2e/prepare-backend.mjs && php artisan serve --host=127.0.0.1 --port=${API_PORT}`,
      env: { APP_ENV: 'e2e' },
      url: `http://127.0.0.1:${API_PORT}/up`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      name: 'web',
      cwd: 'frontend',
      command: `npm run dev -- --port ${WEB_PORT} --strictPort --bypass-lock`,
      env: { API_URL: `http://127.0.0.1:${API_PORT}` },
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
