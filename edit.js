/* 인스케어 현장용: 매장 정보 수정 (구글 시트 '매장정보'에 바로 적음) */
(function () {
var I = window.INSC;
if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var GROUPS = [["기본 정보", 1, 6], ["소독증명서", 7, 14], ["거래명세서", 15, 22]];
var LONG = { 3: 1, 4: 1, 5: 1, 6: 1, 14: 1 };

var css = document.createElement("style");
css.textContent = ".visit h3{display:flex;align-items:flex-start;gap:8px}.visit h3 .hname{flex:1;min-width:0}.visit h3 .sedit,.dhead .sedit{flex:none;min-height:34px;padding:0 12px;font-size:14px;font-weight:600}" +
"#eDlg{width:min(640px,96vw)}#eDlg .dbody{display:grid;gap:10px}#eDlg h4{margin:10px 0 0;font-size:15px;color:var(--org)}#eDlg textarea{min-height:64px;resize:vertical;line-height:1.45}#eDlg .chg{outline:2px solid var(--org);outline-offset:1px}#newStore,.visit .btn.fixadd{background:#1f9d55;border-color:#1f9d55;color:#fff}.visit .btn.fixlink{background:#fff!important;border-color:#1d2b4f!important;color:#000!important}.visit .btn.fixadd{color:#fff!important}#lDlg .lbox{display:grid;gap:6px;max-height:55vh;overflow:auto;margin-top:10px}#lDlg .lbox button{text-align:left;justify-content:flex-start;white-space:normal;min-height:44px}#lDlg .lbox small{display:block;color:var(--mute);font-weight:400}.visit h3 .btn.sedit,.dhead .btn.sedit{background:#fff;border-color:#d93025;color:#d93025}.visit h3 .hbtns{flex:none;display:flex;flex-direction:column;gap:6px}.visit .no .skipb{margin-top:6px;width:32px;min-height:22px;padding:0;font-size:11px;font-weight:600;border-radius:5px;line-height:1}";
document.head.appendChild(css);

var dlg = document.createElement("dialog");
dlg.id = "eDlg";
dlg.innerHTML = '<div class="dhead"><h3 id="eT">매장 정보 수정</h3><button class="btn sm" id="eClose" type="button">닫기</button></div>' +
'<div class="dbody"><p class="mute small" style="margin:0" id="eNote"></p>' +
'<div id="eForm"></div><div id="eMsg" class="small"></div>' +
'<div class="acts"><button class="btn org" id="eSave" type="button">저장</button><button class="btn sm" id="eCancel" type="button">취소</button></div></div>';
document.body.appendChild(dlg);

var cur = null, busy = false;
function rows() { try { var j = JSON.parse(localStorage.getItem("insc_cache") || "null"); return (j && j.stores && (j.stores.values || j.stores)) || null; } catch (e) { return null; } }
function rawRow(s) {
var r = rows(); if (!r) return null;
var body = r.slice(1);
return body.find(function (x) { return s.id && String(x[0] || "").trim() === s.id; }) ||
body.find(function (x) { return String(x[1] || "").trim() === s.name; }) || null;
}
/* 새 증명서 번호: GSJ336부터 지금 아무 매장도 안 쓰는 가장 작은 번호 (지운 매장 번호도 다시 씀) */
var CODE_FROM = 336;
function nextCode(all) { var used = {}; (all || []).slice(1).forEach(function (r) { if (!String(r[1] || "").trim()) return; var m = String(r[8] || "").trim().match(/^GSJ\D*(\d+)$/i); if (m) used[+m[1]] = 1; }); var n = CODE_FROM; while (used[n]) n++; return "GSJ" + String(n).padStart(3, "0"); }
function close() { if (!busy) dlg.close(); }
$("#eClose").addEventListener("click", close);
$("#eCancel").addEventListener("click", close);
dlg.addEventListener("cancel", function (e) { if (busy) e.preventDefault(); });

function open(id, pre) {
var s = id ? I.byId[id] : null;
if (id && !s) return;
var all = rows(), row = s ? rawRow(s) : [];
if (!all || !row) { I.toast && I.toast("매장 정보를 아직 못 불러왔어요. 새로고침한 뒤 다시 눌러 주세요."); return; }
var head = all[0] || [];
/* 증명서 코드가 비어 있으면 지금까지 쓴 GSJ 번호 중 가장 큰 번호의 다음 번호를 자동으로 넣음 (겹치지 않게) */
if (!String(row[8] == null ? "" : row[8]).trim() && !(pre && pre[8] != null)) { pre = Object.assign({}, pre || {}); pre[8] = nextCode(all); }
cur = { s: s, row: row, add: !s, auto: pre && pre[8] != null && !String(row[8] == null ? "" : row[8]).trim() ? pre[8] : "" };
$("#eT").textContent = s ? s.name + " · 정보 수정" : "새 매장 추가";
$("#eNote").textContent = s ? "고친 칸은 주황 테두리로 표시돼요. 저장하면 구글 시트에 바로 적히고, 같은 링크를 쓰는 모두에게 보여요." : "매장명은 꼭 넣어 주세요. 캘린더 일정에 적는 이름과 같게 쓰거나, 다르면 '다른 이름' 칸에 일정 표기를 적어 주세요. 저장하면 구글 시트 맨 아래에 추가돼요.";
$("#eForm").innerHTML = GROUPS.map(function (g) {
var h = '<h4>' + g[0] + '</h4>';
for (var i = g[1]; i <= g[2]; i++) {
var label = String(head[i] || ("칸 " + (i + 1))).trim(), v = String(pre && pre[i] != null ? pre[i] : row[i] == null ? "" : row[i]), pc = pre && pre[i] != null ? ' class="chg"' : "";
var long = LONG[i] || /\n/.test(v) || v.length > 40;
h += '<label class="f">' + esc(label) + (i === 1 ? (s ? ' <span class="mute small">(바꾸면 캘린더 일정과 이름이 안 맞을 수 있어요)</span>' : ' <span class="mute small">(꼭 넣어 주세요)</span>') : "") +
(long ? '<textarea' + pc + ' data-i="' + i + '" rows="' + Math.min(6, Math.max(2, v.split("\n").length)) + '">' + esc(v) + '</textarea>'
: '<input' + pc + ' data-i="' + i + '" value="' + esc(v) + '">') + '</label>';
}
return h;
}).join("");
$("#eMsg").textContent = ""; $("#eMsg").style.color = "";
dlg.showModal();
/* 화면에 받아 둔 시트가 오래됐을 수 있어 서버에 최신 빈 번호를 물어봄 */
if (cur.auto && I.ONWEB) { var cc = I.webCfg && I.webCfg(), me = cur; if (cc && cc.api) fetch(cc.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: cc.key, action: "nextCode" }) }).then(function (r) { return r.json(); }).then(function (j) { var el = $("#eForm [data-i=\"8\"]"); if (j && j.ok && j.code && cur === me && el && el.value === me.auto) { el.value = j.code; me.auto = j.code; } }).catch(function () {}); }
}
$("#eForm").addEventListener("input", function (e) {
var t = e.target; if (!t.dataset || t.dataset.i == null || !cur) return;
t.classList.toggle("chg", t.value.trim() !== String(cur.row[+t.dataset.i] == null ? "" : cur.row[+t.dataset.i]).trim());
});

function sender() { var me = (I.people || []).find(function (p) { return p.key === I.person; }); return (me && me.name) || ""; }
$("#eSave").addEventListener("click", async function () {
if (busy || !cur) return;
var msg = $("#eMsg"), changes = {}, n = 0;
[].forEach.call($("#eForm").querySelectorAll("[data-i]"), function (el) {
var i = +el.dataset.i, old = String(cur.row[i] == null ? "" : cur.row[i]), nv = el.value.replace(/\s+$/, "");
if (nv.trim() !== old.trim()) { changes[i] = { old: old, val: nv }; n++; }
});
var add = cur.add, vals = {};
if (add) { for (var k in changes) vals[k] = changes[k].val; if (!String(vals[1] || "").trim()) { msg.style.color = "var(--bad)"; msg.textContent = "매장명을 넣어 주세요."; return; } }
if (!n) { msg.style.color = ""; msg.textContent = "바뀐 칸이 없어요."; return; }
if (changes[1] && !changes[1].val.trim()) { msg.style.color = "var(--bad)"; msg.textContent = "매장 이름은 비울 수 없어요."; return; }
var c = I.webCfg && I.webCfg();
if (!I.ONWEB || !c) { msg.style.color = "var(--bad)"; msg.textContent = "수정은 kindman1000.github.io 주소의 현장용 페이지에서 접속 코드를 넣은 뒤에 돼요."; return; }
busy = true; var btns = dlg.querySelectorAll("button,input,textarea"); [].forEach.call(btns, function (b) { b.disabled = true; });
msg.style.color = ""; msg.textContent = "저장하는 중…";
try {
var res = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(add ? { key: c.key, action: "addStore", values: vals, autoCode: !!cur.auto && String(vals[8] || "") === cur.auto, sender: sender() } : { key: c.key, action: "store", id: String(cur.row[0] || "").trim(), name: String(cur.row[1] || "").trim(), changes: changes, sender: sender() }) });
var j = await res.json().catch(function () { return { error: "bad" }; });
if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
if (j.error === "conflict") throw { msg: "그 사이에 다른 사람이 같은 칸을 고쳤어요 (" + (j.fields || []).join(", ") + "). 새로고침한 뒤 다시 고쳐 주세요." };
if (j.error === "dup") throw { msg: "같은 이름의 매장이 이미 있어요. 이름을 조금 다르게 적어 주세요." };
if (j.error === "row") throw { msg: "시트에서 이 매장을 찾지 못했어요. 새로고침한 뒤 다시 해 주세요." };
if (!j.ok) throw { msg: j.message || "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
busy = false; [].forEach.call(btns, function (b) { b.disabled = false; });
dlg.close();
I.toast && I.toast(add ? "새 매장을 추가했어요" + (j.id ? " (" + j.id + ")" : "") + (j.codeFrom ? " · 증명서코드는 " + j.code + "로 정했어요 (" + j.codeFrom + "는 그 사이 다른 매장이 썼어요)" : "") : n + "칸을 저장했어요");
if (I.refresh) I.refresh();
} catch (er) {
busy = false; [].forEach.call(btns, function (b) { b.disabled = false; });
msg.style.color = "var(--bad)"; msg.textContent = (er && er.msg) || "인터넷 연결을 확인하고 다시 시도해 주세요.";
}
});

/* 버튼 달기: 방문 카드 매장 이름 오른쪽, 매장 창 제목 오른쪽 */
function mk(id) { var b = document.createElement("button"); b.type = "button"; b.className = "btn sm sedit"; b.dataset.edit = id; b.textContent = "수정"; return b; }
function deco() {
[].forEach.call(document.querySelectorAll("#visits .visit"), function (v) {
var tg = v.querySelector("h3 .tag.g");
if (tg && !v.querySelector(".fixacts")) {
var piece = ""; [].forEach.call(tg.parentNode.childNodes, function (n) { if (n.nodeType === 3) piece += n.textContent; }); piece = piece.trim();
var hp = v.querySelector("p.mute"); if (hp) hp.textContent = "아래 버튼으로 바로 해결할 수 있어요. 처음 보는 매장이면 '새 매장으로 추가', 이미 있는 매장인데 일정에 다르게 적혔으면 '기존 매장에 연결'을 눌러 주세요.";
var fa = document.createElement("div"); fa.className = "acts fixacts";
var b1 = document.createElement("button"); b1.type = "button"; b1.className = "btn sm fixadd"; b1.textContent = "새 매장으로 추가"; b1.dataset.fixadd = piece;
var b2 = document.createElement("button"); b2.type = "button"; b2.className = "btn sm fixlink"; b2.textContent = "기존 매장에 연결"; b2.dataset.fixlink = piece;
fa.appendChild(b1); fa.appendChild(b2); (hp ? hp.parentNode : v).appendChild(fa);
return;
}
var h = v.querySelector("h3"), a = v.querySelector(".acts[data-sid]");
if (!h || !a || h.querySelector(".sedit")) return;
var nm = document.createElement("span"); nm.className = "hname";
while (h.firstChild) nm.appendChild(h.firstChild);
h.appendChild(nm); h.appendChild(mk(a.dataset.sid));
});
}
var vis = $("#visits");
if (vis) { deco(); new MutationObserver(deco).observe(vis, { childList: true }); }
var sb = $("#sDlgB"), sh = $("#sDlg .dhead");
if (sb && sh) {
var sbtn = mk(""); sh.insertBefore(sbtn, $("#sClose"));
var sync = function () { var d = sb.querySelector("[data-doc]"); sbtn.dataset.edit = d ? d.dataset.doc : ""; sbtn.hidden = !d; };
sync(); new MutationObserver(sync).observe(sb, { childList: true });
}
/* 매장 탭에서 연 매장: 정보 지우기 (줄은 남기고 B~W칸을 비움 — ID·행 번호가 밀리지 않게, 지운 내용은 매장수정기록에 남음) */
if (sb) {
var delMk = function () {
var v = $("#v-stores"), d = sb.querySelector("[data-doc]");
if (!d || !v || v.hidden || sb.querySelector(".sdel")) return;
var w = document.createElement("div"); w.className = "sdel"; w.style.cssText = "margin-top:14px;padding-top:12px;border-top:1px solid var(--line,#e3e6ee);text-align:right";
w.innerHTML = '<button type="button" class="btn sm" style="background:#fff;border-color:#d93025;color:#d93025">🗑 이 매장 정보 지우기</button><div class="small" style="margin-top:6px"></div>';
sb.appendChild(w);
var btn = w.querySelector("button"), m = w.querySelector("div"), id = d.dataset.doc;
btn.addEventListener("click", async function () {
var s = I.byId && I.byId[id], nm = s ? s.name : ($("#sDlgT") || {}).textContent || "";
if (!confirm("'" + nm + "' 매장의 모든 정보를 지울까요?\n\n· 매장 정보·참고 사진이 지워지고, 다른 직원 화면에서도 사라져요.\n· 증명서 번호는 빈 번호가 되어 다음 새 매장에 다시 쓰여요.\n· 이미 보낸 소독증명서(드라이브)는 그대로 남아요.\n· 지운 글자 정보는 시트 '매장수정기록' 탭에 남아요.")) return;
var c = I.webCfg && I.webCfg(); if (!c || !c.api) { m.style.color = "var(--bad)"; m.textContent = "데이터 주소 설정이 없어요."; return; }
btn.disabled = true; m.style.color = ""; m.textContent = "지우는 중…";
try {
var r = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: c.key, action: "delStore", id: id, name: nm, sender: sender() }) });
var j = await r.json();
if (!j.ok) throw new Error(j.message || (j.error === "busy" ? "다른 사람이 저장하는 중이에요. 잠시 뒤 다시 눌러 주세요." : "지우지 못했어요. 새로고침 후 다시 해 주세요."));
var sd = $("#sDlg"); if (sd && sd.open) sd.close();
I.toast && I.toast("'" + nm + "' 매장 정보를 지웠어요");
if (I.refresh) I.refresh();
} catch (er) { btn.disabled = false; m.style.color = "var(--bad)"; m.textContent = er.message || "지우지 못했어요."; }
});
};
new MutationObserver(delMk).observe(sb, { childList: true });
}
/* 매장 정보 없음 카드: 기존 매장에 연결 (그 매장의 '다른 이름' 칸에 일정 표기를 덧붙임) */
var ldlg = document.createElement("dialog"); ldlg.id = "lDlg";
ldlg.innerHTML = '<div class="dhead"><h3 id="lT">기존 매장에 연결</h3><button class="btn sm" id="lClose" type="button">닫기</button></div>' +
'<div class="dbody"><p class="mute small" style="margin:0" id="lNote"></p><input type="search" id="lQ" placeholder="매장명, 다른 이름으로 검색" style="margin-top:10px"><div class="lbox" id="lList"></div><div id="lMsg" class="small" style="margin-top:8px"></div></div>';
document.body.appendChild(ldlg);
var lPiece = "", lBusy = false;
$("#lClose").addEventListener("click", function () { if (!lBusy) ldlg.close(); });
ldlg.addEventListener("cancel", function (e) { if (lBusy) e.preventDefault(); });
function lRender() {
var r = rows(); if (!r) return;
var q = $("#lQ").value.replace(/\s+/g, "").toLowerCase(), out = [];
r.slice(1).forEach(function (x) {
var nm = String(x[1] || "").trim(); if (!nm) return;
var al = String(x[2] || "").trim();
if (q && (nm + al).replace(/\s+/g, "").toLowerCase().indexOf(q) < 0) return;
out.push('<button type="button" class="btn" data-lid="' + esc(String(x[0] || "").trim()) + '" data-lname="' + esc(nm) + '">' + esc(nm) + (al ? '<small>다른 이름: ' + esc(al) + '</small>' : "") + '</button>');
});
$("#lList").innerHTML = out.length ? out.slice(0, 60).join("") + (out.length > 60 ? '<p class="mute small">검색어를 더 넣어 좁혀 주세요 (' + out.length + '곳)</p>' : "") : '<p class="mute small">맞는 매장이 없어요.</p>';
}
$("#lQ").addEventListener("input", lRender);
function openLink(piece) {
if (!rows()) { I.toast && I.toast("매장 정보를 아직 못 불러왔어요. 새로고침한 뒤 다시 눌러 주세요."); return; }
lPiece = piece; $("#lT").textContent = "'" + piece + "' → 기존 매장에 연결";
$("#lNote").textContent = "고른 매장의 '다른 이름' 칸에 '" + piece + "'를 덧붙여요. 다음부터 일정에 이렇게 적혀도 그 매장으로 나와요.";
$("#lMsg").textContent = ""; $("#lQ").value = piece.replace(/\(.*?\)/g, "").slice(0, 2); lRender(); ldlg.showModal();
}
$("#lList").addEventListener("click", async function (e) {
var b = e.target.closest && e.target.closest("[data-lname]"); if (!b || lBusy) return;
var r = rows(), id = b.dataset.lid, nm = b.dataset.lname;
var row = r && r.slice(1).find(function (x) { return (id && String(x[0] || "").trim() === id) || String(x[1] || "").trim() === nm; });
if (!row) return;
var old = String(row[2] == null ? "" : row[2]), nv = old.trim() ? old.replace(/[\s,]+$/, "") + ", " + lPiece : lPiece;
if (!confirm("'" + nm + "'의 다른 이름에 '" + lPiece + "'를 추가할까요?")) return;
var c = I.webCfg && I.webCfg(), msg = $("#lMsg");
if (!I.ONWEB || !c) { msg.style.color = "var(--bad)"; msg.textContent = "kindman1000.github.io 주소의 현장용 페이지에서 접속 코드를 넣은 뒤에 돼요."; return; }
lBusy = true; msg.style.color = ""; msg.textContent = "저장하는 중…";
try {
var res = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: c.key, action: "store", id: String(row[0] || "").trim(), name: nm, changes: { 2: { old: old, val: nv } }, sender: sender() }) });
var j = await res.json().catch(function () { return { error: "bad" }; });
if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
if (j.error === "conflict") throw { msg: "그 사이에 다른 사람이 이 매장을 고쳤어요. 새로고침한 뒤 다시 해 주세요." };
if (!j.ok) throw { msg: j.message || "저장하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
lBusy = false; ldlg.close(); I.toast && I.toast("'" + nm + "'에 연결했어요"); if (I.refresh) I.refresh();
} catch (er) { lBusy = false; msg.style.color = "var(--bad)"; msg.textContent = (er && er.msg) || "인터넷 연결을 확인하고 다시 시도해 주세요."; }
});
document.addEventListener("click", function (e) {
var t = e.target.closest && e.target.closest("[data-fixadd],[data-fixlink]"); if (!t) return;
if (t.dataset.fixadd != null) open("", { 1: t.dataset.fixadd }); else openLink(t.dataset.fixlink);
});
/* 새 매장 버튼: 방문 일정 화면 '방문연락' 오른쪽 */
var nb = document.createElement("button");
nb.type = "button"; nb.className = "btn sm"; nb.id = "newStore"; nb.textContent = "새 매장";
var after = $("#sbOpen") || $("#bOpen"), bar = $("#v-today .bar");
if (after && after.parentNode) after.parentNode.insertBefore(nb, after.nextSibling); else if (bar) bar.appendChild(nb);
nb.addEventListener("click", function () { open(""); });
/* 소독증명서·방문연락·새 매장 버튼을 날짜 선택칸 밑 한 줄로 */
(function () { var db = $("#v-today .datebar"); if (!db) return; var row = document.createElement("div"); row.className = "tbtns"; db.parentNode.insertBefore(row, db.nextSibling); ["#bOpen", "#sbOpen", "#newStore"].forEach(function (q) { var b = $(q); if (b) row.appendChild(b); }); var c = document.createElement("style"); c.textContent = "#v-today .tbtns{flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px}#newStore{background:#1ee3ff!important;border-color:#7ff3ff!important;color:#00303d!important;font-weight:800;box-shadow:0 0 10px #1ee3ffb3,0 0 2px #1ee3ff}"; document.head.appendChild(c); })();
[].forEach.call(document.querySelectorAll("#v-stores p.mute"), function (p) { if (/새 매장 추가는/.test(p.textContent)) p.textContent = "매장을 열어 오른쪽 위 '수정'을 누르면 바로 고칠 수 있어요. 새 매장은 방문 일정 화면의 '새 매장' 버튼으로 추가해요."; });
document.addEventListener("click", function (e) {
var b = e.target.closest && e.target.closest("[data-edit]"); if (!b || !b.dataset.edit) return;
var sd = $("#sDlg"); if (sd && sd.open) sd.close();
open(b.dataset.edit);
});
})();
