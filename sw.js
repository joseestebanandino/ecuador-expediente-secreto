// Caché de la aplicación (NUNCA de la partida). Al publicar, cambie VERSION: se descarga todo el juego
// en una caché nueva y la versión antigua sigue activa hasta que se cierren sus pestañas.
const VERSION = 'v0.6.0';
const CACHE = 'expediente-' + VERSION;
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icono.svg', 'icono-180.png', 'icono-512.png', 'css/estilo.css', 'vendor/phaser.min.js', 'fuentes/vt323.woff2', 'fuentes/jersey10.woff2',
  'js/main.js', 'js/motor.js', 'js/arte.js', 'js/pincel.js', 'js/paisajes.js', 'js/escenas.js', 'js/cine.js', 'js/vida.js', 'js/hitos.js', 'js/encuentros.js', 'js/audio.js',
  'datos/reglas.js', 'datos/geografia.js', 'datos/cultura.js', 'datos/personajes.js', 'datos/casos.js', 'datos/pistas.js', 'datos/mapa.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('expediente-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? c.match('index.html') : undefined) || fetch(e.request))));
});
