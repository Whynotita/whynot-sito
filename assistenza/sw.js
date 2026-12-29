/* WHY NOT · Assistenza · app installabile. Rete per prima; se manca la rete usa l'ultima copia salvata della pagina. */
const V = "wn-ass-client-v1";
const HOME = "/assistenza/";
const SHELL = [HOME, "/assistenza/style.css", "/assistenza/app.js", "/assistenza/config.js", "/assistenza/logo-nero.png", "/assistenza/vendor/supabase.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(m => m || caches.match(HOME))));
});
