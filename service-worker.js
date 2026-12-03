const CACHE_NAME = "analog-media-tracker-v35";

const APP_FILES = [
  "./",
  "./index.html",
  "./user-guide.html",
  "./styles.css",
  "./database.js",
  "./collection-utils.js",
  "./app.js",
  "./backup.js",
  "./manifest.json",
  "./icons/apple-touch-icon.png",
  "./icons/apple-touch-icon-retro.png",
  "./icons/record-icon.svg",
  "./icons/record-icon-retro.svg"

];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith("analog-media-tracker-") &&
              cacheName !== CACHE_NAME
          )
          .map((cacheName) => caches.delete(cacheName))
      ).then(() => self.clients.claim())
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== "GET" || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith((async () => {
    try {
      const networkResponse = await fetch(request);

      if (networkResponse.ok) {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, networkResponse.clone());
        } catch (error) {
          console.warn("Could not update the app cache:", error);
        }
      }

      return networkResponse;
    } catch (error) {
      const cachedResponse = await caches.match(request);
      if (cachedResponse) {
        return cachedResponse;
      }

      if (request.mode === "navigate") {
        return caches.match("./index.html");
      }

      throw error;
    }
  })());
});
