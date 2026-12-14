import { defineConfig } from '@playwright/test';

// Isolated UI checks: fixtures only, without the database seed in the main config.
export default defineConfig({
  testDir: './e2e',
  testMatch: ['responsive-storefront.spec.ts', 'admin-responsive.spec.ts'],
  workers: 1,
  timeout: 30000,
  reporter: 'list',
  outputDir: 'test-results/responsive',
  use: {
    baseURL: 'http://127.0.0.1:8080',
    channel: process.platform === 'win32' ? 'msedge' : undefined,
    viewport: { width: 390, height: 844 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 8080',
    url: 'http://127.0.0.1:8080',
    reuseExistingServer: !process.env.CI,
  },
});
