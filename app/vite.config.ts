import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
  base: './',
  build: {
    target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), pruebas: resolve(import.meta.dirname, 'pruebas.html'), cartas: resolve(import.meta.dirname, 'cartas.html') } },
  },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
