// RemQuest's service worker: the app keeps working at the Fair Grounds when the signal doesn't.
//
// - The app itself (every built file, every game included) is saved on install, so it opens and
//   plays offline. Built files never change once named, so they are served straight from here.
// - Pages: the network first, but never more than a few seconds of waiting on a weak signal;
//   then the saved copy.
// - Textures, fonts and pictures: shown from here at once, refreshed quietly behind.
// - A game's own art (/games/…): saved as it is first seen, then always served from here. Each
//   file is named by its version, so it never needs refreshing.
// - Firebase, Auth0 and the Netlify functions are never touched: they handle their own offline.
//
// At build time, vite.config.js fills in BUILD and PRECACHE below.

const BUILD = '__BUILD__';
const PRECACHE = self.__PRECACHE__ || []; // built files: /assets/…
const PRECACHE_MEDIA = self.__PRECACHE_MEDIA__ || []; // textures and the blackletter, so it looks right offline

const APP = 'remquest-app'; // built files from this build and the one before
const PAGES = 'remquest-pages';
const MEDIA = 'remquest-media'; // textures, fonts, icons, map
const PHOTOS = 'remquest-photos'; // pictures people post (Firebase Storage)
const GAME_ART = 'remquest-game-art'; // the tapestry's tiles and the like
const KEEP = [APP, PAGES, MEDIA, PHOTOS, GAME_ART];
const MANIFEST_KEY = '/__remquest-precache'; // which built files the current build needs
const PHOTO_LIMIT = 300;
const GAME_ART_LIMIT = 160;
const PAGE_WAIT = 3500;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const app = await caches.open(APP);
      // Already-saved files keep; only what's new is fetched
      const missing = [];
      for (const url of PRECACHE) if (!(await app.match(url, { ignoreVary: true }))) missing.push(url);
      await app.addAll(missing);
      const media = await caches.open(MEDIA);
      await media.addAll(PRECACHE_MEDIA.map((url) => new Request(url, { cache: 'reload' })));
      const pages = await caches.open(PAGES);
      await pages.add(new Request('/', { cache: 'reload' }));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Caches from the JENfest-era worker and anything else unknown go
      for (const name of await caches.keys()) if (!KEEP.includes(name)) await caches.delete(name);

      // Built files from older builds go too, except the previous build's: a page opened before
      // this update may still ask for one of its game chunks
      const app = await caches.open(APP);
      const prevRes = await app.match(MANIFEST_KEY);
      const prev = prevRes ? await prevRes.json() : { build: null, files: [] };
      const keepFiles = new Set(PRECACHE);
      if (prev.build !== BUILD) prev.files.forEach((f) => keepFiles.add(f));
      for (const req of await app.keys()) {
        const path = new URL(req.url).pathname;
        if (path !== MANIFEST_KEY && !keepFiles.has(path)) await app.delete(req);
      }
      await app.put(
        MANIFEST_KEY,
        new Response(JSON.stringify({ build: BUILD, files: PRECACHE }), { headers: { 'Content-Type': 'application/json' } }),
      );
      await self.clients.claim();
    })(),
  );
});

const isPhoto = (url) => url.hostname === 'firebasestorage.googleapis.com' || url.hostname === 'storage.googleapis.com';

const MEDIA_FILE = /\.(webp|png|jpe?g|svg|gif|ico|woff2?|kml)$/i;

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (isPhoto(url)) {
    event.respondWith(fromCacheThenRefresh(PHOTOS, request, PHOTO_LIMIT));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/.netlify/') || url.pathname.startsWith('/__/')) return;

  if (request.mode === 'navigate') {
    const network = fetch(request).then(async (res) => {
      if (res.ok && res.type === 'basic') await (await caches.open(PAGES)).put('/', res.clone());
      return res;
    });
    event.waitUntil(network.catch(() => {}));
    event.respondWith(page(network));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(builtFile(request));
    return;
  }
  if (url.pathname.startsWith('/games/')) {
    event.respondWith(gameArt(request));
    return;
  }
  // Audio is streamed in ranges, which can't be stored whole: left to the browser
  if (MEDIA_FILE.test(url.pathname) || url.pathname === '/manifest.json') {
    event.respondWith(fromCacheThenRefresh(MEDIA, request));
  }
});

// Pages: the network for up to PAGE_WAIT, else the saved app shell. Every route is the same
// single page, so the shell is saved once, under '/'.
async function page(network) {
  const saved = await (await caches.open(PAGES)).match('/');
  if (!saved) return network;
  const timeout = new Promise((resolve) => setTimeout(() => resolve(saved), PAGE_WAIT));
  return Promise.race([network.catch(() => saved), timeout]);
}

// Built files are named by their contents, so a saved one is always right
async function builtFile(request) {
  const app = await caches.open(APP);
  // Scripts are fetched as modules (with an Origin) but saved without one: Vary must not split them
  const saved = await app.match(request, { ignoreVary: true });
  if (saved) return saved;
  const res = await fetch(request);
  // Netlify answers a missing file with the app page; never keep that as a script
  const type = res.headers.get('content-type') || '';
  if (res.ok && !type.includes('text/html')) app.put(request, res.clone());
  return res;
}

async function gameArt(request) {
  const cache = await caches.open(GAME_ART);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  const res = await fetch(request);
  const type = res.headers.get('content-type') || '';
  if (res.ok && !type.includes('text/html')) {
    await cache.put(request, res.clone());
    trim(cache, GAME_ART_LIMIT);
  }
  return res;
}

async function fromCacheThenRefresh(cacheName, request, limit) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request, { ignoreVary: true });
  const refresh = fetch(request)
    .then(async (res) => {
      // Only real answers: an opaque one costs megabytes of storage each in Chrome
      if (res.ok) {
        await cache.put(request, res.clone());
        if (limit) trim(cache, limit);
      }
      return res;
    })
    .catch(() => null);
  if (saved) return saved;
  return (await refresh) || new Response('', { status: 504, statusText: 'Offline' });
}

async function trim(cache, limit) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - limit; i++) await cache.delete(keys[i]);
}
