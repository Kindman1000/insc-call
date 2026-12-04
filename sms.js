/* 인스케어 현장용: 다음 방문 안내 문자 (캘린더에서 다음 방문일을 찾아 문자 앱을 엶) */
(function () {
var I = window.INSC;
if (!I || !I.splitPieces || !I.matchPiece) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var WD = "일월화수목금토";
var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function ymd(d) { return d.getFullYear() + "-" + I.pad(d.getMonth() + 1) + "-" + I.pad(d.getDate()); }
function pd(s) { var a = String(s).split("-").map(Number); return new Date(a[0], a[1] - 1, a[2] || 1); }

/* 문자 문구 */
function smsText(date, month) {
var d = pd(date);
return "[인스케어 방문 연락 서비스]\n\n" +
"안녕하십니까, 인스케어 담당자 입니다\n" +
d.getDate() + "일(" + WD[d.getDay()] + ")에 " + month + " 방역 방문 드리고자 합니다\n\n" +
"감사합니다";
}

/* 휴대폰 번호(01로 시작)만 고르기. 02·031·0507 같은 번호는 뺌 */
function mobiles(c) {
var m = String(c || "").match(/01\d[\s-]*\d{3,4}[\s-]*\d{4}/g) || [];
var out = [];
m.forEach(function (x) { var n = x.replace(/\D/g, ""); if ((n.length === 10 || n.length === 11) && out.indexOf(n) < 0) out.push(n); });
return out;
}
function fmt(n) { return n.length === 11 ? n.slice(0, 3) + "-" + n.slice(3, 7) + "-" + n.slice(7) : n.slice(0, 3) + "-" + n.slice(3, 6) + "-" + n.slice(6); }

/* 시트에 "연락 안 해도 됨"이 적힌 매장 */
var NOCALL = /연락\s*(을\s*)?(안\s*해도|안\s*하고|없이|x\b|X\b|필요\s*(없|x|X))|연락\s*[xX]|전화\s*없이|연락없이/;
function noCall(s) { return NOCALL.test([s.contact, s.time, s.notes, s.equip].join("\n")); }
/* 버튼 대신 보여 줄 이유 (없으면 문자 가능) */
function why(s) {
if (noCall(s)) return "연락 필요 없음";
if (!mobiles(s.contact).length) return /\d{3}/.test(s.contact || "") ? "지역번호만" : String(s.contact || "").trim() ? "휴대폰 번호 없음" : "연락처 없음";
return "";
}
I.smsSkip = why;

/* 캘린더(세 사람 모두)에서 기준일 다음의 첫 방문일 찾기 */
function nextVisit(id, after) {
var best = null;
(I.people || []).forEach(function (p) {
(p.events || []).forEach(function (e) {
if (!e || !e.d || e.d <= after || (best && e.d >= best.d)) return;
var hit = I.splitPieces(e.s).some(function (pc) { return I.matchPiece(pc) === id; });
if (hit) best = { d: e.d, who: p.name };
});
});
return best;
}

/* 창 */
var css = document.createElement("style");
css.textContent = "#smsDlg textarea{min-height:150px;resize:vertical;line-height:1.5}#smsDlg .dbody{display:grid;gap:12px}#smsInfo{font-size:14px}#smsPh{display:flex;gap:6px;flex-wrap:wrap}" +
".smsno{display:inline-flex;align-items:center;min-height:36px;padding:0 10px;border-radius:9px;border:1px dashed var(--line);font-size:13px;color:var(--mute)}.visit .smsno{color:#1d2b4f;border-color:#c9d0de}.visit .acts+.acts{margin-top:6px}";
document.head.appendChild(css);
var dlg = document.createElement("dialog");
dlg.id = "smsDlg";
dlg.innerHTML = '<div class="dhead"><h3 id="smsT">다음 방문 문자</h3><button class="btn sm" id="smsClose">닫기</button></div>' +
'<div class="dbody"><div id="smsInfo" class="mute"></div>' +
'<label class="f">받는 번호 (휴대폰)<input id="smsTo" type="tel" inputmode="tel" autocomplete="off" placeholder="010-0000-0000"></label><div id="smsPh"></div>' +
'<div class="f2"><label class="f">방문일<input id="smsDate" type="date"></label><label class="f">방역 월<input id="smsMon" placeholder="예: 1월"></label></div>' +
'<label class="f">보낼 문구<textarea id="smsBody"></textarea></label>' +
'<div id="smsMsg" class="small" style="color:var(--bad)"></div><div class="acts" style="margin-top:0"><a class="btn org" id="smsGo">문자 앱 열기</a><button class="btn sm" id="smsCopy" type="button">문구 복사</button></div>' +
'<p class="mute small" style="margin:0">문자 앱이 열리면 내용과 번호를 확인한 뒤 직접 전송을 눌러 주세요. 휴대폰에서만 열려요.</p></div>';
document.body.appendChild(dlg);
var auto = true;
function warn(t) { $("#smsMsg").textContent = t; }
function num() { return $("#smsTo").value.replace(/\D/g, ""); }
function link() {
var n = num(), b = encodeURIComponent($("#smsBody").value);
$("#smsGo").href = "sms:" + n + (IOS ? "&" : "?") + "body=" + b;
}
function refill() {
if (!auto) return;
var dt = $("#smsDate").value;
$("#smsBody").value = dt ? smsText(dt, $("#smsMon").value.trim() || (pd(dt).getMonth() + 1) + "월") : "";
link();
}
$("#smsDate").addEventListener("change", function () { var dt = this.value; if (dt) $("#smsMon").value = (pd(dt).getMonth() + 1) + "월"; refill(); });
$("#smsMon").addEventListener("input", refill);
$("#smsBody").addEventListener("input", function () { auto = false; link(); });
$("#smsTo").addEventListener("input", function () { warn(""); link(); });
$("#smsPh").addEventListener("click", function (e) { var b = e.target.closest("[data-n]"); if (!b) return; $("#smsTo").value = fmt(b.dataset.n); link(); });
$("#smsClose").addEventListener("click", function () { dlg.close(); });
$("#smsGo").addEventListener("click", function (e) {
var n = num();
if (!/^01\d{8,9}$/.test(n)) { e.preventDefault(); warn("휴대폰 번호(010 등)를 넣어 주세요. 지역번호로는 문자를 보내지 않아요."); $("#smsTo").focus(); return; }
if (!$("#smsBody").value.trim()) { e.preventDefault(); warn("방문일을 골라 주세요."); return; }
});
$("#smsCopy").addEventListener("click", function () {
var t = $("#smsBody").value;
(navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { warn(""), I.toast("문구를 복사했어요."); }, function () { I.toast("복사하지 못했어요. 문구를 길게 눌러 복사해 주세요."); });
});

function open(id, after, fixed) {
var s = I.byId[id];
if (!s) return;
auto = true;
var nv = fixed ? { d: after, who: "" } : nextVisit(id, after);
$("#smsT").textContent = s.name + " · 방문연락";
var ps = mobiles(s.contact);
$("#smsTo").value = ps.length ? fmt(ps[0]) : "";
$("#smsPh").innerHTML = ps.length > 1 ? ps.map(function (n) { return '<button type="button" class="btn sm" data-n="' + n + '">' + esc(fmt(n)) + "</button>"; }).join("") : "";
var info;
if (nv) {
var d = pd(nv.d);
info = (fixed ? "방문일: <b>" : "캘린더의 다음 방문일: <b>") + (d.getMonth() + 1) + "월 " + d.getDate() + "일(" + WD[d.getDay()] + ")</b>" + (fixed ? " (보고 있는 일정 날짜)" : " · " + esc(nv.who));
$("#smsDate").value = nv.d;
$("#smsMon").value = (d.getMonth() + 1) + "월";
} else {
var a = pd(after);
info = "캘린더에서 " + (a.getMonth() + 1) + "월 " + a.getDate() + "일 이후 방문 일정을 찾지 못했어요. 방문일을 직접 골라 주세요.";
$("#smsDate").value = "";
$("#smsMon").value = "";
}
$("#smsInfo").innerHTML = info; warn("");
refill();
dlg.showModal();
}

/* 방문 카드·매장 창에 버튼(또는 문자 안 보내는 이유) 달기 */
function addBtns(root) {
[].slice.call(root.querySelectorAll(".acts")).forEach(function (a) {
var doc = a.querySelector("[data-doc]"), id = a.dataset.sid || (doc && doc.dataset.doc);
if (!id || a.querySelector("[data-sms],.smsno")) return;
var s = I.byId[id];
if (!s) return;
var w = why(s), el;
if (w) { el = document.createElement("span"); el.className = "smsno"; el.textContent = "방문연락 X · " + w; }
else { el = document.createElement("button"); el.className = "btn sm"; el.type = "button"; el.dataset.sms = id; el.textContent = "방문연락"; }
a.appendChild(el);
});
}
["#visits", "#sDlgB"].forEach(function (sel) {
var el = $(sel); if (!el) return;
addBtns(el);
new MutationObserver(function () { addBtns(el); }).observe(el, { childList: true, subtree: true });
});
document.addEventListener("click", function (e) {
var b = e.target.closest && e.target.closest("[data-sms]");
if (!b) return;
var inVisits = !!b.closest("#visits");
var sd = $("#sDlg"); if (sd && sd.open) sd.close();
open(b.dataset.sms, inVisits ? I.evDate : ymd(new Date()), inVisits);
});
})();
