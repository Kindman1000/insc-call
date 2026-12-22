/* 인스케어 현장용: 특이사항 사진 — 드라이브 '매장 참고용' 폴더에 매장 이름으로 저장(비공개), 앱 서버를 거쳐 세 사람 모두 봄 */
(function () {
var I = window.INSC; if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

/* ── 서버(앱 스크립트) ── */
async function api(body) {
  var c = I.webCfg && I.webCfg();
  if (!I.ONWEB || !c) throw { msg: "kindman1000.github.io 현장용 페이지에서 접속 코드를 넣은 뒤에 쓸 수 있어요." };
  body.key = c.key;
  var r = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
  var j = await r.json().catch(function () { return { error: "bad" }; });
  if (!j.ok) throw { msg: j.message || "사진을 불러오지 못했어요." };
  return j;
}
var mem = {}, wait = {}, timer = null;
function norm(l) { return (l || []).map(function (f) { return { id: f.id, d: "data:image/jpeg;base64," + f.d }; }); }
function flush() {
  timer = null; var ids = Object.keys(wait); if (!ids.length) return;
  var cbs = wait; wait = {};
  api({ action: "noteList", ids: ids }).then(function (j) {
    ids.forEach(function (id) { mem[id] = norm((j.map || {})[id]); cbs[id].forEach(function (f) { f(mem[id]); }); });
  }).catch(function () { ids.forEach(function (id) { cbs[id].forEach(function (f) { f([]); }); }); });
}
function get(sid) {
  sid = String(sid);
  if (mem[sid]) return Promise.resolve(mem[sid]);
  return new Promise(function (ok) { (wait[sid] = wait[sid] || []).push(ok); if (!timer) timer = setTimeout(flush, 60); });
}
function storeName(sid) { var s = I.byId[sid]; return (s && s.name) || "매장"; }
async function add(sid, imgs) { var j = await api({ action: "noteAdd", id: sid, name: storeName(sid), imgs: imgs }); mem[sid] = norm((j.map || {})[sid]); return mem[sid]; }
async function del(sid, fid) { var j = await api({ action: "noteDel", id: sid, fid: fid }); mem[sid] = norm((j.map || {})[sid]); return mem[sid]; }
function shrink(file) {
  return new Promise(function (ok, no) {
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () { var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1280 / Math.max(w, h)), cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", 0.8).split(",")[1]); };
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
  box.innerHTML = '<div class="small"><b>특이사항 사진</b> <span class="mute">· 드라이브 &#39;매장 참고용&#39;에 저장, 모두 볼 수 있어요</span></div><div class="pg"></div><label class="btn sm">📷 사진 추가<input type="file" accept="image/*" multiple></label>';
  (ta.closest("label") || ta).insertAdjacentElement("afterend", box);
  drawEdit(box, sid);
  box.querySelector("input[type=file]").addEventListener("change", async function () {
    var fs = [].slice.call(this.files || []); this.value = ""; if (!fs.length) return;
    var lab = box.querySelector("label.btn"), old = lab.firstChild.textContent;
    try {
      lab.firstChild.textContent = "올리는 중… ";
      var imgs = []; for (var i = 0; i < fs.length; i++) imgs.push(await shrink(fs[i]));
      await add(sid, imgs); drawEdit(box, sid); refresh(sid); I.toast && I.toast("사진 " + fs.length + "장 저장했어요 (드라이브 '매장 참고용')");
    } catch (er) { I.toast && I.toast((er && er.msg) || "사진을 저장하지 못했어요."); }
    lab.firstChild.textContent = old;
  });
  box.addEventListener("click", async function (e) {
    var b = e.target.closest("[data-npdel]"); if (!b) return;
    var l = await get(sid), f = l[+b.dataset.npdel]; if (!f) return;
    b.disabled = true;
    try { await del(sid, f.id); drawEdit(box, sid); refresh(sid); } catch (er) { b.disabled = false; I.toast && I.toast((er && er.msg) || "지우지 못했어요."); }
  });
}
var ef = $("#eForm"); if (ef) new MutationObserver(mountEdit).observe(ef, { childList: true });
})();
