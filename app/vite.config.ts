import { defineConfig, type Plugin } from 'vite';
import { resolve, relative, join } from 'node:path';
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

/** Genera dist/sw.js con la lista de archivos del juego para que funcione sin conexión. */
function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'amigas-sw', apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    closeBundle() {
      const files: string[] = []; const h = createHash('sha1');
      const walk = (d: string) => readdirSync(d).forEach(f => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(outDir, p).split('\\').join('/')); });
      walk(outDir);
      const list = files.filter(f => f !== 'sw.js' && !f.startsWith('pruebas') && !f.includes('/pruebas-') && !f.endsWith('.woff')).sort();
      for (const f of list) h.update(f + statSync(join(outDir, f)).mtimeMs);
      const version = h.digest('hex').slice(0, 10);
      writeFileSync(join(outDir, 'sw.js'), `// Generado al compilar
const CACHE = 'amigas-${version}';
const FILES = ${JSON.stringify(['./', ...list])};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  const r = await fetch(new Request(f, { cache: 'reload' }));
  if (!r.ok) throw new Error(f + ': ' + r.status);
  // Cloudflare redirige cartas.html a /cartas, y el navegador no acepta abrir una página guardada con redirección: se guarda limpia
  await c.put(f, r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r);
}))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
`);
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' })) },
  plugins: [serviceWorker()],
  build: {
    target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), pruebas: resolve(import.meta.dirname, 'pruebas.html'), cartas: resolve(import.meta.dirname, 'cartas.html') } },
  },
  test: { include: ['tests/**/*.test.ts'] },
} as never);
