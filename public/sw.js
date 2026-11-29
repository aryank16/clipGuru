// ClipGuru service worker. Deliberately small: it never caches the app or its data (videos, drafts and
// sign-in must always be live). It only shows a friendly offline page when a page can't load.
const CACHE = "clipguru-offline-v1";
const OFFLINE_URL = "/offline.html";
const OFFLINE_ICON = "/icons/icon-192.png";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll([OFFLINE_URL, OFFLINE_ICON]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // The offline page's logo: network first, the saved copy when offline.
  if (url.origin === self.location.origin && url.pathname === OFFLINE_ICON) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(OFFLINE_ICON)) || Response.error()));
    return;
  }
  if (request.mode !== "navigate") return; // everything else goes straight to the network
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return; // sign-in callbacks etc.
  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) || (await fetch(request));
      } catch {
        return (await caches.match(OFFLINE_URL)) || Response.error();
      }
    })(),
  );
});
