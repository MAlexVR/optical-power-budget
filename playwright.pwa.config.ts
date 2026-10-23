import { defineConfig, devices } from '@playwright/test';

/** Production build only: `pnpm build` first. CHROME optionally selects a Chromium binary. */
const port = process.env.PORT ?? '3001';
export default defineConfig({
  testDir: './e2e/pwa',
  fullyParallel: false,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    launchOptions: process.env.CHROME
      ? { executablePath: process.env.CHROME, args: ['--no-sandbox', '--disable-gpu'] }
      : {},
  },
  projects: [{ name: 'production-chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'pnpm start',
    env: { PORT: port },
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
    timeout: 60000,
  },
});
