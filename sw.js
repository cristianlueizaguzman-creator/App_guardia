const VERSION = 'rondas-v3';
const ARCHIVOS = ['./', './index.html', './app.js', './manifest.json', './instalar.html'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ns => Promise.all(ns.filter(n => n !== VERSION).map(n => caches.delete(n))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => e.respondWith(
  caches.match(e.request).then(r => r || fetch(e.request))
));
