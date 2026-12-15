import { defineConfig } from '@playwright/test';

// PC에 이미 있는 브라우저를 창 없이(headless) 쓴다. 학생의 화면과 마우스를 건드리지 않는다.
const channel = process.platform === 'darwin' ? 'chrome' : 'msedge';

export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    channel,
    headless: true,
    launchOptions: {
      // 창 없이도 WebGL이 켜지게 한다
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: true,
  },
});
