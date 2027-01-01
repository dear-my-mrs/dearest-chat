import { defineConfig, devices } from '@playwright/test';

// iphone-webkit은 WebKit 엔진으로 확인하는 것이며 실제 iPhone 검증을 대신하지 않는다.
export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.mjs',
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4173', serviceWorkers: 'block', screenshot: 'only-on-failure' },
  webServer: { command: 'node tests/server.mjs', url: 'http://127.0.0.1:4173/', reuseExistingServer: true },
  projects: [
    { name: 'pc-chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
    { name: 'iphone-webkit', use: { ...devices['iPhone 14'] } },
    { name: 'pc-edge', testMatch: 'scenario.spec.mjs', use: { ...devices['Desktop Edge'], channel: 'msedge', viewport: { width: 1440, height: 900 } } },
    { name: 'android-chrome', testMatch: ['scenario.spec.mjs', 'chat-ui.spec.mjs'], use: { ...devices['Pixel 7'] } },
  ],
});
