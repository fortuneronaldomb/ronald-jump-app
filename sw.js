// Service worker: o app abre offline; o modelo de pose fica em cache depois do 1º uso.
const V = 'rj-app-47'; // mesmo número da versão do app
const PESADO = 'rj-detector-1'; // detector e modelo (~18 MB): cache separado, NÃO é apagado a cada versão nova. Só mude se trocar os arquivos do detector.
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/jump-counter.js', '/celebration.js', '/video-mp4.js', '/som-do-video.js', '/config.js', '/boot.js', '/tema.js', '/splash.js', '/privacidade.html', '/contrato.html', '/manifest.webmanifest',
  '/icons/logo.png', '/icons/icon-192.png', '/icons/apple-touch-icon.png',
  '/vendor/fonts/big-shoulders-display-latin-900-normal.woff2', '/vendor/fonts/big-shoulders-display-latin-700-normal.woff2',
  '/vendor/fonts/dm-sans-latin-400-normal.woff2', '/vendor/fonts/dm-sans-latin-700-normal.woff2',
  '/vendor/fonts/barlow-condensed-latin-700-normal.woff2', '/vendor/fonts/space-grotesk-latin-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== PESADO).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const heavy = u.pathname.startsWith('/vendor/mediapipe') || u.pathname.startsWith('/model/');
  if (heavy) { // cache primeiro (arquivos grandes e que não mudam)
    e.respondWith(caches.open(PESADO).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r;
    }));
  } else { // rede primeiro, cache como reserva
    e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('/index.html'))));
  }
});
// Lembretes para pular (servidor-lembretes.mjs). O iPhone exige mostrar uma notificação a cada aviso recebido.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'Ronald Jump', { body: d.texto || '', icon: '/icons/icon-192.png', tag: 'lembrete', renotify: true }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => new URL(x.url).origin === location.origin); // já aberto: só traz para a frente, sem recarregar (pode haver treino em andamento)
    return c ? c.focus() : self.clients.openWindow('/');
  }));
});
