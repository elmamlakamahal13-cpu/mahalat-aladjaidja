const CACHE_NAME = "mahalat-aladjaidja-v2";

const FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/welcome-screen.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      for (const file of FILES) {
        try {
          await cache.add(file);
        } catch (error) {
          console.warn("Cache error:", file);
        }
      }

      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      try {
        const response = await fetch(event.request);

        if (response && response.ok) {
          await cache.put(event.request, response.clone());
        }

        return response;

      } catch (error) {
        const cached = await cache.match(event.request);

        if (cached) return cached;

        if (event.request.mode === "navigate") {
          return await cache.match("./index.html");
        }

        return new Response("لا يوجد اتصال بالإنترنت", {
          status: 503
        });
      }
    })()
  );
});
