/* 인스케어 현장용: 소독증명서·거래명세서 PDF를 매장 메일로 보내기 (한 곳씩 / 하루치 한꺼번에) */
(function () {
var I = window.INSC;
if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
var mk = $("#mkPdf");
if (!mk) return;

/* ── 서류 화면: 한 곳 보내기 ── */
var acts = mk.parentNode;
var lab = document.createElement("label");
lab.className = "f";
lab.innerHTML = '받는 메일 (여러 곳이면 쉼표로 구분)<input id="dMail" type="text" inputmode="email" autocomplete="off" placeholder="시트의 이메일 칸에서 자동으로 채워져요">';
acts.parentNode.insertBefore(lab, acts); var labF = document.createElement("label"); labF.className = "f"; labF.innerHTML = '보내는 사람 (고른 사람의 메일 주소로 나가요)<select id="dFrom"></select>'; acts.parentNode.insertBefore(labF, lab); function fillFrom() { var s = $("#dFrom"), cur = s.value || localStorage.getItem("insc_from") || I.person || ""; s.innerHTML = I.people.map(function (p) { return '<option value="' + esc(p.key) + '">' + esc(p.name) + "</option>"; }).join(""); if (cur) s.value = cur; } $("#dFrom").addEventListener("focus", fillFrom); $("#dFrom").addEventListener("change", function () { try { localStorage.setItem("insc_from", this.value); } catch (e) {} }); setTimeout(fillFrom, 3000); function fromKey() { fillFrom(); return $("#dFrom").value || I.person || ""; }
var btn = document.createElement("button");
btn.className = "btn pri";
btn.id = "sendMail";
btn.textContent = "메일로 보내기";
acts.appendChild(btn);
/* 보내기 칸과 미리보기를 서류 화면 위쪽으로 (매장 선택 바로 아래) */
(function () {
var df = $(".dform"), pick = df && df.querySelector(".pick"), pv = $("#pv"), grid = $(".dgrid");
if (!df || !pick || !pv || !grid) return;
var top = document.createElement("div"); top.className = "dtop";
[labF, lab, acts, $("#docMsg")].forEach(function (el) { if (el) top.appendChild(el); });
pick.parentNode.insertBefore(top, pick.nextSibling);
var st = document.createElement("style"); st.textContent = ".dtop{display:grid;gap:10px;padding:12px;border:2px solid var(--navy2);border-radius:10px;background:var(--card)}.dtop .acts{margin-top:0}.dform>.pv{position:static;margin:2px 0 6px}"; document.head.appendChild(st);
var mq = window.matchMedia("(max-width:900px)");
function place() { if (mq.matches) { if (pv.parentNode !== df) df.insertBefore(pv, top.nextSibling); } else if (pv.parentNode !== grid) grid.appendChild(pv); }
place(); if (mq.addEventListener) mq.addEventListener("change", place); else mq.addListener(place);
})();

var ERR = {
key: "접속 코드가 맞지 않아요.",
to: "받는 메일 주소를 확인해 주세요. (한 번에 3곳까지)",
unknown: "시트 이메일 칸(W열)에 없는 주소예요.",
pdf: "PDF가 너무 커요.",
alias: "보내는 사람 메일이 아직 인증되지 않았어요. 그 사람 메일함의 Gmail 확인 메일 링크를 먼저 눌러 주세요.", quota: "오늘 보낼 수 있는 메일 수를 다 썼어요.",
bad: "요청이 잘못됐어요. 새로고침 후 다시 시도해 주세요."
};
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
function mails(v) { return String(v || "").split(/[,;\s]+/).map(function (t) { return t.trim(); }).filter(Boolean); }
function okMail(t) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t); }

async function buildPdf(x, ps) {
await I.pdfLibs();
var st = $("#stage");
try {
st.innerHTML = ps.join("");
await document.fonts.ready;
await Promise.all([].slice.call(st.querySelectorAll("img")).map(function (i) { return i.decode().catch(function () {}); }));
var pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4", compress: true });
var els = [].slice.call(st.children);
for (var i = 0; i < els.length; i++) {
var cv = await window.html2canvas(els[i], { scale: 2, backgroundColor: "#fff", logging: false });
if (i) pdf.addPage();
pdf.addImage(cv.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297);
}
var kinds = [$("#kCert").checked ? "소독증명서" : "", $("#kTrade").checked ? "거래명세서" : ""].filter(Boolean).join(" ");
var st0 = I.byId[I.D.id];
var nm = (x.cert.official || x.trade.bizName || (st0 && st0.name) || "매장").replace(/[\\/:*?"<>|]/g, "");
var ym = x.d.getFullYear() + "년 " + I.pad(x.d.getMonth() + 1) + "월";
return { pdf: pdf, kinds: kinds, nm: nm, ym: ym, fn: ym + " " + kinds + " " + nm + ".pdf" };
} finally { st.innerHTML = ""; }
}

/* PDF 만드는 동안 화면이 저절로 꺼지지 않게 */
var wl = null; function lock(on) { try { if (on && !wl && navigator.wakeLock) navigator.wakeLock.request("screen").then(function (x) { wl = x; }).catch(function () {}); else if (!on && wl) { wl.release(); wl = null; } } catch (e) {} }
function sender() { var k = fromKey(), me = I.people.find(function (p) { return p.key === k; }); return (me && me.name) || ""; }

async function post(c, to, r, store) {
var who = sender();
var body = "안녕하세요, 인스케어입니다.\n\n" + r.nm + " " + r.ym + " " + r.kinds + "를 첨부해 보내드립니다.\n확인 부탁드립니다.\n\n감사합니다.\n" + I.SUPPLIER.name + (who ? " " + who : "");
var today = new Date().toLocaleDateString("sv-SE");
var payload = { key: c.key, to: to.join(","), subject: "[인스케어] " + r.ym + " " + r.kinds + " - " + r.nm,
body: body, filename: r.fn, pdf: r.pdf.output("datauristring").split(",")[1], store: store, sender: who, from: fromKey() };
/* 서비스워커 대기열로 보냄: 홈 버튼·화면 꺼짐·창 닫기에도 끝까지 발송 */
var jj = I.qSend ? await I.qSend(c.api, payload, store + " 메일", { k: "mail", d: today, n: store }) : await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) }).then(function (x) { return x.json().catch(function () { return { error: "bad" }; }); }); if (jj.ok && I.markDone) I.markDone("mail", today, store); return jj;
}

btn.addEventListener("click", async function () {
var msg = $("#docMsg");
if (!I.D) { msg.textContent = "먼저 매장을 골라 주세요."; return; }
if (!I.ONWEB) { msg.textContent = "메일 보내기는 kindman1000.github.io 주소의 현장용 페이지에서만 돼요."; return; }
var c = I.webCfg();
if (!c) { msg.textContent = "접속 코드가 설정되지 않았어요."; return; }
var to = mails($("#dMail").value);
if (!to.length || !to.every(okMail)) { msg.textContent = "받는 메일 주소를 확인해 주세요."; $("#dMail").focus(); return; }
var x = I.collect(), ps = I.pages(x);
if (!ps.length) { msg.textContent = "보낼 서류를 하나 이상 체크해 주세요."; return; }
btn.disabled = true; msg.textContent = "PDF를 만드는 중이에요… (잠시 화면을 켜 두세요)"; lock(true);
try {
var r = await buildPdf(x, ps);

lock(false); msg.textContent = "메일을 보내는 중이에요… (이제 앱을 나가거나 화면을 꺼도 끝까지 보내요)";
var st0 = I.byId[I.D.id];
var j = await post(c, to, r, (st0 && st0.name) || r.nm);
if (j.ok) { msg.textContent = "보냈어요: " + to.join(", "); if (I.toast) I.toast("메일을 보냈어요"); }
else { msg.textContent = ERR[j.error] || ("메일을 보내지 못했어요. " + (j.message || "다시 시도해 주세요.")); if (I.toast) I.toast("메일을 보내지 못했어요: " + msg.textContent); }
} catch (e) {
msg.textContent = "메일을 보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."; if (I.toast) I.toast(msg.textContent);
} finally { btn.disabled = false; lock(false); }
});

/* ── 방문 일정 화면: 하루치 한꺼번에 ── */
if (!I.startDoc || !I.dayEvents || !I.splitPieces || !I.matchPiece) return;
var css = document.createElement("style");
css.textContent = "#bDlg{width:min(720px,96vw)}#bList{display:grid;gap:8px;margin:10px 0}" +
".brow{display:grid;grid-template-columns:28px minmax(0,1fr);gap:4px 10px;align-items:start;border:1px solid var(--line);border-radius:10px;padding:10px 12px}" +
".brow input[type=checkbox]{width:22px;height:22px;margin-top:2px}.brow b{display:block}.brow .bm{grid-column:2}.brow .bs{grid-column:2;font-size:13px}" +
".brow .bs.ok{color:#1a7f37}.brow .bs.bad{color:var(--bad)}.bopts{display:flex;gap:14px;flex-wrap:wrap}.bopts label{display:flex;gap:6px;align-items:center;min-height:40px}.bopts input{width:20px;height:20px}";
document.head.appendChild(css);

var dlg = document.createElement("dialog");
dlg.id = "bDlg";
dlg.innerHTML = '<div class="dhead"><h3 id="bTitle">하루치 서류</h3><button class="btn sm" id="bClose">닫기</button></div>' +
'<div class="dbody"><p class="mute small" style="margin:0">체크한 매장마다 서류를 만들어요. 거래명세서는 시트에 사업자 정보가 있는 매장만 함께 만들어요. 받는 메일은 시트 이메일 칸(W열)에 적힌 주소로만 보낼 수 있어요.</p>' +
'<div class="bopts" style="margin-top:8px"><label><input type="checkbox" id="bCert" checked>소독증명서</label><label><input type="checkbox" id="bTrade" checked>거래명세서 (정보 있는 곳만)</label><label><input type="checkbox" id="bAll" checked>전체 선택</label></div>' +
'<div id="bList"></div><div id="bMsg" class="small"></div>' +
'<div class="acts"><button class="btn pri" id="bSend">선택한 곳 메일 보내기</button><button class="btn org" id="bSave">선택한 곳 PDF 저장</button></div></div>';
document.body.appendChild(dlg);
$("#bClose").addEventListener("click", function () { dlg.close(); }); /* 보내는 중에 닫아도 발송은 계속돼요 */
dlg.addEventListener("close", function () { if (busy && I.toast) I.toast("서류는 계속 보내고 있어요. 끝나면 알려 드릴게요"); });

var open = document.createElement("button");
open.className = "btn org sm";
open.id = "bOpen";
open.textContent = "소독증명서";
var bar = $("#v-today .bar");
if (bar) bar.appendChild(open);

var rows = [], busy = false;
/* 버튼에 그 날 소독증명서 발송 상태 표시 */
function certBadge() {
var d = dayStores(), ids = d ? d.list : [], tod = new Date().toLocaleDateString("sv-SE");
var dn = ids.filter(function (s) { try { return typeof docState === "function" && docState(s, I.evDate).mail; } catch (e) { return false; } }).length;
var st = !ids.length ? "" : dn >= ids.length ? "ok" : dn ? "part" : I.evDate <= tod ? "need" : "";
open.classList.toggle("certok", st === "ok"); open.classList.toggle("certneed", st === "need" || st === "part");
open.textContent = st === "ok" ? "소독증명서 · 완료 ✓" : st === "part" ? "소독증명서 · " + dn + "/" + ids.length + "곳 보냄" : st === "need" ? "소독증명서 · " + ids.length + "곳 미발송" : "소독증명서";
}
(function () { var c = document.createElement("style"); c.textContent = ".btn.certok{background:#1a7f37!important;border-color:#1a7f37!important;color:#fff!important;font-weight:700}.btn.certneed{background:#d93025!important;border-color:#d93025!important;color:#fff!important;font-weight:700}"; document.head.appendChild(c);
var v = $("#visits"); if (v) new MutationObserver(function () { try { certBadge(); } catch (e) {} }).observe(v, { childList: true });
document.addEventListener("visibilitychange", function () { if (!document.hidden) try { certBadge(); } catch (e) {} });
setTimeout(function () { try { certBadge(); } catch (e) {} }, 1500); })();

function dayStores() {
var p = I.people.find(function (x) { return x.key === I.person; });
if (!p) return null;
var seen = {}, out = [];
I.dayEvents(p, I.evDate).forEach(function (e) {
(I.docPieces ? I.docPieces(I.splitPieces(e.s)) : I.splitPieces(e.s)).forEach(function (piece) {
if (I.noDocs && I.noDocs(piece, I.evDate)) return; /* (신규) 말고 괄호 메모가 붙은 일정은 서류 작업 없음 */
var id = I.matchPiece(piece), s = id && I.byId[id];
if (s && !seen[id] && !(I.isSkip && I.isSkip(id))) { seen[id] = 1; out.push(s); }
});
});
return { p: p, list: out };
}

function certGaps(s) { var c = s.cert || {}, g = []; [["official", "상호(매장명으로 대신)"], ["code", "증명서 코드"], ["area", "면적"], ["address", "소재지(주소)"], ["mgrName", "관리자 성명"]].forEach(function (f) { if (!String(c[f[0]] || "").trim()) g.push(f[1]); }); if (!(c.chems || []).length) g.push("약품(기본값으로 대신)"); return g; } var bmc = document.createElement("style"); bmc.textContent = ".bmiss{display:block;font-size:13px;font-weight:700;color:var(--bad)}.brow.gap{border:2px solid var(--bad);background:#fff4f2}.brow.gap b{color:#111!important}.brow.gap .mute{color:#555!important}.brow.sent{border:2px solid #1a7f37!important;background:#e6f4ea!important}.brow.sent b{color:#111!important}.brow.sent .mute{color:#2d5a3a!important}.bsent{display:block;font-size:13px;font-weight:700;color:#1a7f37}.brow{position:relative}.brow .bhd{padding-right:92px}.brow .b1{position:absolute;top:12px;right:12px;background:var(--pri,#2b6cff)!important;color:#fff!important;border:0!important;font-weight:700;padding:8px 14px}.brow.sent .b1{background:#1a7f37!important}.bfix{margin-top:6px;background:#fff!important;border-color:var(--bad)!important;color:var(--bad)!important;font-weight:600}"; document.head.appendChild(bmc); function isSent(r) { if (r.sent) return true; try { return typeof docState === "function" && docState(r.s, I.evDate).mail; } catch (e) { return false; } } function render() {
$("#bList").innerHTML = rows.map(function (r, i) {
var m = r.s.email;
return '<div class="brow' + (certGaps(r.s).length ? ' gap' : '') + (isSent(r) ? ' sent' : '') + '"><input type="checkbox" data-i="' + i + '"' + (r.on ? " checked" : "") + ' aria-label="' + esc(r.s.name) + ' 선택">' +
'<button type="button" class="btn sm b1" data-send1="' + i + '">' + (isSent(r) ? '다시 보내기' : '보내기') + '</button>' + '<div class="bhd"><b>' + esc(r.s.name) + '</b>' + (isSent(r) ? '<span class="bsent">✓ 증명서 발송 완료</span>' : '') + '<span class="mute small">' + (r.s.trade.bizName ? "증명서 + 명세서" : "증명서만 (명세서 정보 없음)") + '</span>' + (function (g) { return g.length ? '<span class="bmiss">⚠ 증명서 빈칸: ' + esc(g.join(", ")) + '</span><button type="button" class="btn sm bfix" data-edit="' + esc(r.s.id) + '">✏ 매장 정보 채우기</button>' : ""; })(certGaps(r.s)) + '</div>' +
'<input class="bm" data-m="' + i + '" value="' + esc(m) + '" placeholder="이메일 없음 — 시트 W열에 적어 주세요" inputmode="email" autocomplete="off">' +
'<div class="bs ' + (r.cls || "") + '" id="bs' + i + '">' + esc(r.st || "") + '</div>' + (r.pv && r.pv.length ? '<div class="bpv">' + r.pv.map(function (h) { return '<div class="pvbox">' + h + '</div>'; }).join("") + '</div>' : '') + '</div>';
}).join("") || '<div class="empty">이 날 매장 정보와 연결된 일정이 없어요.</div>';
fitB();
}
/* 매장별 소독증명서 미리보기 */
var bpvCss = document.createElement("style"); bpvCss.textContent = ".brow .bpv{grid-column:2;margin-top:6px;display:flex;gap:8px;flex-wrap:wrap}.brow .bpv .pvbox{max-width:360px;flex:1 1 160px;box-shadow:0 1px 8px #0003}"; document.head.appendChild(bpvCss);
function certPv(s) { try { I.startDoc(s.id, I.evDate); $("#kCert").checked = true; /* 거래명세서 정보가 있는 매장은 명세서도 함께 (startDoc이 자동으로 체크) */ return I.pages(I.collect()).filter(Boolean); } catch (e) { return []; } }
function fitB() { [].forEach.call($("#bList").querySelectorAll(".bpv .pvbox"), function (b) { var a = b.firstElementChild; if (a && b.clientWidth) a.style.transform = "scale(" + (b.clientWidth / 794) + ")"; }); }
if (window.ResizeObserver) new ResizeObserver(fitB).observe($("#bList"));

$("#bList").addEventListener("change", function (e) {
var t = e.target;
if (t.dataset.i != null) rows[+t.dataset.i].on = t.checked;
if (t.dataset.m != null) rows[+t.dataset.m].s = Object.assign({}, rows[+t.dataset.m].s, { email: t.value.trim() });
});
$("#bAll").addEventListener("change", function (e) { rows.forEach(function (r) { r.on = e.target.checked; }); render(); });

open.addEventListener("click", function () {
var d = dayStores();
if (busy) { dlg.showModal(); return; } /* 보내는 중이면 진행 상황 그대로 다시 열기 */
if (!d) { if (I.toast) I.toast("먼저 이름을 골라 주세요."); return; }
rows = d.list.map(function (s) { return { s: s, on: true, st: "", cls: "", pv: certPv(s) }; });
var dt = I.evDate.split("-");
$("#bTitle").textContent = d.p.name + " · " + (+dt[1]) + "월 " + (+dt[2]) + "일 서류 (" + rows.length + "곳)";
var gapN = rows.filter(function (r) { return certGaps(r.s).length; }).length; $("#bMsg").innerHTML = gapN ? '<span class="bmiss">⚠ 소독증명서 정보가 부족한 매장 ' + gapN + '곳 (빨간 칸 확인)</span>' : ""; $("#bAll").checked = true;
render();
dlg.showModal(); fitB();
});

function setSt(i, t, cls) { rows[i].st = t; rows[i].cls = cls || ""; var el = $("#bs" + i); if (el) { el.textContent = t; el.className = "bs " + (cls || ""); } }

async function makeFor(r) {
I.startDoc(r.s.id, I.evDate);
$("#kCert").checked = $("#bCert").checked;
$("#kTrade").checked = $("#bTrade").checked && !!r.s.trade.bizName;
var x = I.collect(), ps = I.pages(x);
if (!ps.length) throw new Error("none");
return await buildPdf(x, ps);
}

async function run(mode, only) {
if (busy) return;
var msg = $("#bMsg");
if (!$("#bCert").checked && !$("#bTrade").checked) { msg.textContent = "서류 종류를 하나 이상 체크해 주세요."; return; }
var pick = only || rows.map(function (r, i) { return i; }).filter(function (i) { return rows[i].on; });
if (!pick.length) { msg.textContent = "매장을 하나 이상 체크해 주세요."; return; }
var c = null;
if (mode === "send") {
if (!I.ONWEB) { msg.textContent = "메일 보내기는 kindman1000.github.io 주소의 현장용 페이지에서만 돼요."; return; }
c = I.webCfg();
if (!c) { msg.textContent = "접속 코드가 설정되지 않았어요."; return; }
var bad = pick.filter(function (i) { var m = mails(rows[i].s.email); return !m.length || !m.every(okMail); });
if (bad.length) {
bad.forEach(function (i) { setSt(i, "받는 메일이 없거나 형식이 틀려요.", "bad"); });
msg.textContent = "메일 주소가 없는 곳 " + bad.length + "곳은 체크를 빼거나 주소를 넣어 주세요."; return;
}

}
busy = true;
[].forEach.call(dlg.querySelectorAll("button,input"), function (b) { b.disabled = true; }); $("#bClose").disabled = false;
var ok = 0, fail = 0, sends = []; lock(true);
for (var k = 0; k < pick.length; k++) {
var i = pick[k], r = rows[i];
msg.textContent = (k + 1) + " / " + pick.length + " 처리 중…";
try {
setSt(i, "PDF 만드는 중…");
var out = await makeFor(r);
if (mode === "send") {
setSt(i, "보내는 중… (앱을 나가거나 화면을 꺼도 계속 보내요)");
sends.push((function (i, r, out) { return post(c, mails(r.s.email), out, r.s.name).then(function (j) {
if (j.ok) { ok++; setSt(i, "보냈어요 ✓ " + out.fn, "ok"); r.on = false; r.sent = true; var bx = $("#bs" + i); if (bx && bx.parentNode) bx.parentNode.classList.add("sent"); var bb = $("#bList").querySelector('[data-send1="' + i + '"]'); if (bb) bb.textContent = "다시 보내기"; }
else { fail++; setSt(i, ERR[j.error] || ("실패: " + (j.message || "다시 시도해 주세요.")), "bad"); }
}, function () { fail++; setSt(i, "보내지 못했어요. 다시 시도해 주세요.", "bad"); }); })(i, r, out));
} else {
await I.saveBlob(out.fn, out.pdf.output("blob"));
ok++; setSt(i, "저장했어요 ✓ " + out.fn, "ok");
await sleep(400);
}
} catch (e) {
fail++;
var cd = e && e.code;
setSt(i, cd === "declined" ? "저장을 취소했어요." : "만들지 못했어요. 다시 시도해 주세요.", "bad");
}
}
if (sends.length) { lock(false); msg.textContent = "PDF를 다 만들었어요. 보내는 중… (이제 앱을 나가거나 화면을 꺼도 끝까지 보내요)"; await Promise.all(sends); }
lock(false); busy = false;
[].forEach.call(dlg.querySelectorAll("button,input"), function (b) { b.disabled = false; });
[].forEach.call(dlg.querySelectorAll("#bList input[type=checkbox]"), function (b) { b.checked = rows[+b.dataset.i].on; });
msg.textContent = "끝났어요: 성공 " + ok + "곳" + (fail ? ", 실패 " + fail + "곳 (빨간 글씨 확인)" : "") + ".";
if (I.toast && (ok || fail)) I.toast((mode === "send" ? ok + "곳에 메일을 보냈어요" : ok + "곳 PDF를 저장했어요") + (fail ? " · 실패 " + fail + "곳" : ""));
}
$("#bSend").addEventListener("click", function () { run("send"); });
$("#bList").addEventListener("click", function (e) { var b = e.target.closest("[data-send1]"); if (!b || busy) return; e.preventDefault(); e.stopPropagation(); run("send", [+b.dataset.send1]); });
$("#bSave").addEventListener("click", function () { run("save"); });
})();
