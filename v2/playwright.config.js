import { defineConfig } from '@playwright/test';

// Chromium은 PC 설정을 건드리지 않게 node_modules 안에 받아 둔다
process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0';

const PORT = 5199;

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 720 },
    // 헤드리스에서도 WebGL이 그려지도록 소프트웨어 GPU를 쓴다
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
