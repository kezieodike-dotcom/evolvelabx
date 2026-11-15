import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  timeout: 180000,
  expect: { timeout: 10000 },
  workers: 2,
  fullyParallel: true,
  reporter: 'list',
  webServer: { command:'npm run dev', url:'http://127.0.0.1:3002/api/health', reuseExistingServer:!process.env.CI, timeout:120000 },
  use: { baseURL: 'http://127.0.0.1:3002', channel: process.platform==='win32'?'msedge':undefined, headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
});
