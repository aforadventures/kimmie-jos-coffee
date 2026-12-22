// Offline support: serve the app from the phone, refresh it quietly in the background.
const CACHE = "kjc-v3.0.0";
const FILES = ["./", "index.html", "css/styles.css", "js/app.js", "js/astro.js", "js/puzzle.js", "data/content.js",
  "manifest.webmanifest", "fonts/KimmieScript.ttf", "fonts/CrimsonText-Regular.ttf", "fonts/CrimsonText-SemiBold.ttf", "fonts/CrimsonText-Italic.ttf",
  "assets/icons/apple-touch-icon.png", "assets/icons/icon-192.png",
  ...["owlmericano", "owlstellation", "mokamoff", "mothchiato", "carlimelle", "simmalin-bun", "ferggaccino", "brubrrmao", "rocco-doppio",
      "dulcimelle", "cinnabunksy", "ferggazen", "brumystica", "racquequad", "bergamutt", "cortadoze", "penguccino"].map((n) => `assets/creatures/${n}.webp`)];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/beta/")) return; // the beta copy always loads fresh
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
