import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  retries: 0,
  // CI: render phần mềm (SwiftShader) tranh CPU giữa các worker làm ca chờ camera/ánh sáng quá giờ; chạy tuần tự cho ổn định. CI chia e2e thành shard (`--shard=i/N`), mỗi shard một runner riêng nên không tranh CPU nhau (F17).
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: {
      args: ['--use-gl=swiftshader', '--no-sandbox'],
      // Máy không tải được trình duyệt của Playwright: đặt PW_CHROMIUM_PATH tới Chromium có sẵn.
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
    },
  },
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
