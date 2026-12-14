// Mi día: service worker.
// - Guarda la app (HTML, JS, CSS, íconos y supabase-js) para poder abrirla sin internet.
//   Siempre intenta primero la red (así los cambios se ven al toque); si no hay, usa lo guardado.
// - Avisos push.
// Los datos (Supabase) NO pasan por acá: los maneja offline.js.
const CACHE = 'mi-dia-app-v1';
const CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
const ARCHIVOS = ['./', 'index.html', 'manifest.json', 'icono.png', 'icono.svg', CDN];

self.addEventListener('install', (e) => {
  // Además de los fijos, todos los .js y .css que pide index.html (con su ?v=)
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    let lista = ARCHIVOS.slice();
    try {
      const html = await (await fetch('index.html', {cache: 'no-store'})).text();
      lista = lista.concat([...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)].map((m) => m[1]));
    } catch (err) { /* sin red: se guardan al usarlos */ }
    await Promise.all([...new Set(lista)].map((u) => c.add(u).catch(() => null)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mi-dia-app-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));

const conTiempo = (p, ms) => new Promise((ok, mal) => {
  const t = setTimeout(() => mal(new Error('timeout')), ms);
  p.then((v) => { clearTimeout(t); ok(v); }, (err) => { clearTimeout(t); mal(err); });
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const propio = url.origin === self.location.origin;
  if (!propio && req.url !== CDN && !req.url.startsWith(CDN + '/')) return;
  const navegar = req.mode === 'navigate';
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await conTiempo(fetch(req), navegar ? 5000 : 8000);
      if (r && r.ok && (r.type === 'basic' || r.type === 'cors')) {
        const copia = r.clone();
        e.waitUntil(cache.put(navegar ? 'index.html' : req, copia).catch(() => null));
      }
      return r;
    } catch (err) {
      const g = navegar
        ? (await cache.match('index.html')) || (await cache.match('./'))
        : (await cache.match(req)) || (await cache.match(req, {ignoreSearch: true}));
      if (g) return g;
      throw err;
    }
  })());
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = {cuerpo: e.data ? e.data.text() : ''}; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Mi día', {
    body: d.cuerpo || '',
    tag: d.tag || undefined,
    icon: '/icono.png',
    badge: '/icono.png',
    data: {url: d.url || '/'},
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((lista) => {
    for (const c of lista) if (c.url.startsWith(self.location.origin)) { c.focus(); return c.navigate ? c.navigate(url) : null; }
    return self.clients.openWindow(url);
  }));
});
