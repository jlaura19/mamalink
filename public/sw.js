// Lets a CHP reopen the dashboard without a connection. Health data (/api) is never cached here.
const CACHE = "mamalink-shell-v1";
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const keep = (key) => (res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy))); }
    return res;
  };
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep(e.request))));
  } else if (e.request.mode === "navigate" && url.pathname === "/") {
    e.respondWith(fetch(e.request).then(keep("/")).catch(() => caches.match("/")));
  }
});
