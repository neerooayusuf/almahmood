const CACHE_VERSION = "almahmood-shell-v2";
const PRAYER_CACHE = "almahmood-prayer-v1";
const APP_FILES = [
  "./",
  "./index.html",
  "./announcements.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];
const PRAYER_API_PATH = "/triolet-al-mahmood-musjid/wp-json/dpt/v1/prayertime";

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => key.startsWith("almahmood-shell-") && key !== CACHE_VERSION)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Prayer API: always try network first; use last saved response only offline.
  if (url.origin === "https://masjid.yamuhammad.org" && url.pathname === PRAYER_API_PATH) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(PRAYER_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const saved = await caches.match(request);
        if (saved) return saved;
        return new Response(JSON.stringify({error:"Offline; no saved timetable."}), {
          status:503, headers:{"Content-Type":"application/json"}
        });
      }
    })());
    return;
  }

  if (url.origin === self.location.origin && url.pathname.startsWith("/almahmood/")) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok && response.type === "basic") {
          const cache = await caches.open(CACHE_VERSION);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        if (request.mode === "navigate") {
          return (await caches.match("./index.html")) || Response.error();
        }
        return Response.error();
      }
    })());
  }
});
