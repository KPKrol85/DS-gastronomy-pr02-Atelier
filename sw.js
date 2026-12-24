const CACHE_VERSION = "1.26";
/* exported PRECACHE_FINGERPRINT -- SHA-256 of the precached dist/ files, checked by scripts/validate-dist.js */
const PRECACHE_FINGERPRINT = "6d36c61203a1a819505d44b9651f3e424be5aafd3157de99eb6df863e7eff212";
const CACHE_NAME = `atelierno02-v${CACHE_VERSION}`;

const FILES_TO_CACHE = [
  "/",
  "/index.html",
  "/about.html",
  "/menu.html",
  "/gallery.html",
  "/cookies.html",
  "/privacy-policy.html",
  "/terms-of-use.html",
  "/css/style.css",
  "/js/script.js",
  "/js/core.js",
  "/js/bootstrap.js",
  "/data/menu.json",
  "/manifest.webmanifest",
  "/assets/icons/fav-icon/favicon-16x16.png",
  "/assets/icons/fav-icon/favicon-32x32.png",
  "/assets/icons/fav-icon/web-app-manifest-192x192.png",
  "/assets/icons/fav-icon/web-app-manifest-512x512.png",
  "/assets/img-optimized/logo/logo/logo-light-mode.svg",
  "/assets/img-optimized/hero/hero-768x614.avif",
  "/offline.html",
];

self.addEventListener("install", (event) => {
  // Bypass the HTTP cache: a 304 would keep the headers stored with an earlier response, such as an outdated Content-Type.
  const requests = FILES_TO_CACHE.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(requests)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;

  if (req.method !== "GET") return;

  const url = new URL(req.url);

  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const resClone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
          }
          return res;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          const cached = await cache.match(req, { ignoreSearch: true });
          if (cached) return cached;

          const offline = await cache.match("/offline.html");
          return offline || new Response("Offline", { status: 503, statusText: "Offline" });
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;

      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const resClone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        }
        return res;
      });
    }),
  );
});
