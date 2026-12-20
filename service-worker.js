// =====================================================================
// RutinIA · Service worker (PWA)
// Estrategia "red primero": con conexión siempre se sirve la última versión
// publicada; sin conexión se usa la copia guardada.
// Si añadís archivos nuevos, incluidlos en ARCHIVOS y subid la VERSION.
// =====================================================================

const VERSION = 'rutinia-v4';
const ARCHIVOS = [
  './',
  'index.html',
  'manifest.json',
  'css/estilos.css',
  'js/app.js',
  'js/datos.js',
  'js/simulacion.js',
  'js/avisos.js',
  'js/componentes.js',
  'js/pantallas/inicio.js',
  'js/pantallas/rutina.js',
  'js/pantallas/privacidad.js',
  'js/pantallas/resumen.js',
  'js/pantallas/detalle.js',
  'js/pantallas/ausencia.js',
  'js/pantallas/avisoRed.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  evento.respondWith(
    fetch(request)
      .then((respuesta) => {
        const copia = respuesta.clone();
        caches.open(VERSION).then((cache) => cache.put(request, copia));
        return respuesta;
      })
      .catch(() => caches.match(request))
  );
});
