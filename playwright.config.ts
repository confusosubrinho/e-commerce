import { defineConfig, devices } from '@playwright/test';
import path from 'path';

export default defineConfig({
  testDir: './e2e',
  // Static-document checks run against the production build on port 4173.
  testIgnore: '**/seo.spec.ts',
  globalSetup: path.resolve(process.cwd(), 'e2e', 'global-setup.ts'),
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 1,
  timeout: 60000, // 60s por teste (fluxos com redirect/network)
  reporter: process.env.CI ? [['list'], ['html', { outputFolder: 'test-results/playwright-report', open: 'never' }]] : 'list',
  outputDir: 'test-results/playwright',
  use: {
    baseURL: process.env.APP_BASE_URL || 'http://localhost:8080',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: process.env.APP_BASE_URL || 'http://localhost:8080',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
