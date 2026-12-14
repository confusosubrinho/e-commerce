import { defineConfig } from '@playwright/test';

// Uses the completed build. No seed, login, customer contacts or production writes.
export default defineConfig({
  testDir: './e2e', testMatch: 'seo.spec.ts', workers: 1, timeout: 45000,
  reporter: 'list', outputDir: 'test-results/seo',
  use: { baseURL: 'http://127.0.0.1:4173', channel: process.platform === 'win32' ? 'msedge' : undefined },
  webServer: { command: 'npx vite preview --host 127.0.0.1 --port 4173', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI },
});
