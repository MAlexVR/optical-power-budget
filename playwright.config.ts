import { defineConfig, devices } from '@playwright/test';

/**
 * Default: starts `pnpm dev`. Set E2E_BASE_URL to test an already running server (for example the
 * static production build served by `pnpm start`); set CHROME to use a specific Chromium binary.
 */
const external = process.env.E2E_BASE_URL;
export default defineConfig({
  testDir: './e2e',
  testIgnore: ['**/pwa/**'],
  fullyParallel: false,
  // Next's dev server may full-reload a cold page once while compiling; production runs are strict.
  retries: external ? 0 : 1,
  use: {
    baseURL: external ?? 'http://127.0.0.1:3000',
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME
      ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--disable-gpu'] }
      : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: external
    ? undefined
    : {
        command: 'pnpm dev',
        url: 'http://127.0.0.1:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
});
