/* 用 Firebase 替身打包（測試用，不會發布） */
import path from 'node:path'; import react from '@vitejs/plugin-react'; import { defineConfig } from 'vite';
const fake = path.resolve(import.meta.dirname, 'firebase.js');
export default defineConfig({ plugins: [react()], base: './', root: process.env.APP_ROOT || path.resolve(import.meta.dirname, '../../..'), css: { postcss: process.env.APP_ROOT || path.resolve(import.meta.dirname, '../../..') },
  resolve: { alias: { 'firebase/app': fake, 'firebase/auth': fake, 'firebase/firestore': fake } }, build: { target: 'es2022', outDir: process.env.OUT_DIR, emptyOutDir: true } });
