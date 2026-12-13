// MonsoonSense service worker: the tool works with no signal once visited.
// Pages: network first, cached copy when offline. Build assets, data, fonts and media:
// cache first (Next.js asset names are content-hashed), data refreshed in the background.
// NASA imagery is self-hosted under /media/nasa. Other sites (live NASA days, CelesTrak) are
// never intercepted: they stay live-only.
const VERSION = "ms-v5"; // bump to drop old caches
const PAGES = [
  "/",
  "/app/",
  "/farmer/",
  "/app/observatory/",
  "/app/forecast/",
  "/app/decision/",
  "/app/findings/",
  "/app/validation/",
  "/app/methods/",
  "/app/atlas/",
];
const CORE = [
  ...PAGES,
  "/data/backtest.json",
  "/data/divisions.json",
  "/data/districts.json",
  "/data/portal.json",
  "/data/live.json",
  "/data/sites/barishal.json",
  "/data/sites/jashore.json",
  "/data/sites/rajshahi.json",
  "/data/sites/dinajpur.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  // The globe and satellite on first open: Earth, model, rain colour scale, landing and opening frames.
  "/media/nasa/earth-1024.jpg",
  "/media/nasa/earth-2048.jpg",
  "/media/nasa/gpm.glb",
  "/media/nasa/rain-colormap.xml",
  "/media/nasa/rain/2025-06-16.png",
  ...Array.from(
    { length: 8 },
    (_, i) => `/media/nasa/rain/2025-06-0${i + 1}.png`,
  ),
];

/** Every script, style and font a page's HTML references, so unvisited pages also work offline. */
async function assetsOf(c, page) {
  const res = await c.match(page);
  if (!res) return [];
  const html = await res.text();
  return [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) ?? [])];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const c = await caches.open(VERSION);
      // One missing file must not block install: add each on its own.
      await Promise.allSettled(CORE.map((u) => c.add(u)));
      const assets = (
        await Promise.all(PAGES.map((p) => assetsOf(c, p)))
      ).flat();
      await Promise.allSettled([...new Set(assets)].map((u) => c.add(u)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // Video is fetched in byte ranges; let the browser handle it.
  if (req.headers.has("range") || url.pathname.endsWith(".mp4")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => {
          const c = await caches.open(VERSION);
          return (
            (await c.match(req, { ignoreSearch: true })) ||
            (await c.match("/app/")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  // Live advice changes every morning: network first, the saved copy only when offline.
  if (url.pathname === "/data/live.json") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => {
          const c = await caches.open(VERSION);
          return (
            (await c.match(req, { ignoreSearch: true })) || Response.error()
          );
        }),
    );
    return;
  }

  const fresh = url.pathname.startsWith("/data/"); // same names across rebuilds
  event.respondWith(
    caches.open(VERSION).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req)
        .then((res) => {
          if (res.ok) c.put(req, res.clone());
          return res;
        })
        .catch(() => hit || Response.error());
      if (hit) {
        if (fresh) event.waitUntil(net.catch(() => {}));
        return hit;
      }
      return net;
    }),
  );
});
