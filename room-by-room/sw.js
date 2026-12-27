/* Opens instantly from the saved copy, then fetches any update for next time. */
const PREFIX = "room-by-room-";
const CACHE = PREFIX + "v1";
const FILES = ["./", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

/* Only clears this app's old copies, never those of other apps on the same site. */
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  const key = req.mode === "navigate" ? "./" : req;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const saved = await cache.match(key);
    const update = fetch(req.url, { cache: "no-cache" }).then(async res => {
      if (res.ok) await cache.put(key, res.clone());
      return res;
    });
    if (!saved) return update;
    e.waitUntil(update.catch(() => {}));
    return saved;
  }));
});
