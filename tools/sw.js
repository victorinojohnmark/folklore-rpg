// Keeps the whole game on the device, so it starts fast and works without internet.
// The build fills in FILES and VERSION. All files come from the same version, never a mix.
const FILES = __FILES__;
const PREFIX = 'folklore-rpg-';
const CACHE = `${PREFIX}__VERSION__`;

self.addEventListener('install', (event) => {
  // `reload` skips the browser's own cache, which may still hold old files.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Other projects share this address, so only remove our own old versions.
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(event.request, { ignoreSearch: true, ignoreVary: true })).then((saved) => saved ?? fetch(event.request)));
});
