/* 인스케어 현장용: 특이사항 사진 — 서버·드라이브로 보내지 않고 이 폰의 앱(브라우저 저장소)에만 보관 */
(function () {
var I = window.INSC; if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

/* ── 저장소 (IndexedDB) ── */
var dbP = null;
function db() {
  if (!dbP) dbP = new Promise(function (ok, no) {
    var r = indexedDB.open("insc_notepics", 1);
    r.onupgradeneeded = function () { r.result.createObjectStore("s", { keyPath: "sid" }); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
  });
  return dbP;
}
var mem = {};
function get(sid) {
  if (mem[sid]) return Promise.resolve(mem[sid]);
  return db().then(function (d) { return new Promise(function (ok) {
    var q = d.transaction("s").objectStore("s").get(String(sid));
    q.onsuccess = function () { mem[sid] = (q.result && q.result.list) || []; ok(mem[sid]); }; q.onerror = function () { ok([]); };
  }); }).catch(function () { return []; });
}
function put(sid, list) {
  mem[sid] = list;
  return db().then(function (d) { return new Promise(function (ok, no) {
    var t = d.transaction("s", "readwrite"); t.objectStore("s").put({ sid: String(sid), list: list });
    t.oncomplete = ok; t.onerror = function () { no(t.error); };
  }); });
}
function shrink(file) {
  return new Promise(function (ok, no) {
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () { var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1400 / Math.max(w, h)), cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", 0.82)); };
    img.onerror = function () { URL.revokeObjectURL(u); no(new Error("img")); };
    img.src = u;
  });
}

var css = document.createElement("style");
css.textContent = ".npics{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 0}.npics:empty{display:none}.npics img,.npe .pg img{width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--line);cursor:pointer;display:block}" +
  ".npe{margin-top:4px}.npe .pg{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.npe .pi{position:relative}.npe .pi button{position:absolute;top:-6px;right:-6px;width:24px;height:24px;border-radius:50%;border:none;background:#d93025;color:#fff;font-weight:700;line-height:24px;padding:0;cursor:pointer}" +
  ".npe label.btn{display:inline-flex;align-items:center;gap:6px;cursor:pointer}.npe input[type=file]{display:none}" +
  "#npLb{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;background:#000;border:0;border-radius:0}#npLb::backdrop{background:#000}#npLb img{width:100%;height:100%;object-fit:contain;display:block}#npLbX{position:fixed;top:12px;right:12px;z-index:2;background:#fff!important;color:#111!important}";
document.head.appendChild(css);

/* 크게 보기 */
var lb = document.createElement("dialog"); lb.id = "npLb";
lb.innerHTML = '<button class="btn sm" id="npLbX" type="button">닫기</button><img alt="">';
document.body.appendChild(lb);
$("#npLbX").addEventListener("click", function () { lb.close(); });
lb.addEventListener("click", function (e) { if (e.target.tagName === "IMG") lb.close(); });
function show(src) { lb.querySelector("img").src = src; lb.showModal(); }

/* ── 방문 카드·매장 상세: 특이사항 아래 사진 ── */
function fill(box) {
  var sid = box.dataset.np; box.dataset.npDone = "1";
  get(sid).then(function (l) { box.innerHTML = l.map(function (p, i) { return '<img loading="lazy" alt="특이사항 사진" data-npv="' + i + '" src="' + p.d + '">'; }).join(""); });
}
function scan(root) { [].forEach.call((root || document).querySelectorAll(".npics[data-np]:not([data-np-done])"), fill); }
function refresh(sid) { [].forEach.call(document.querySelectorAll('.npics[data-np="' + CSS.escape(String(sid)) + '"]'), fill); }
new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true });
document.addEventListener("click", function (e) {
  var im = e.target.closest && e.target.closest("img[data-npv]"); if (!im) return;
  e.preventDefault(); show(im.src);
});
scan();

/* ── 매장 정보 수정 창: 특이사항 칸 밑에 사진 올리기·지우기 ── */
var lastEdit = null;
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-edit]"); if (b && b.dataset.edit) lastEdit = b.dataset.edit; }, true);
function curSid() {
  var t = ($("#eT") && $("#eT").textContent) || "";
  if (/새 매장/.test(t)) return null;
  if (lastEdit && I.byId[lastEdit]) return lastEdit;
  var nm = t.replace(/\s*·\s*정보 수정$/, "");
  for (var k in I.byId) if (I.byId[k].name === nm) return k;
  return null;
}
function drawEdit(box, sid) {
  get(sid).then(function (l) {
    box.querySelector(".pg").innerHTML = l.map(function (p, i) { return '<div class="pi"><img alt="" data-npv="' + i + '" src="' + p.d + '"><button type="button" data-npdel="' + i + '" aria-label="사진 지우기">×</button></div>'; }).join("") || '<span class="mute small">아직 사진이 없어요.</span>';
  });
}
function mountEdit() {
  var f = $("#eForm"); if (!f || f.querySelector(".npe")) return;
  var sid = curSid(); if (!sid) return;
  var ta = f.querySelector('[data-i="6"]'); if (!ta) return;
  var box = document.createElement("div"); box.className = "npe"; box.dataset.sid = sid;
  box.innerHTML = '<div class="small"><b>특이사항 사진</b> <span class="mute">· 이 폰의 앱에만 저장돼요</span></div><div class="pg"></div><label class="btn sm">📷 사진 추가<input type="file" accept="image/*" multiple></label>';
  (ta.closest("label") || ta).insertAdjacentElement("afterend", box);
  drawEdit(box, sid);
  box.querySelector("input[type=file]").addEventListener("change", async function () {
    var fs = [].slice.call(this.files || []); this.value = ""; if (!fs.length) return;
    try {
      var l = (await get(sid)).slice();
      for (var i = 0; i < fs.length; i++) l.push({ k: Date.now() + "_" + i, d: await shrink(fs[i]) });
      await put(sid, l); drawEdit(box, sid); refresh(sid); I.toast && I.toast("사진 " + fs.length + "장 저장했어요");
    } catch (er) { I.toast && I.toast("사진을 저장하지 못했어요. 폰 저장 공간을 확인해 주세요."); }
  });
  box.addEventListener("click", async function (e) {
    var b = e.target.closest("[data-npdel]"); if (!b) return;
    var l = (await get(sid)).slice(); l.splice(+b.dataset.npdel, 1);
    await put(sid, l); drawEdit(box, sid); refresh(sid);
  });
}
var ef = $("#eForm"); if (ef) new MutationObserver(mountEdit).observe(ef, { childList: true });
if (navigator.storage && navigator.storage.persist) try { navigator.storage.persist(); } catch (e) {}
})();
