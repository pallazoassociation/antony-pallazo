/* Antony Pallazo — service worker.
   Lets the installed app open even with a poor connection. It never stores data or server calls:
   Supabase, fonts and /api/* are never touched. New versions are always fetched from the network first. */
const SHELL_CACHE = "pallazo-shell-v1";
const ASSET_CACHE = "pallazo-assets-v1";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];
const NAV_TIMEOUT_MS = 6000;   // slow network: fall back to the saved copy of the app
const MAX_ASSETS = 60;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trim(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}
const OFFLINE_PAGE = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;background:#1A1410;color:#fff;text-align:center;padding:60px 20px"><h2>You are offline</h2><p>Please check your internet connection and try again.</p>';

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // Supabase, Google Fonts, anything else: untouched
  if (url.pathname.startsWith("/api/")) return;               // server functions: never cached
  if (url.pathname.startsWith("/.well-known/")) return;

  if (req.mode === "navigate") {                              // opening the app: always try the network first
    event.respondWith((async () => {
      try {
        const res = await withTimeout(fetch(req), NAV_TIMEOUT_MS);
        if (res && res.ok) { const c = await caches.open(SHELL_CACHE); await c.put("/index.html", res.clone()); }
        return res;
      } catch (e) {
        const cached = await caches.match("/index.html");
        return cached || new Response(OFFLINE_PAGE, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/assets/")) {                  // content-hashed build files never change: cache first
    event.respondWith((async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res && res.ok && res.type === "basic") { const c = await caches.open(ASSET_CACHE); await c.put(req, res.clone()); trim(ASSET_CACHE, MAX_ASSETS); }
      return res;
    })());
    return;
  }

  event.respondWith(                                          // icons, manifest: network first, saved copy as fallback
    fetch(req).then(async (res) => { if (res && res.ok) { const c = await caches.open(SHELL_CACHE); await c.put(req, res.clone()); } return res; })
      .catch(async () => (await caches.match(req)) || Response.error())
  );
});
