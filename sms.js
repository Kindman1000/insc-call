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
return "[인스케어 방역 일정 안내]\n\n" +
"안녕하십니까, 인스케어 담당자 입니다\n" +
d.getDate() + "일(" + WD[d.getDay()] + ")에 " + month + " 방역 방문 드리고자 합니다\n\n" +
"감사합니다";
}

/* (추가점검)·(클레임)이 붙은 일정은 추가점검 문구 */
function smsExtra(date) {
var d = pd(date);
return "[인스케어 방역 일정 안내]\n\n" +
"안녕하십니까, 인스케어 담당자 입니다\n" +
d.getDate() + "일(" + WD[d.getDay()] + ")에 추가점검차 방문 드리고자 합니다\n\n" +
"감사합니다";
}
function isExtraPiece(pc) { return (I.pieceNotes ? I.pieceNotes(pc) : []).some(function (x) { return /추가점검|클레임/.test(x.replace(/\s/g, "")); }); }
function extraFor(dt, id) { var p = (I.people || []).find(function (x) { return x.key === I.person; }); if (!p || !dt || !id) return false; var hit = false; I.dayEvents(p, dt).forEach(function (ev) { I.splitPieces(ev.s).forEach(function (pc) { if (I.matchPiece(pc) === id && isExtraPiece(pc)) hit = true; }); }); return hit; }

/* 휴대폰 번호(01로 시작)만 고르기. 02·031·0507 같은 번호는 뺌 */
function mobiles(c) {
var m = String(c || "").match(/01\d[\s-]*\d{3,4}[\s-]*\d{4}/g) || [];
var out = [];
m.forEach(function (x) { var n = x.replace(/\D/g, ""); if ((n.length === 10 || n.length === 11) && out.indexOf(n) < 0) out.push(n); });
return out;
}
/* 번호 앞에 붙은 설명 (예: "한사랑의집 010…, 재단 010…" → 한사랑의집 / 재단) */
function numLabel(c, n) {
var str = String(c || ""), re = /01\d[\s-]*\d{3,4}[\s-]*\d{4}/g, m, prev = 0;
while ((m = re.exec(str))) { if (m[0].replace(/\D/g, "") === n) { var ps = str.slice(prev, m.index).split(/[,\n\/;]|\d/).map(function (x) { return x.replace(/[:：()\[\]·\-]/g, " ").replace(/\s+/g, " ").trim(); }).filter(Boolean); return ps.length ? ps[ps.length - 1] : ""; } prev = m.index + m[0].length; }
return "";
}
/* 지역번호·대표번호 (휴대폰 아닌 번호) */
function lands(c) { var str = String(c || ""), re = /(0\d{1,3}|1[568]\d{2})[\s-)]*\d{3,4}(?:[\s-]*\d{4})?/g, m, out = []; while ((m = re.exec(str))) { var n = m[0].replace(/\D/g, ""); if (/^01/.test(n) || n.length < 8 || n.length > 12 || out.some(function (o) { return o.n === n; })) continue; var ps = str.slice(0, m.index).split(/[,\n\/;]|\d/).map(function (x) { return x.replace(/[:：()\[\]·\-]/g, " ").replace(/\s+/g, " ").trim(); }).filter(Boolean); out.push({ n: n, t: m[0].trim(), l: ps.length && !/\d$/.test(str.slice(0, m.index).trim()) ? ps[ps.length - 1] : "" }); } return out; }
function fmtL(c, n) { var l = numLabel(c, n); return (l ? l + " " : "") + fmt(n); }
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
".smsno{display:inline-flex;align-items:center;min-height:36px;padding:0 10px;border-radius:9px;border:1px dashed var(--line);font-size:13px;color:var(--mute)}.visit .smsno{color:#1d2b4f;border-color:#c9d0de}.visit .acts+.acts{margin-top:6px}.visit .acts>.btn{flex:1 1 0;justify-content:center}";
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
function warn(t) { $("#smsMsg").style.color = ""; $("#smsMsg").textContent = t; }
function num() { return $("#smsTo").value.replace(/\D/g, ""); }
function link() {
var n = num(), b = encodeURIComponent($("#smsBody").value);
$("#smsGo").href = "sms:" + n + (IOS ? "&" : "?") + "body=" + b;
}
function refill() {
if (!auto) return;
var dt = $("#smsDate").value;
$("#smsBody").value = dt ? (extraFor(dt, smsCur) ? smsExtra(dt) : smsText(dt, $("#smsMon").value.trim() || (pd(dt).getMonth() + 1) + "월")) : "";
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
if (!$("#smsBody").value.trim()) { e.preventDefault(); warn("방문일을 골라 주세요."); return; } markSent($("#smsDate").value); doneMark($("#smsDate").value, smsCur); warn(""); $("#smsMsg").style.color = "#1a7f37"; $("#smsMsg").textContent = "✓ 방문연락 완료로 표시했어요";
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
$("#smsT").textContent = s.name + " · 방문연락"; smsCur = id;
var ps = mobiles(s.contact);
$("#smsTo").value = ps.length ? fmt(ps[0]) : "";
$("#smsPh").innerHTML = ps.length > 1 ? ps.map(function (n) { return '<button type="button" class="btn sm" data-n="' + n + '">' + esc(fmtL(s.contact, n)) + "</button>"; }).join("") : "";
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
var smsCur = null;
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
["#sDlgB"].forEach(function (sel) {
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

/* ── 방문 일정 화면: 다음 일정 매장에 방문연락 한꺼번에 ── */
/* 다음 방문 일정이 있는 날: 내일부터 차례로 보며 연차·일정 없는 날(주말 포함)은 건너뜀. 31일 안에 없으면 다음 평일 */
/* 방문 일정으로 치는 조각: 매장 정보와 연결되는 것만 (크리스마스·휴무·매장 정보 없는 일정은 건너뜀) */
var OFF_RE = /연차|반차|휴가|휴무|휴일|공휴일|쉬는\s*날|크리스마스|성탄|신정|설날|설\s*연휴|구정|추석|명절|연휴|대체\s*휴|선거|현충일|광복절|개천절|한글날|삼일절|3\.1절|어린이날|석가|부처님|제헌절|생일|기념일/;
function isVisit(pc) { var t = String(pc || "").trim(); if (!t || /연차/.test(t)) return false; if (I.matchPiece) return !!I.matchPiece(t); return !OFF_RE.test(t); }
function nextWork(from) {
  var p = (I.people || []).find(function (x) { return x.key === I.person; }), d = pd(from);
  if (p && I.dayEvents) for (var k = 0; k < 31; k++) {
    d.setDate(d.getDate() + 1); var dt = ymd(d);
    var has = I.dayEvents(p, dt).some(function (ev) { return I.splitPieces(ev.s).some(isVisit); });
    if (has) return dt;
  }
  d = pd(from); do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6); return ymd(d);
}
var bc2 = document.createElement("style");
bc2.textContent = "#smsBDlg{width:min(640px,96vw)}#smsBDlg .dbody{display:grid;gap:12px}#smsBDlg textarea{min-height:130px;resize:vertical;line-height:1.5}.srow{border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:grid;gap:6px}.srow b{font-size:15px}.srow .acts{margin-top:0}.srow select{width:auto}.sbns{display:grid;gap:4px}.sbn{display:flex;gap:8px;align-items:center;font-size:15px;cursor:pointer}.sbn input{width:20px;height:20px;margin:0;flex:none}.srow a.off{opacity:.45}.srow.done{background:#e6f4ea;border-color:#1a7f37;color:#111}.srow.done b{color:#111}.srow .sst{font-weight:700}.smsok{grid-column:2;font-size:13px;font-weight:700;color:#1a7f37}.srow .sst{font-size:13px;color:#1a7f37}.sbck{display:flex;gap:8px;align-items:center;cursor:pointer}.sbck input{width:22px;height:22px;margin:0;flex:none}.srow .sbfix{background:#fff!important;border-color:#d93025!important;color:#d93025!important}#sbAll{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}";
document.head.appendChild(bc2);
var bd = document.createElement("dialog");
bd.id = "smsBDlg";
bd.innerHTML = '<div class="dhead"><h3 id="sbT">방문연락</h3><button class="btn sm" id="sbClose">닫기</button></div>' +
'<div class="dbody"><div class="f2"><label class="f">방문일 (다음 일정)<input id="sbDate" type="date"></label><label class="f">방역 월<input id="sbMon" placeholder="예: 1월"></label></div>' +
'<label class="f">보낼 문구<textarea id="sbBody"></textarea></label>' + '<label class="f" id="sbExW" hidden>추가점검·클레임 매장 문구<textarea id="sbBodyEx"></textarea></label>' +
'<p class="mute small" style="margin:0">"한번에 보내기"를 누르면 체크한 매장 번호가 모두 들어간 문자 앱이 열려요. 번호와 내용을 확인하고 전송을 눌러 주세요. 한 곳만 보내려면 매장 옆 "문자 보내기"를 누르세요.</p>' + '<div id="sbAll"><label class="sbck"><input type="checkbox" id="sbCkAll" checked>전체 선택</label><a class="btn org" id="sbSend">한번에 보내기</a><a class="btn" style="background:#ff1493;border-color:#ff1493;color:#fff;font-weight:700" id="sbSendEx" hidden>추가점검 한번에</a></div>' +
'<div id="sbList"></div></div>';
document.body.appendChild(bd);
var sbAuto = true, sbAutoEx = true, sbEx = {}, sbRows = [], sbDone = {}, sbOff = {}, sbNOff = {};
$("#sbClose").addEventListener("click", function () { bd.close(); });
function bodyOf(r) { return (r && sbEx[r.dataset.id]) ? $("#sbBodyEx").value : $("#sbBody").value; }
function sbHref(n, r) { return "sms:" + n + (IOS ? "&" : "?") + "body=" + encodeURIComponent(bodyOf(r)); }
function rowNums(r) { var a = r.querySelector("a[data-sb]"); if (!a) return []; var ns = r.querySelectorAll("input[data-n]"); return ns.length ? [].filter.call(ns, function (x) { return x.checked; }).map(function (x) { return x.dataset.n; }) : [a.dataset.sb]; }
function multiHref(n, body) { return n.length ? (IOS ? "sms:/open?addresses=" + n.join(",") + "&body=" : "sms:" + n.join(",") + "?body=") + encodeURIComponent(body == null ? $("#sbBody").value : body) : "#"; }
function sbNums(ex) { var o = []; [].forEach.call($("#sbList").querySelectorAll(".srow"), function (r) { var c = r.querySelector("input[data-ck]"); if (!c || !c.checked || !!sbEx[r.dataset.id] !== !!ex) return; o = o.concat(rowNums(r)); }); return o; } function sbSendUpd() { var cs = $("#sbList").querySelectorAll("input[data-ck]"), on = [].filter.call(cs, function (c) { return c.checked; }).length; $("#sbCkAll").checked = cs.length > 0 && on === cs.length;
[false, true].forEach(function (ex) { var n = sbNums(ex), btn = ex ? $("#sbSendEx") : $("#sbSend"), pl = [].filter.call(cs, function (c) { var r = c.closest(".srow"); return c.checked && !!sbEx[r.dataset.id] === ex && rowNums(r).length; }).length; btn.textContent = (ex ? "추가점검 한번에 (" : "한번에 보내기 (") + pl + "곳" + (n.length > pl ? " · 번호 " + n.length + "개" : "") + ")"; btn.href = multiHref(n, ex ? $("#sbBodyEx").value : $("#sbBody").value); });
var anyEx = Object.keys(sbEx).length > 0; $("#sbSendEx").hidden = !anyEx; $("#sbExW").hidden = !anyEx; }
function sbLinks() { sbSendUpd(); [].forEach.call($("#sbList").querySelectorAll("a[data-sb]"), function (a) { var r = a.closest(".srow"), n = rowNums(r); a.href = n.length > 1 ? multiHref(n, bodyOf(r)) : n.length ? sbHref(n[0], r) : "#"; a.classList.toggle("off", !n.length); }); }
function sbFill() { var dt = $("#sbDate").value; if (sbAuto) { $("#sbBody").value = dt ? smsText(dt, $("#sbMon").value.trim() || (pd(dt).getMonth() + 1) + "월") : ""; } if (sbAutoEx) $("#sbBodyEx").value = dt ? smsExtra(dt) : ""; sbLinks(); }
function sbList() {
var p = (I.people || []).find(function (x) { return x.key === I.person; }), dt = $("#sbDate").value, seen = {};
sbRows = []; sbEx = {};
if (p && dt) I.dayEvents(p, dt).forEach(function (ev) { I.splitPieces(ev.s).forEach(function (pc) { var id = I.matchPiece(pc), s = id && I.byId[id]; if (s && isExtraPiece(pc)) sbEx[id] = 1; if (s && !seen[id]) { seen[id] = 1; sbRows.push(s); } }); });
var d = dt ? pd(dt) : null;
$("#sbT").textContent = (p ? p.name + " · " : "") + (d ? (d.getMonth() + 1) + "월 " + d.getDate() + "일(" + WD[d.getDay()] + ") " : "") + "방문연락 (" + sbRows.length + "곳)";
var okN = 0;
$("#sbList").innerHTML = sbRows.map(function (s) {
var w = why(s), ps = mobiles(s.contact);
var fix = '<button type="button" class="btn sm sbfix" data-fix="' + esc(s.id) + '">번호 수정</button>';
if (w === "지역번호만" && lands(s.contact).length) { var dn0 = doneAt(dt, s.id); return '<div class="srow' + (dn0 ? ' done' : '') + '" data-id="' + esc(s.id) + '"><b>' + esc(s.name) + '</b><span class="smsno" style="color:#0b6bcb">지역번호만 · 전화로 연락</span><div class="acts">' + lands(s.contact).map(function (o) { return '<a class="btn pri sm sbcall" href="tel:' + o.n + '" data-call="1"><span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#fff;margin-right:6px;vertical-align:middle"><svg width="14" height="14" viewBox="0 0 24 24" fill="#d93025" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg></span>' + esc((o.l ? o.l + " " : "") + o.t) + '</a>'; }).join("") + fix + '</div><div class="sst">' + (dn0 ? "✓ 방문연락 완료 · " + dn0 : "") + '</div></div>'; }
if (w) return '<div class="srow" data-id="' + esc(s.id) + '"><b>' + esc(s.name) + '</b><span class="smsno">방문연락 X · ' + esc(w) + '</span><div class="acts">' + fix + '</div></div>';
okN++;
var num = ps.length > 1 ? '<div class="sbns">' + ps.map(function (n) { return '<label class="sbn"><input type="checkbox" data-n="' + n + '"' + (sbNOff[s.id + "|" + n] ? '' : ' checked') + ' aria-label="' + esc(s.name) + ' ' + esc(fmt(n)) + '">' + esc(fmtL(s.contact, n)) + '</label>'; }).join("") + '</div>' : '<span>' + esc(fmtL(s.contact, ps[0])) + '</span>';
var dn = doneAt(dt, s.id);
return '<div class="srow' + (dn ? ' done' : '') + '" data-id="' + esc(s.id) + '"><label class="sbck"><input type="checkbox" data-ck' + ((sbOff[s.id] != null ? sbOff[s.id] : !!dn) ? '' : ' checked') + ' aria-label="' + esc(s.name) + ' 선택"><b>' + esc(s.name) + '</b>' + (sbEx[s.id] ? '<span class="tag pn" style="margin-left:6px">추가점검 문구</span>' : '') + '</label><div class="acts">' + num + '<a class="btn org sm" data-sb="' + ps[0] + '">문자 보내기</a>' + fix + '</div><div class="sst">' + (dn ? "✓ 방문연락 완료 · " + dn : "") + '</div></div>';
}).join("") || '<div class="empty">' + (p ? "이 날 매장 정보와 연결된 일정이 없어요. 위에서 날짜를 바꿔 보세요." : "먼저 방문 일정 화면에서 이름을 골라 주세요.") + '</div>';
sbLinks();
}
$("#sbDate").addEventListener("change", function () { var dt = this.value; if (dt) $("#sbMon").value = (pd(dt).getMonth() + 1) + "월"; sbFill(); sbList(); });
$("#sbMon").addEventListener("input", sbFill);
$("#sbBody").addEventListener("input", function () { sbAuto = false; sbLinks(); });
$("#sbBodyEx").addEventListener("input", function () { sbAutoEx = false; sbLinks(); });
$("#sbList").addEventListener("change", function (e) { var t = e.target; if (t.dataset.n != null) { var r = t.closest(".srow"); sbNOff[r.dataset.id + "|" + t.dataset.n] = !t.checked; } if (t.tagName === "SELECT" || t.dataset.ck != null || t.dataset.n != null) sbLinks(); }); $("#sbCkAll").addEventListener("change", function () { var v = this.checked; [].forEach.call($("#sbList").querySelectorAll("input[data-ck]"), function (c) { c.checked = v; }); sbLinks(); }); $("#sbSend").addEventListener("click", function (e) { if (!$("#sbBody").value.trim()) { e.preventDefault(); I.toast && I.toast("방문일을 골라 주세요."); return; } if (!sbNums(false).length) { e.preventDefault(); I.toast && I.toast("보낼 매장을 골라 주세요."); return; } markSent($("#sbDate").value); [].forEach.call($("#sbList").querySelectorAll(".srow"), function (r) { var c = r.querySelector("input[data-ck]"); if (c && c.checked && !sbEx[r.dataset.id] && rowNums(r).length) { doneMark($("#sbDate").value, r.dataset.id); r.classList.add("done"); r.querySelector(".sst").textContent = "✓ 방문연락 완료 · " + doneAt($("#sbDate").value, r.dataset.id); } }); });
$("#sbSendEx").addEventListener("click", function (e) { if (!$("#sbBodyEx").value.trim()) { e.preventDefault(); I.toast && I.toast("방문일을 골라 주세요."); return; } if (!sbNums(true).length) { e.preventDefault(); I.toast && I.toast("보낼 매장을 골라 주세요."); return; } markSent($("#sbDate").value); [].forEach.call($("#sbList").querySelectorAll(".srow"), function (r) { var c = r.querySelector("input[data-ck]"); if (c && c.checked && sbEx[r.dataset.id] && rowNums(r).length) { doneMark($("#sbDate").value, r.dataset.id); r.classList.add("done"); r.querySelector(".sst").textContent = "✓ 방문연락 완료 · " + doneAt($("#sbDate").value, r.dataset.id); } }); });
$("#sbList").addEventListener("click", function (e) {
var cl = e.target.closest("a[data-call]"); if (cl) { var rr = cl.closest(".srow"), dd = $("#sbDate").value; doneMark(dd, rr.dataset.id); rr.classList.add("done"); rr.querySelector(".sst").textContent = "✓ 방문연락 완료 · " + doneAt(dd, rr.dataset.id); return; }
var a = e.target.closest("a[data-sb]"); if (!a) return;
if (a.classList.contains("off")) { e.preventDefault(); I.toast && I.toast("보낼 번호를 하나 이상 체크해 주세요."); return; }
if (!$("#sbBody").value.trim()) { e.preventDefault(); I.toast && I.toast("방문일을 골라 주세요."); return; }
markSent($("#sbDate").value); var r = a.closest(".srow"); doneMark($("#sbDate").value, r.dataset.id); r.classList.add("done"); r.querySelector(".sst").textContent = "✓ 방문연락 완료 · " + doneAt($("#sbDate").value, r.dataset.id);
});
/* 번호 수정: 시트 '연락처' 칸을 바로 고침 */
$("#sbList").addEventListener("change", function (e) { var c = e.target; if (c.dataset && c.dataset.ck != null) { var r = c.closest(".srow"); if (r) sbOff[r.dataset.id] = !c.checked; } });
$("#sbList").addEventListener("click", async function (e) {
var b = e.target.closest("[data-fix]"); if (!b) return;
var s = I.byId[b.dataset.fix]; if (!s) return;
var nv = prompt(s.name + " 연락처를 고쳐 주세요.\n(시트 '연락처' 칸 전체예요. 휴대폰 번호가 여러 개면 쉼표로 구분)", s.contact || "");
if (nv == null) return; nv = nv.trim(); if (nv === String(s.contact || "").trim()) return;
var c = I.webCfg && I.webCfg();
if (!I.ONWEB || !c) { I.toast && I.toast("번호 수정은 kindman1000.github.io 현장용 페이지에서 돼요."); return; }
b.disabled = true; b.textContent = "저장 중…";
try {
var me = (I.people || []).find(function (p) { return p.key === I.person; });
var res = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: c.key, action: "store", id: s.id, name: s.name, changes: { 3: { old: s.contact || "", val: nv } }, sender: (me && me.name) || "" }) });
var j = await res.json().catch(function () { return { error: "bad" }; });
if (!j.ok) throw { msg: j.error === "conflict" ? "그 사이에 다른 사람이 연락처를 고쳤어요. 새로고침한 뒤 다시 해 주세요." : j.error === "key" ? "접속 코드가 맞지 않아요." : (j.message || "저장하지 못했어요. 다시 시도해 주세요.") };
s.contact = nv; sbList(); I.toast && I.toast(s.name + " 연락처를 고쳤어요");
if (I.refresh) I.refresh();
} catch (er) { b.disabled = false; b.textContent = "번호 수정"; I.toast && I.toast((er && er.msg) || "인터넷 연결을 확인하고 다시 시도해 주세요."); }
});
var sbBtn = document.createElement("button");
sbBtn.className = "btn org sm"; sbBtn.id = "sbOpen"; sbBtn.type = "button"; sbBtn.textContent = "방문연락";
var sbBar = $("#v-today .bar"), bO2 = $("#bOpen");
if (bO2 && bO2.parentNode) bO2.parentNode.insertBefore(sbBtn, bO2.nextSibling); else if (sbBar) sbBar.appendChild(sbBtn);
/* 방문연락 완료 기록 (매장·방문일별, 이 기기에 저장) */
var DK = "insc_smsDone"; function dGet() { try { return JSON.parse(localStorage.getItem(DK) || "[]"); } catch (e) { return []; } }
function doneAt(dt, id) { var k = dt + "|" + id + "|", x = dGet().filter(function (v) { return v.indexOf(k) === 0; }).pop(); return x ? x.slice(k.length) : ""; }
function doneMark(dt, id) { if (!dt || !id) return; var lim = ymd(new Date(Date.now() - 60 * 864e5)), now = new Date(), t = (now.getMonth() + 1) + "/" + now.getDate() + " " + String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0"), l = dGet().filter(function (v) { return v.slice(0, 10) >= lim && v.indexOf(dt + "|" + id + "|") !== 0; }); l.push(dt + "|" + id + "|" + t); try { localStorage.setItem(DK, JSON.stringify(l)); } catch (e) {} cardDeco(); try { badge(); } catch (e) {} }
function cardDeco() { var v = $("#visits"); if (!v || !I.evDate) return; [].forEach.call(v.querySelectorAll(".visit"), function (c) { var a = c.querySelector(".acts[data-sid]"), h = c.querySelector("h3"); if (!a || !h) return; var t = doneAt(I.evDate, a.dataset.sid), el = c.querySelector(".smsok"); if (!t) { if (el) el.remove(); return; } if (!el) { el = document.createElement("div"); el.className = "smsok"; h.parentNode.insertBefore(el, h.nextSibling); } el.textContent = "✓ 방문연락 완료 · " + t; }); }
(function () { var v = $("#visits"); if (v) { cardDeco(); new MutationObserver(function (m) { if (m.some(function (x) { return [].some.call(x.addedNodes, function (n) { return n.classList && n.classList.contains("visit"); }); })) cardDeco(); }).observe(v, { childList: true }); } })();
/* 다음 일정 방문연락을 아직 안 돌렸으면 버튼에 표시 (그 날짜에 한 곳이라도 보내면 꺼짐) */ var SK = "insc_smsSent"; function sentGet() { try { return JSON.parse(localStorage.getItem(SK) || "[]"); } catch (e) { return []; } } function markSent(dt) { if (!dt) return; var k = (I.person || "") + "|" + dt, lim = ymd(new Date(Date.now() - 60 * 864e5)), l = sentGet().filter(function (x) { return x.slice(-10) >= lim; }); if (l.indexOf(k) < 0) l.push(k); try { localStorage.setItem(SK, JSON.stringify(l)); } catch (e) {} badge(); } function badge() { var dt = nextWork(ymd(new Date())), p = (I.people || []).find(function (x) { return x.key === I.person; }), ids = []; if (p) { var seen = {}; I.dayEvents(p, dt).forEach(function (ev) { I.splitPieces(ev.s).forEach(function (pc) { var id = I.matchPiece(pc), s = id && I.byId[id]; if (s && !seen[id]) { seen[id] = 1; if ((!why(s) || (why(s) === "지역번호만" && lands(s.contact).length)) && !(I.isSkip && I.isSkip(id, dt))) ids.push(id); } }); }); } var d = pd(dt), md = (d.getMonth() + 1) + "/" + d.getDate(), dn = ids.filter(function (id) { return doneAt(dt, id); }).length, old = sentGet().indexOf(I.person + "|" + dt) >= 0, st = !ids.length ? "" : dn >= ids.length || (!dn && old) ? "ok" : dn ? "part" : "need"; sbBtn.classList.toggle("smsneed", st === "need" || st === "part"); sbBtn.classList.toggle("smsok", st === "ok"); smsReport(dt, !ids.length || st === "ok"); sbBtn.textContent = st === "ok" ? "방문연락 · " + md + " 완료 ✓" : st === "part" ? "방문연락 · " + md + " " + dn + "/" + ids.length + "곳 보냄" : st === "need" ? "방문연락 · " + md + " 안 보냄" : "방문연락"; } /* 오후 5시 알림용: 다음 일정 방문연락을 다 보냈는지 서버에 알림 (바뀔 때만) */ function smsReport(dt, done) { try { var k = (I.person || "") + "|" + dt + "|" + (done ? 1 : 0), RK = "insc_smsRep"; if (!I.person || localStorage.getItem(RK) === k) return; var c = I.webCfg && I.webCfg(); if (!c || !c.api || !I.ONWEB) return; fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ key: c.key, action: "smsState", person: I.person, date: dt, done: done }) }).then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) try { localStorage.setItem(RK, k); } catch (e) {} }).catch(function () {}); } catch (e) {} } var bc3 = document.createElement("style"); bc3.textContent = ".btn.smsneed{background:#d93025!important;border-color:#d93025!important;color:#fff!important;font-weight:700}.btn.smsok{background:#1a7f37!important;border-color:#1a7f37!important;color:#fff!important;font-weight:700}"; document.head.appendChild(bc3); var vis = $("#visits"); if (vis) new MutationObserver(function () { try { badge(); } catch (e) {} }).observe(vis, { childList: true }); document.addEventListener("visibilitychange", function () { if (!document.hidden) try { badge(); } catch (e) {} }); setTimeout(function () { try { badge(); } catch (e) {} }, 1500); sbBtn.addEventListener("click", function () {
var dt = nextWork(ymd(new Date()));
sbAuto = true; sbAutoEx = true; $("#sbDate").value = dt; $("#sbMon").value = (pd(dt).getMonth() + 1) + "월";
sbDone = {}; sbOff = {}; sbNOff = {}; sbFill(); sbList(); bd.showModal();
});
})();
