// 인스케어 현장용: 화면 파일을 저장해 두고, 인터넷이 될 때는 항상 최신본을 받음
const CACHE = "insc-v2";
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

/* ── 보내기 대기열: 메일 발송·사진 올리기를 앱이 꺼지거나 홈으로 나가도 끝까지 처리 ── */
const QDB = "insc-q";
function qdb() { return new Promise((res, rej) => { const r = indexedDB.open(QDB, 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore("q", { keyPath: "id" }); d.createObjectStore("r", { keyPath: "id" }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function qtx(st, mode, fn) { return qdb().then(d => new Promise((res, rej) => { const t = d.transaction(st, mode), req = fn(t.objectStore(st)); t.oncomplete = () => res(req && req.result); t.onerror = () => rej(t.error); })); }
const qput = (st, v) => qtx(st, "readwrite", s => s.put(v));
const qdel = (st, id) => qtx(st, "readwrite", s => s.delete(id));
const qall = st => qtx(st, "readonly", s => s.getAll());
async function qtell() {
  const lim = Date.now() - 3 * 864e5, rs = [];
  for (const r of await qall("r")) { if (r.t < lim) await qdel("r", r.id); else rs.push(r); }
  const pend = (await qall("q")).length;
  const cs = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
  cs.forEach(c => c.postMessage({ type: "qdone", list: rs, pending: pend }));
}
async function qdrain() {
  for (;;) {
    const q = (await qall("q")).sort((a, b) => a.t - b.t);
    if (!q.length) return;
    const job = q[0];
    let json;
    try {
      const r = await fetch(job.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: job.body });
      json = await r.json().catch(() => ({ error: "bad" }));
    } catch (e) {
      job.tries = (job.tries || 0) + 1;
      if (job.tries >= 5) { json = { error: "net", message: "인터넷 연결 문제로 보내지 못했어요." }; }
      else { await qput("q", job); if (self.registration.sync) { try { await self.registration.sync.register("insc-q"); } catch (_) {} } qagain = false; return; }
    }
    await qput("r", { id: job.id, label: job.label, meta: job.meta, json, t: Date.now() });
    await qdel("q", job.id);
    await qtell();
  }
}
let qrun = null, qagain = false;
function qgo() { if (qrun) { qagain = true; return qrun; } qrun = (async () => { do { qagain = false; await qdrain(); } while (qagain); })().catch(() => {}).finally(() => { qrun = null; }); return qrun; }
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.type === "q") e.waitUntil(qput("q", Object.assign({ t: Date.now() }, d.job)).then(qgo));
  else if (d.type === "ack") e.waitUntil(qdel("r", d.id));
  else if (d.type === "poll") e.waitUntil(qtell().then(qgo));
  else if (d.type === "hello" && e.source) e.source.postMessage({ type: "qready" });
});
self.addEventListener("sync", e => { if (e.tag === "insc-q") e.waitUntil(qgo()); });
