/* 인스케어 현장용: 서비스리포트 사진 올리기·모아 보기 (구글 드라이브 '인스케어 서비스리포트' 폴더) */
(function () {
var I = window.INSC;
if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var mk = $("#mkPdf");
if (!mk) return;
var acts = mk.parentNode;
function sender() { var me = I.people.find(function (p) { return p.key === I.person; }); return (me && me.name) || ""; }
var rcss = document.createElement("style");
rcss.textContent = "#rDlg{width:min(720px,96vw)}.rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px}" +
".rgrid a,.rgrid .ph{display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;text-decoration:none;color:inherit;font-size:12px;background:var(--card)}" +
".rgrid img{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;background:#e9ecf2}.rgrid span{display:block;padding:3px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}";
document.head.appendChild(rcss);
var rDlg = document.createElement("dialog");
rDlg.id = "rDlg";
rDlg.innerHTML = '<div class="dhead"><h3 id="rTitle">서비스리포트</h3><button class="btn sm" id="rClose">닫기</button></div>' +
'<div class="dbody"><div class="f2"><label class="f">작업일<input type="date" id="rDate"></label><label class="f">사진 고르기 (여러 장 가능)<input type="file" id="rFile" accept="image/*" multiple></label></div>' +
'<div id="rPrev" class="rgrid"></div><div class="acts"><button class="btn pri" id="rUp">사진 올리기</button><a class="btn sm" id="rFolder" target="_blank" rel="noopener" hidden>드라이브 폴더 열기</a></div>' +
'<div id="rMsg" class="small"></div><h4 style="margin:16px 0 0">이 매장에 올린 사진</h4><div id="rList" class="rgrid"></div></div>';
document.body.appendChild(rDlg);
var rStore = null, rBusy = false, rFiles = [];
$("#rClose").addEventListener("click", function () { if (!rBusy) rDlg.close(); });
rDlg.addEventListener("cancel", function (e) { if (rBusy) e.preventDefault(); });
function today() { var d = new Date(); return d.getFullYear() + "-" + I.pad(d.getMonth() + 1) + "-" + I.pad(d.getDate()); }
async function api(body) {
var c = I.webCfg();
if (!I.ONWEB || !c) throw { msg: "사진 올리기는 kindman1000.github.io 주소의 현장용 페이지에서 접속 코드를 넣은 뒤에 돼요." };
body.key = c.key;
var res = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
var j = await res.json().catch(function () { return { error: "bad" }; });
if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
if (!j.ok) throw { msg: j.message ? "실패: " + j.message : "서버에서 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
return j;
}
function thumb(f) {
return '<a href="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view" target="_blank" rel="noopener"><img loading="lazy" alt="' + esc(f.name) + '" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w400"><span>' + esc(f.date || f.name) + '</span></a>';
}
async function loadList() {
var box = $("#rList");
box.innerHTML = '<div class="mute small">불러오는 중…</div>';
try {
var j = await api({ action: "photos", store: rStore.name });
var g = {}, ord = []; (j.files || []).forEach(function (f) { var k = (f.date || "").slice(0, 7) || "날짜 없음"; if (!g[k]) { g[k] = []; ord.push(k); } g[k].push(f); }); ord.sort().reverse(); box.innerHTML = ord.map(function (k) { var p = k.split("-"); return '<h5 style="grid-column:1/-1;margin:10px 0 0;font-size:15px">' + (p.length === 2 ? p[0] + "년 " + (+p[1]) + "월" : esc(k)) + ' <span class="mute small">' + g[k].length + '장</span></h5>' + g[k].map(thumb).join(""); }).join("") || '<div class="mute small">아직 올린 사진이 없어요.</div>';
var a = $("#rFolder"); if (j.folder) { a.href = j.folder; a.hidden = false; } else a.hidden = true;
} catch (e) { box.innerHTML = '<div class="mute small">' + esc(e.msg || "사진 목록을 불러오지 못했어요.") + '</div>'; }
}
function openReport(id) {
var s = I.byId[id];
if (!s) return;
rStore = s; rFiles = [];
$("#rTitle").textContent = s.name + " · 서비스리포트";
$("#rDate").value = (I.evDate && /^\d{4}-\d{2}-\d{2}$/.test(I.evDate)) ? I.evDate : today();
$("#rFile").value = ""; $("#rPrev").innerHTML = ""; $("#rMsg").textContent = ""; $("#rFolder").hidden = true;
rDlg.showModal();
loadList();
}
$("#rFile").addEventListener("change", function (e) {
rFiles = [].slice.call(e.target.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); }).slice(0, 10);
$("#rPrev").innerHTML = rFiles.map(function (f) { return '<div class="ph"><img alt="" src="' + URL.createObjectURL(f) + '"><span>' + esc(f.name) + '</span></div>'; }).join("");
$("#rMsg").textContent = rFiles.length ? rFiles.length + "장 골랐어요. \"사진 올리기\"를 눌러 주세요." + (e.target.files.length > 10 ? " (한 번에 10장까지)" : "") : "";
});
function shrink(file) {
return new Promise(function (ok, no) {
var img = new Image(), u = URL.createObjectURL(file);
img.onload = function () {
var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h));
var cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", 0.85).split(",")[1]);
};
img.onerror = function () { URL.revokeObjectURL(u); no(new Error("img")); };
img.src = u;
});
}
$("#rUp").addEventListener("click", async function () {
var msg = $("#rMsg");
if (!rStore || rBusy) return;
if (!rFiles.length) { msg.textContent = "먼저 사진을 골라 주세요."; return; }
var date = $("#rDate").value || today();
rBusy = true; $("#rUp").disabled = true;
var done = 0, fail = 0;
try {
for (var i = 0; i < rFiles.length; i += 3) {
var part = rFiles.slice(i, i + 3), imgs = [];
msg.textContent = "사진 줄이는 중… (" + (i + 1) + "/" + rFiles.length + ")";
for (var k = 0; k < part.length; k++) { try { imgs.push({ data: await shrink(part[k]) }); } catch (e) { fail++; } }
if (!imgs.length) continue;
msg.textContent = "올리는 중… (" + Math.min(i + 3, rFiles.length) + "/" + rFiles.length + ")";
var j = await api({ action: "photo", store: rStore.name, date: date, sender: sender(), images: imgs });
done += (j.files || []).length;
}
msg.textContent = "올렸어요: " + done + "장" + (fail ? " (읽지 못한 사진 " + fail + "장)" : "");
if (I.toast && done) I.toast("서비스리포트 사진 " + done + "장을 올렸어요");
rFiles = []; $("#rFile").value = ""; $("#rPrev").innerHTML = "";
loadList();
} catch (e) { msg.textContent = (e && e.msg) || "올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."; }
finally { rBusy = false; $("#rUp").disabled = false; }
});
/* 매장 버튼 옆에 "서비스리포트" 버튼 붙이기 */
function addRepBtns(root) {
if (!root) return;
[].forEach.call(root.querySelectorAll("[data-doc]"), function (b) {
var nx = b.nextElementSibling;
if (nx && nx.dataset && nx.dataset.rep) return;
var r = document.createElement("button");
r.className = "btn sm"; r.dataset.rep = b.dataset.doc; r.textContent = "서비스리포트 사진";
b.parentNode.insertBefore(r, b.nextSibling);
});
}
["#visits", "#sDlgB"].forEach(function (sel) {
var el = $(sel); if (!el) return;
addRepBtns(el);
new MutationObserver(function () { addRepBtns(el); }).observe(el, { childList: true, subtree: true });
});
document.addEventListener("click", function (e) {
var b = e.target.closest && e.target.closest("[data-rep]");
if (!b) return;
var sd = $("#sDlg"); if (sd && sd.open) sd.close();
openReport(b.dataset.rep);
});
var rDocBtn = document.createElement("button");
rDocBtn.className = "btn sm"; rDocBtn.textContent = "서비스리포트 사진";
rDocBtn.addEventListener("click", function () { if (!I.D) { $("#docMsg").textContent = "먼저 매장을 골라 주세요."; return; } openReport(I.D.id); });
acts.appendChild(rDocBtn);
})();
