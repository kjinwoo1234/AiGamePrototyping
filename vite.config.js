import { defineConfig } from 'vite';

export default defineConfig({
  // 개발 서버는 이 PC 안에서만 열린다
  server: { host: '127.0.0.1', port: 5173 },
});
