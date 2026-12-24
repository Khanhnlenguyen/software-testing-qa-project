import { defineConfig, devices } from '@playwright/test';

const PORT = 4182;
// Cho phép dùng Chromium cài sẵn thay cho bản Playwright tải về.
const chromium = { launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined } };

/** Nhân trình duyệt khác chỉ chạy các luồng chính; bố cục và tiếp cận đã phủ trên Chromium. */
const CORE_FLOWS = [
  'ordering.spec.mjs',
  'tracking.spec.mjs',
  'game.spec.mjs',
  'brew.spec.mjs',
  'mutation-lab.spec.mjs',
  'network.spec.mjs',
];
const CHROMIUM_ONLY = ['offline.spec.mjs', 'performance.spec.mjs'];

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'reports/e2e.json' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    // Service worker làm page.route không chặn được yêu cầu, nên chỉ bật ở nhóm "offline".
    serviceWorkers: 'block',
    // Mặc định tắt chuyển động để ca kiểm thử ổn định; motion.spec.mjs bật lại cho riêng nó.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: CHROMIUM_ONLY,
      use: { ...devices['Desktop Chrome'], ...chromium },
    },
    { name: 'pixel-7', testIgnore: CHROMIUM_ONLY, use: { ...devices['Pixel 7'], ...chromium } },
    {
      name: 'mobile-320',
      testIgnore: CHROMIUM_ONLY,
      use: {
        ...devices['Desktop Chrome'],
        ...chromium,
        viewport: { width: 320, height: 640 },
        hasTouch: true,
      },
    },
    {
      name: 'offline',
      testMatch: CHROMIUM_ONLY,
      use: { ...devices['Desktop Chrome'], ...chromium, serviceWorkers: 'allow' },
    },
    { name: 'firefox', testMatch: CORE_FLOWS, use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testMatch: CORE_FLOWS, use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: 'node src/server.mjs',
    env: { PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: false,
  },
});
