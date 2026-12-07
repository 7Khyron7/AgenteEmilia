// Service worker · Agencia 005 web 0.8.17
// Cambia CACHE al publicar una versión nueva para que los dispositivos descarguen los archivos actualizados.
const CACHE = 'agencia005-web-097';
const FILES = [
  './', './index.html', './styles-050.css', './manifest.webmanifest',
  './js/main.js', './js/pwa.js',
  './js/core/store.js', './js/core/audio.js', './js/core/fx.js', './js/core/ui.js', './js/core/icons.js', './js/core/fog.js',
  './js/content/academy.js',
  './js/content/prologue.js',
  './js/puzzles/cucho-gato.js',
  './js/puzzles/route-exec.js',
  './js/puzzles/route-order.js',
  './js/puzzles/grid-path.js',
  './js/puzzles/word-flower.js',
  './js/puzzles/signal-radar.js',
  './js/puzzles/bells.js',
  './js/missions/mission-03.js',
  './js/puzzles/hotspots.js', './js/puzzles/timeline.js', './js/puzzles/cipher.js', './js/puzzles/maze.js', './js/puzzles/deduction-board.js', './js/puzzles/choice.js', './js/puzzles/cucho-runner.js', './js/puzzles/scene-inspection.js', './js/puzzles/dial-lock.js',
  './js/missions/index.js', './js/missions/mission-01.js', './js/missions/flash-01.js', './js/missions/mission-02.js',
  './assets/fonts/baloo2-var.woff2', './assets/fonts/atkinson-400.woff2', './assets/fonts/atkinson-700.woff2',
  './assets/scenes/hero.webp', './assets/scenes/hq.webp', './assets/scenes/emi-viento.webp', './assets/scenes/laberinto.webp', './assets/scenes/guarida.webp', './assets/scenes/plano-ventana.webp', './assets/cast/cucho-intuicion.webp', './assets/cast/ines.webp', './assets/cast/ines-preocupada.webp', './assets/radar/mapa1.webp', './assets/scenes/torre.webp', './assets/scenes/torre-cuts/tweed.webp', './assets/scenes/torre-cuts/watch.webp', './assets/scenes/torre-cuts/oil.webp', './assets/scenes/torre-cuts/tally.webp', './assets/scenes/torre-cuts/steps.webp', './assets/scenes/torre-cuts/rope.webp', './assets/scenes/torre-cuts/toolbox.webp', './assets/scenes/torre-cuts/nest.webp', './assets/scenes/torre-cuts/papers.webp', './assets/scenes/torre-cuts/bell.webp', './assets/items/lente-ambar.webp', './assets/radar/mapa2.webp', './assets/cast/julian-confiado.webp', './assets/cast/julian-apurado.webp', './assets/cast/julian-sorprendido.webp', './assets/cast/julian-avergonzado.webp', './assets/archivo/plano.webp', './assets/archivo/cajon.webp', './assets/archivo/cucho.webp', './assets/archivo/seguro.webp', './assets/archivo/charco.webp', './assets/archivo/raton.webp', './assets/archivo/viento.webp', './assets/archivo/escalera.webp', './assets/flor/etapa0.webp', './assets/flor/etapa1.webp', './assets/flor/etapa2.webp', './assets/flor/etapa3.webp', './assets/flor/etapa4.webp', './assets/flor/petalo.webp', './assets/flor/petalo-caido.webp', './assets/flor/regadera.webp', './assets/scenes/prologo-aurelio.webp', './assets/scenes/prologo-veinte.webp', './assets/scenes/escritorio.webp', './assets/scenes/videollamada.webp', './assets/cast/cristian-orgulloso.webp', './assets/cast/cristian-curioso.webp', './assets/cast/cristian-risa.webp', './assets/cast/cristian-preocupado.webp', './assets/scenes/interview.webp', './assets/scenes/biblioteca.webp', './assets/scenes/biblioteca-cuts/photo.webp', './assets/scenes/biblioteca-cuts/log.webp', './assets/scenes/biblioteca-cuts/cart.webp', './assets/scenes/biblioteca-cuts/note.webp', './assets/scenes/biblioteca-cuts/clock.webp', './assets/scenes/biblioteca-cuts/leak.webp', './assets/scenes/academia.webp', './assets/scenes/archive.webp', './assets/scenes/deduce.webp', './assets/scenes/estudio.webp', './assets/scenes/salon.webp', './assets/scenes/salon-cuts/lock.webp', './assets/scenes/salon-cuts/glove.webp', './assets/scenes/salon-cuts/note.webp', './assets/scenes/salon-cuts/tea.webp', './assets/scenes/salon-cuts/mud.webp', './assets/scenes/salon-cuts/clock.webp', './assets/scenes/salon-cuts/paper.webp', './assets/scenes/salon-cuts/candle.webp', './assets/scenes/salon-cuts/recipe.webp', './assets/scenes/salon-cuts/oldkey.webp', './assets/scenes/oficina.webp', './assets/sheet.webp',
  './assets/cast/emi-curiosa.webp', './assets/cast/emi-determinada.webp', './assets/cast/emi-feliz.webp', './assets/cast/emi-full.webp', './assets/cast/cucho-raton.webp', './assets/cast/cucho-asoma.webp', './assets/cast/cucho-asoma-hd.webp', './assets/cast/avatar-norendire.webp', './assets/cast/avatar-lologramos.webp',
  './assets/cast/cucho-curioso.webp', './assets/cast/cucho-jugueton.webp', './assets/cast/cucho-dormilon.webp',
  './assets/items/notebook.webp', './assets/items/key.webp', './assets/items/magnifier.webp', './assets/items/lupa.webp', './assets/items/brujula.webp', './assets/items/sobre-cerrado.webp', './assets/items/sobre-abierto.webp', './assets/items/sobre-resuelto.webp', './assets/items/sello-roto.webp',
  './assets/flash/cucho-carta.webp',
  './js/missions/flash-02.js',
  './assets/flash/r02/far.webp', './assets/flash/r02/mid.webp', './assets/flash/r02/ground.webp', './assets/flash/r02/obstacles.webp', './assets/flash/r02/crow.webp', './assets/flash/r02/drop.webp', './assets/flash/r02/lens.webp', './assets/flash/r02/win.webp', './assets/flash/r02/badge.webp', './assets/flash/r02/cat.webp', './assets/flash/r02/rest.webp', './assets/flash/r02/cookies.webp',
  './assets/flash/r01/cat.webp', './assets/flash/r01/rest.webp', './assets/flash/r01/far.webp', './assets/flash/r01/mid.webp', './assets/flash/r01/ground.webp', './assets/flash/r01/books.webp', './assets/flash/r01/puddles.webp', './assets/flash/r01/bunting.webp', './assets/flash/r01/branch.webp', './assets/flash/r01/cookies.webp', './assets/flash/r01/maps.webp', './assets/flash/r01/badge.webp', './assets/flash/r01/final-chest.webp',
  './assets/icon-192.png', './assets/icon-512.png', './assets/icon-180.png',
];

self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting())));

self.addEventListener('activate', (event) => event.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('agencia005-web-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.headers.get('range') || req.url.endsWith('.mp4')) return;
  if (req.mode === 'navigate') { event.respondWith(fetch(req).catch(() => caches.match('./index.html'))); return; }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((cached) => cached || fetch(req)));
});
