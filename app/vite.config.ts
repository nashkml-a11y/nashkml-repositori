import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
  base: './',
  build: {
    target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: resolve(__dirname, 'index.html'), pruebas: resolve(__dirname, 'pruebas.html') } },
  },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
