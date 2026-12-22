// offline verze: nejdřív síť (vždy nejnovější hra), bez internetu uložená kopie
const VERSION = '54987517cb';   // doplňuje tools/release.py
const CACHE = 'tankodilna-' + VERSION;
const FILES = ['./', 'manifest.webmanifest',
  'css/style.css',
  'fonts/barlow-condensed-latin-400-normal.woff2',
  'fonts/barlow-condensed-latin-500-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-ext-400-normal.woff2',
  'fonts/barlow-condensed-latin-ext-500-normal.woff2',
  'fonts/barlow-condensed-latin-ext-600-normal.woff2',
  'fonts/barlow-condensed-latin-ext-700-normal.woff2',
  'fonts/saira-stencil-one-latin-400-normal.woff2',
  'fonts/saira-stencil-one-latin-ext-400-normal.woff2',
  'js/account.js',
  'js/audio.js',
  'js/battle.js',
  'js/core.js',
  'js/data.js',
  'js/garage.js',
  'js/input.js',
  'js/main.js',
  'js/models.js',
  'js/multiplayer.js',
  'js/planes.js',
  'js/progress.js',
  'js/quality.js',
  'js/ships.js',
  'js/world.js',
  'sounds/boom.mp3',
  'sounds/destroy.mp3',
  'sounds/engine.mp3',
  'sounds/engine2.mp3',
  'sounds/music.mp3',
  'sounds/shot1.mp3',
  'sounds/shot2.mp3',
  'sounds/shot3.mp3',
  'sounds/shot4.mp3',
  'sounds/tracks.mp3',
  'vendor/decal-geometry.js',
  'vendor/peerjs.min.js',
  'vendor/qrcode.js',
  'vendor/three.min.js',
  'icons/icon-192.png',
  'icons/icon-512.png'];
// obchází mezipaměť prohlížeče, jinak by se po aktualizaci míchaly staré a nové soubory
const fresh = url => fetch(url, {cache:'no-cache'});
const keyOf = url => { const u = new URL(url, location.href); return u.origin + u.pathname; };   // bez ?v=
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  const r = await fresh(f); if (!r.ok) throw new Error(f + ' ' + r.status); await c.put(keyOf(f), r);
})))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tankodilna-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fresh(e.request.url).catch(async () => {
    const c = await caches.open(CACHE);
    return (await c.match(keyOf(u.href))) || (e.request.mode === 'navigate' && await c.match(keyOf('./'))) || Response.error();
  }));
});
