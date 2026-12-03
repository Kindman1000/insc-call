// 인스케어 현장용: 화면 파일을 저장해 두고, 인터넷이 될 때는 항상 최신본을 받음
const CACHE = "insc-v1";
const SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
e.waitUntil(
caches.keys()
.then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
.then(() => self.clients.claim())
);
});

self.addEventListener("fetch", e => {
const req = e.request;
if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
e.respondWith(
fetch(req)
.then(r => {
if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
return r;
})
.catch(() => caches.match(req).then(r => r || caches.match("./index.html")))
);
});
