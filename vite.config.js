import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',                       // 相對路徑：Vercel、Netlify、GitHub Pages 子路徑都能用
  test: { include: ['tests/**/*.test.js'] },
  build: { target: 'es2022', rollupOptions: { input: { main: 'index.html', fukuoka: 'fukuoka/index.html' } } },   // 兩個頁面：健人、福岡家族之旅
       // services/api.js 使用 top-level await 切換資料層
});
