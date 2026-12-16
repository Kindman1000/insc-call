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
".rgrid img{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;background:#e9ecf2}.rgrid span{display:block;padding:3px 6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rph{position:relative}.rph .rdel{position:absolute;top:4px;right:4px;min-height:30px;padding:0 9px;border-radius:7px;border:1px solid #d93025;background:#fff;color:#d93025;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 1px 4px #0003}.rph .rdel:disabled{opacity:.5}";
document.head.appendChild(rcss);
var rDlg = document.createElement("dialog");
rDlg.id = "rDlg";
rDlg.innerHTML = '<div class="dhead"><h3 id="rTitle">서비스리포트</h3><button class="btn sm" id="rClose">닫기</button></div>' +
'<div class="dbody"><div class="f2"><label class="f">작업일<input type="date" id="rDate"></label><label class="f">앨범에서 고르기 (고르면 바로 올라가요)<input type="file" id="rFile" accept="image/*" multiple></label><input type="file" id="rCam" accept="image/*" capture="environment" hidden></div>' +
'<div id="rPrev" class="rgrid"></div><div class="acts"><button class="btn org" id="rShot" type="button">📷 촬영</button><button class="btn pri" id="rUp">사진 올리기</button><button class="btn sm" id="rCancel" type="button">취소</button><a class="btn sm" id="rFolder" target="_blank" rel="noopener" hidden>드라이브 폴더 열기</a></div>' +
'<div id="rMsg" class="small"></div><h4 style="margin:16px 0 0">이 매장에 올린 사진</h4><div id="rList" class="rgrid"></div></div>';
document.body.appendChild(rDlg);
var rStore = null, rBusy = false, rFiles = [];
$("#rClose").addEventListener("click", function () { rDlg.close(); }); /* 올리는 중에 닫아도 올리기는 계속돼요 */
rDlg.addEventListener("close", function () { if (rBusy && I.toast) I.toast("사진은 계속 올리고 있어요. 끝나면 알려 드릴게요"); });
function today() { var d = new Date(); return d.getFullYear() + "-" + I.pad(d.getMonth() + 1) + "-" + I.pad(d.getDate()); }
async function api(body) {
var c = I.webCfg();
if (!I.ONWEB || !c) throw { msg: "사진 올리기는 kindman1000.github.io 주소의 현장용 페이지에서 접속 코드를 넣은 뒤에 돼요." };
body.key = c.key;
var res = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
var j = await res.json().catch(function () { return { error: "bad" }; });
if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
if (!j.ok) throw { msg: j.message ? "실패: " + j.message : "서버에서 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요." }; if (body.action === "photo" && I.markDone) I.markDone("rep", body.date, body.store);
return j;
}
async function apiQ(body, label, meta) {
var c = I.webCfg();
if (!I.ONWEB || !c) throw { msg: "사진 올리기는 kindman1000.github.io 주소의 현장용 페이지에서 접속 코드를 넣은 뒤에 돼요." };
body.key = c.key;
var j = I.qSend ? await I.qSend(c.api, body, label, meta) : await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return { error: "bad" }; }); });
if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
if (!j.ok) throw { msg: j.message ? "실패: " + j.message : "서버에서 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
if (I.markDone) I.markDone("rep", body.date, body.store);
return j;
}
function thumb(f) {
return '<div class="rph"><button type="button" class="rdel" data-del="' + esc(f.id) + '" data-dd="' + esc(f.date || '') + '" aria-label="' + esc(f.name) + ' 삭제">삭제</button><a href="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view" target="_blank" rel="noopener"><img loading="lazy" alt="' + esc(f.name) + '" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w400"><span>' + esc(f.date || f.name) + '</span></a></div>';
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
$("#rList").addEventListener("click", async function (e) { var b = e.target.closest("[data-del]"); if (!b || rBusy) return; e.preventDefault(); if (!confirm("이 서비스리포트 사진을 삭제할까요? (드라이브 휴지통으로 옮겨져요)")) return; b.disabled = true; try { var jr = await api({ action: "delPhoto", id: b.dataset.del, store: rStore.name }); var dd = jr.date || b.dataset.dd; if (jr.left === false && I.unmarkRep) I.unmarkRep(dd, rStore.name); try { var k = "insc_doneLocal", l = JSON.parse(localStorage.getItem(k) || "[]").filter(function (x) { return !(x[0] === "rep" && x[1] === dd && x[2] === rStore.name); }); localStorage.setItem(k, JSON.stringify(l)); } catch (er) {} if (I.toast) I.toast("사진을 삭제했어요"); loadList(); } catch (er) { b.disabled = false; alert(er.msg || "삭제하지 못했어요."); } }); function openReport(id) {
var s = I.byId[id];
if (!s) return;
rStore = s; rFiles = [];
$("#rTitle").textContent = s.name + " · 서비스리포트";
$("#rDate").value = (I.evDate && /^\d{4}-\d{2}-\d{2}$/.test(I.evDate)) ? I.evDate : today();
$("#rFile").value = ""; $("#rPrev").innerHTML = ""; $("#rMsg").textContent = ""; $("#rFolder").hidden = true;
rDlg.showModal();
loadList();
}
function rAdd(e) {
rFiles = rFiles.concat([].slice.call(e.target.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); })).slice(0, 10);
$("#rPrev").innerHTML = rFiles.map(function (f) { return '<div class="ph"><img alt="" src="' + URL.createObjectURL(f) + '"><span>' + esc(f.name) + '</span></div>'; }).join("");
$("#rMsg").textContent = rFiles.length ? rFiles.length + "장 골랐어요. 더 찍으려면 \"📷 촬영\", 다 됐으면 \"사진 올리기\"를 눌러 주세요." + (rFiles.length >= 10 ? " (한 번에 10장까지)" : "") : ""; e.target.value = ""; } $("#rFile").addEventListener("change", function (e) { rAdd(e); if (rFiles.length) $("#rUp").click(); }); $("#rShot").addEventListener("click", function () { $("#rCam").click(); }); $("#rCam").addEventListener("change", function (e) { rAdd(e); if (rFiles.length) $("#rUp").click();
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
$("#rCancel").addEventListener("click", function () { rDlg.close(); });
$("#rUp").addEventListener("click", async function () {
var msg = $("#rMsg");
if (!rStore || rBusy) return;
if (!rFiles.length) { msg.textContent = "먼저 사진을 골라 주세요."; return; }
var date = $("#rDate").value || today(), upStore = rStore, upFiles = rFiles.slice();
rBusy = true; $("#rUp").disabled = true;
var done = 0, fail = 0, fail2 = 0, lastErr = null, sends = [], wl = null;
try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (x) { wl = x; }).catch(function () {});
for (var i = 0; i < upFiles.length; i += 3) {
var part = upFiles.slice(i, i + 3), imgs = [];
msg.textContent = "사진 줄이는 중… (" + (i + 1) + "/" + upFiles.length + ")";
for (var k = 0; k < part.length; k++) { try { imgs.push({ data: await shrink(part[k]) }); } catch (e) { fail++; } }
if (!imgs.length) continue;
msg.textContent = "올릴 준비 중… (" + Math.min(i + 3, upFiles.length) + "/" + upFiles.length + ") 잠시 화면을 켜 두세요";
sends.push(apiQ({ action: "photo", store: upStore.name, date: date, sender: sender(), images: imgs }, upStore.name + " 사진", { k: "rep", d: date, n: upStore.name }).then(function (j) { done += (j.files || []).length; }, function (er) { fail2++; lastErr = er; }));
}
if (wl) { wl.release(); wl = null; }
msg.textContent = "올리는 중… (이제 앱을 나가거나 화면을 꺼도 끝까지 올려요)";
await Promise.all(sends);
if (!done && lastErr) throw lastErr;
msg.textContent = "올렸어요: " + done + "장" + (fail ? " (읽지 못한 사진 " + fail + "장)" : "") + (fail2 ? " · 올리지 못한 묶음 " + fail2 + "개" : "");
if (I.toast && done) I.toast(upStore.name + " 서비스리포트 사진 " + done + "장을 올렸어요"); if (done && !fail && rDlg.open && rStore === upStore) rDlg.close();
if (rStore === upStore) { rFiles = []; $("#rFile").value = ""; $("#rPrev").innerHTML = ""; }
loadList();
} catch (e) { msg.textContent = (e && e.msg) || "올리지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."; if (I.toast) I.toast(upStore.name + " 사진을 올리지 못했어요. 다시 시도해 주세요."); }
finally { rBusy = false; $("#rUp").disabled = false; if (wl) { wl.release(); wl = null; } }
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
["#sDlgB"].forEach(function (sel) {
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
/* 방문 카드: 매장 이름과 수정 버튼 사이에 서비스리포트(카메라) 버튼 */ var camCss = document.createElement("style"); camCss.textContent = ".visit h3 .srep{flex:none;min-height:34px;padding:0 10px;font-size:14px;font-weight:600;gap:4px;background:#fff;border-color:#1d2b4f;color:#1d2b4f}"; document.head.appendChild(camCss); function camDeco() { [].forEach.call(document.querySelectorAll("#visits .visit"), function (v) { var h = v.querySelector("h3"), ed = h && h.querySelector(".sedit"); if (!ed || h.querySelector(".srep")) return; var b = document.createElement("button"); b.type = "button"; b.className = "btn sm srep"; b.dataset.rep = ed.dataset.edit; b.setAttribute("aria-label", "서비스리포트 사진"); b.innerHTML = "📷 서비스리포트"; ed.parentNode.insertBefore(b, ed); }); } var camVis = $("#visits"); if (false && camVis) { /* 꺼둠: 방문 카드 제목 옆 서비스리포트 버튼 */ camDeco(); new MutationObserver(camDeco).observe(camVis, { childList: true, subtree: true }); } var rDocBtn = document.createElement("button");
rDocBtn.className = "btn sm"; rDocBtn.textContent = "서비스리포트 사진";
rDocBtn.addEventListener("click", function () { if (!I.D) { $("#docMsg").textContent = "먼저 매장을 골라 주세요."; return; } openReport(I.D.id); });
acts.appendChild(rDocBtn); /* ── 하루치 서류 창 안에 서비스리포트 사진 ── */ var bD = $("#bDlg"), bL = $("#bList"); if (false && bD && bL) { /* 꺼둠: 하루치 서류 창에서는 소독증명서 미리보기를 보여줌 (mail.js) */ var bc = document.createElement("style"); bc.textContent = ".brow .bp{grid-column:2;border-top:1px dashed var(--line);padding-top:6px;margin-top:4px}.brow .bp label{font-size:13px;color:var(--mute);display:grid;gap:4px}.bps{font-size:13px}.bps.ok{color:#1a7f37}.bps.bad{color:var(--bad)}"; document.head.appendChild(bc); var bF = {}, bBusy = false; var bName = function (row) { var b = row.querySelector("b"); return b ? b.textContent : ""; }; var bPrev = function (row) { var fs = bF[bName(row)] || []; row.querySelector(".bp .rgrid").innerHTML = fs.map(function (f) { return '<div class="ph"><img alt="" src="' + URL.createObjectURL(f) + '"><span>' + esc(f.name) + '</span></div>'; }).join(""); }; var bDeco = function () { [].forEach.call(bL.querySelectorAll(".brow"), function (row) { if (row.querySelector(".bp")) return; var n = bName(row), d = document.createElement("div"); d.className = "bp"; d.innerHTML = '<label>서비스리포트 사진 (10장까지)<input type="file" accept="image/*" multiple data-bp="1" aria-label="' + esc(n) + ' 서비스리포트 사진 고르기"></label><div class="rgrid"></div><div class="bps">' + ((bF[n] || []).length ? bF[n].length + "장 골랐어요" : "") + '</div>'; row.appendChild(d); bPrev(row); }); }; new MutationObserver(bDeco).observe(bL, { childList: true }); var bO = $("#bOpen"); if (bO) bO.addEventListener("click", function () { bF = {}; }, true); bL.addEventListener("change", function (e) { var t = e.target; if (!t.dataset.bp) return; var row = t.closest(".brow"), n = bName(row); bF[n] = [].slice.call(t.files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); }).slice(0, 10); bPrev(row); var st = row.querySelector(".bps"); st.className = "bps"; st.textContent = bF[n].length ? bF[n].length + "장 골랐어요" + (t.files.length > 10 ? " (10장까지만 올려요)" : "") : ""; }); var bUp = document.createElement("button"); bUp.className = "btn"; bUp.id = "bPhUp"; bUp.textContent = "고른 사진 모두 올리기"; bD.querySelector(".acts").appendChild(bUp); bUp.addEventListener("click", async function () { if (bBusy) return; var msg = $("#bMsg"), list = [].filter.call(bL.querySelectorAll(".brow"), function (r) { return (bF[bName(r)] || []).length; }); if (!list.length) { msg.textContent = "먼저 매장마다 서비스리포트 사진을 골라 주세요."; return; } bBusy = true; var dis = [].filter.call(bD.querySelectorAll("button,input"), function (el) { return !el.disabled; }); dis.forEach(function (el) { el.disabled = true; }); var okN = 0, failN = 0, total = 0; for (var k = 0; k < list.length; k++) { var row = list[k], n = bName(row), fs = bF[n], st = row.querySelector(".bps"), done = 0; msg.textContent = "사진 " + (k + 1) + " / " + list.length + "곳 올리는 중…"; try { for (var a = 0; a < fs.length; a += 3) { var imgs = []; st.className = "bps"; st.textContent = "올리는 중… (" + Math.min(a + 3, fs.length) + "/" + fs.length + ")"; for (var m = a; m < Math.min(a + 3, fs.length); m++) { try { imgs.push({ data: await shrink(fs[m]) }); } catch (er) {} } if (!imgs.length) continue; var j = await api({ action: "photo", store: n, date: I.evDate, sender: sender(), images: imgs }); done += (j.files || []).length; } okN++; total += done; st.className = "bps ok"; st.textContent = "사진 올렸어요 ✓ " + done + "장"; bF[n] = []; row.querySelector(".bp .rgrid").innerHTML = ""; row.querySelector("input[data-bp]").value = ""; } catch (er) { failN++; st.className = "bps bad"; st.textContent = (er && er.msg) || "사진을 올리지 못했어요. 다시 시도해 주세요."; } } bBusy = false; dis.forEach(function (el) { el.disabled = false; }); msg.textContent = "사진 끝났어요: " + okN + "곳 " + total + "장" + (failN ? ", 실패 " + failN + "곳 (빨간 글씨 확인)" : "") + "."; if (I.toast && total) I.toast("서비스리포트 사진 " + total + "장을 올렸어요"); }); } /* ── 방문 일정 화면: 하루치 서비스리포트 사진 한꺼번에 ── */ if (I.dayEvents && I.splitPieces && I.matchPiece) { var dcss = document.createElement("style"); dcss.textContent = "#pdDlg{width:min(720px,96vw)}.pdrow{border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:8px 0}.pdrow b{display:block;margin-bottom:6px}.pds{font-size:13px;margin-top:4px}.pds.ok{color:#1a7f37}.pds.bad{color:var(--bad)}"; document.head.appendChild(dcss); var pd = document.createElement("dialog"); pd.id = "pdDlg"; pd.innerHTML = '<div class="dhead"><h3 id="pdTitle">하루치 서비스리포트 사진</h3><button class="btn sm" id="pdClose">닫기</button></div><div class="dbody"><p class="mute small" style="margin:0">매장마다 사진을 골라 두고 한 번에 올리세요. 사진을 고르지 않은 매장은 건너뛰어요. (매장당 10장까지)</p><div id="pdList"></div><div id="pdMsg" class="small"></div><div class="acts"><button class="btn pri" id="pdUp">고른 사진 모두 올리기</button></div></div>'; document.body.appendChild(pd); var pdRows = [], pdBusy = false; $("#pdClose").addEventListener("click", function () { if (!pdBusy) pd.close(); }); pd.addEventListener("cancel", function (e) { if (pdBusy) e.preventDefault(); }); var pdOpen = document.createElement("button"); pdOpen.className = "btn sm"; pdOpen.id = "pdOpen"; pdOpen.textContent = "이 날 서비스리포트 사진"; var pbar = $("#v-today .bar"); if (pbar && !$("#bDlg")) pbar.appendChild(pdOpen); var pickImgs = function (list) { return [].slice.call(list || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name); }).slice(0, 10); }; pdOpen.addEventListener("click", function () { var p = I.people.find(function (x) { return x.key === I.person; }); if (!p) { if (I.toast) I.toast("먼저 이름을 골라 주세요."); return; } var seen = {}; pdRows = []; I.dayEvents(p, I.evDate).forEach(function (ev) { I.splitPieces(ev.s).forEach(function (piece) { var id = I.matchPiece(piece), s = id && I.byId[id]; if (s && !seen[id]) { seen[id] = 1; pdRows.push({ s: s, files: [] }); } }); }); var dt = I.evDate.split("-"); $("#pdTitle").textContent = p.name + " · " + (+dt[1]) + "월 " + (+dt[2]) + "일 서비스리포트 사진 (" + pdRows.length + "곳)"; $("#pdList").innerHTML = pdRows.map(function (r, i) { return '<div class="pdrow"><b>' + esc(r.s.name) + '</b><input type="file" accept="image/*" multiple data-pd="' + i + '" aria-label="' + esc(r.s.name) + ' 사진 고르기"><div class="rgrid" id="pdp' + i + '"></div><div class="pds" id="pds' + i + '"></div></div>'; }).join("") || '<div class="empty">이 날 매장 정보와 연결된 일정이 없어요.</div>'; $("#pdMsg").textContent = ""; pd.showModal(); }); $("#pdList").addEventListener("change", function (e) { var t = e.target; if (t.dataset.pd == null) return; var i = +t.dataset.pd, r = pdRows[i]; r.files = pickImgs(t.files); $("#pdp" + i).innerHTML = r.files.map(function (f) { return '<div class="ph"><img alt="" src="' + URL.createObjectURL(f) + '"><span>' + esc(f.name) + '</span></div>'; }).join(""); var st = $("#pds" + i); st.className = "pds"; st.textContent = r.files.length ? r.files.length + "장 골랐어요" + (t.files.length > 10 ? " (10장까지만 올려요)" : "") : ""; }); $("#pdUp").addEventListener("click", async function () { if (pdBusy) return; var msg = $("#pdMsg"), todo = pdRows.map(function (r, i) { return i; }).filter(function (i) { return pdRows[i].files.length; }); if (!todo.length) { msg.textContent = "먼저 매장마다 사진을 골라 주세요."; return; } pdBusy = true; [].forEach.call(pd.querySelectorAll("button,input"), function (el) { el.disabled = true; }); var okN = 0, failN = 0, total = 0; for (var k = 0; k < todo.length; k++) { var i = todo[k], r = pdRows[i], st = $("#pds" + i), done = 0; msg.textContent = (k + 1) + " / " + todo.length + "곳 올리는 중…"; try { for (var a = 0; a < r.files.length; a += 3) { var imgs = []; st.className = "pds"; st.textContent = "올리는 중… (" + Math.min(a + 3, r.files.length) + "/" + r.files.length + ")"; for (var n = a; n < Math.min(a + 3, r.files.length); n++) { try { imgs.push({ data: await shrink(r.files[n]) }); } catch (er) {} } if (!imgs.length) continue; var j = await api({ action: "photo", store: r.s.name, date: I.evDate, sender: sender(), images: imgs }); done += (j.files || []).length; } okN++; total += done; st.className = "pds ok"; st.textContent = "올렸어요 ✓ " + done + "장"; r.files = []; } catch (er) { failN++; st.className = "pds bad"; st.textContent = (er && er.msg) || "올리지 못했어요. 다시 시도해 주세요."; } } pdBusy = false; [].forEach.call(pd.querySelectorAll("button,input"), function (el) { el.disabled = false; }); msg.textContent = "끝났어요: " + okN + "곳 " + total + "장" + (failN ? ", 실패 " + failN + "곳 (빨간 글씨 확인)" : "") + "."; if (I.toast && total) I.toast("서비스리포트 사진 " + total + "장을 올렸어요"); }); }
})();
