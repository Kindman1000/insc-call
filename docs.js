/* 인스케어 현장용: 방문 카드 맨 밑 '이달 서류' — 그 달에 보낸 소독증명서와 올린 서비스리포트 사진 미리보기 */
(function () {
var I = window.INSC;
if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

var CLOUD = '<svg class="cldi" viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-4px;margin-right:5px"><path fill="#4a8af4" d="M6.5 19a4.5 4.5 0 0 1-.5-8.97A6 6 0 0 1 17.6 8.6 5 5 0 0 1 18 19z"/><path fill="#fff" d="M8 13.2h3.2l1 1.1H16v3.2H8z"/></svg>';
var css = document.createElement("style");
css.textContent = ".mdbtn{display:block;width:100%;margin-top:10px;min-height:42px;font-weight:700;background:#fff!important;border:1.5px dashed #1d2b4f!important;color:#1d2b4f!important;justify-content:center}" +
"#mdDlg{width:min(720px,96vw)}#mdDlg .mdnav{display:flex;align-items:center;gap:8px;margin-bottom:6px}#mdDlg .mdnav b{flex:1;text-align:center;font-size:16px}" +
"#mdDlg h4{margin:14px 0 6px;font-size:15px}#mdDlg .mdg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}" +
"#mdDlg .mdc{display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff;color:#111;text-decoration:none;cursor:pointer;padding:0;text-align:left;font:inherit}" +
"#mdDlg .mdc img{width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;display:block;background:#e9ecf2}#mdDlg .mdc span{display:block;padding:4px 6px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
".cldi{width:18px;height:18px;vertical-align:-4px;margin-right:5px}.tdrv{position:absolute;top:52px;right:0;z-index:4}#tDrive{box-sizing:border-box;height:40px;min-height:40px;padding:0 12px;border-radius:10px;font-size:15px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;gap:6px}#tDrive .cldi{width:20px;height:20px;margin:0;vertical-align:0}.tdrv .mdmenu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;background:#fff;border:1px solid var(--line);border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25);min-width:190px;overflow:hidden}.tdrv .mdmenu a{display:block;padding:12px 14px;color:#111;text-decoration:none;font-weight:700;font-size:15px;border-bottom:1px solid var(--line)}.tdrv .mdmenu a:last-child{border-bottom:0}.tdrv .mdmenu[hidden]{display:none}" +
"#mdDlg .dhead .mddrv{position:relative;margin-left:auto;margin-right:8px}#mdDlg .mdmenu{position:absolute;right:0;top:calc(100% + 6px);z-index:5;background:#fff;border:1px solid var(--line);border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25);min-width:190px;overflow:hidden}#mdDlg .mdmenu a{display:block;padding:12px 14px;color:#111;text-decoration:none;font-weight:700;font-size:15px;border-bottom:1px solid var(--line)}#mdDlg .mdmenu a:last-child{border-bottom:0}#mdDlg .mdmenu[hidden]{display:none}" +
"#mdDlg .mdw{position:relative}#mdDlg .mddel{position:absolute;top:6px;right:6px;z-index:2;background:#d93025;color:#fff;border:0;border-radius:6px;padding:5px 9px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}#mdDlg .mddel:disabled{opacity:.5}#mdDlg .mdmv{position:absolute;top:6px;left:6px;z-index:2;background:#1d2b4f;color:#fff;border:0;border-radius:6px;padding:5px 9px;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}#mvDlg{width:min(420px,92vw)}#mvDlg .mvl{display:grid;gap:8px}#mvDlg .mvl button{text-align:left;min-height:46px;font-weight:700}" +
"#mdDlg .mdc .nopv{display:flex;align-items:center;justify-content:center;aspect-ratio:3/4;font-size:13px;color:#555;background:#eef0f4}";
document.head.appendChild(css);

var dlg = document.createElement("dialog");
dlg.id = "mdDlg";
dlg.innerHTML = '<div class="dhead"><h3 id="mdT">이달 서류</h3><div class="mddrv"><button class="btn sm" id="mdDrive" type="button" aria-haspopup="true">' + CLOUD + '드라이브</button><div class="mdmenu" id="mdMenu" hidden><a data-kind="cert" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/1FtvH4fIvOad4EjzwdYvOekAEtpumL7Wg">📄 소독증명서 폴더</a><a data-kind="rep" target="_blank" rel="noopener" href="https://drive.google.com/drive/folders/1DbV0xv2OxDLEc1-azlNb5T8ZjtObXhQ-">📷 서비스리포트 폴더</a><a data-acct="1" href="#">⚙️ 드라이브 계정 바꾸기</a></div></div><button class="btn sm" id="mdClose" type="button">닫기</button></div>' +
'<div class="dbody"><div class="mdnav"><button class="btn sm" id="mdPrev" type="button" aria-label="이전 달">‹</button><b id="mdYm"></b><button class="btn sm" id="mdNext" type="button" aria-label="다음 달">›</button></div><div id="mdBody"></div></div>';
document.body.appendChild(dlg);
$("#mdClose").addEventListener("click", function () { dlg.close(); });
$("#mdDrive").addEventListener("click", function (e) { e.stopPropagation(); $("#mdMenu").hidden = !$("#mdMenu").hidden; });
dlg.addEventListener("click", function (e) { if (!e.target.closest(".mddrv")) $("#mdMenu").hidden = true; });
/* 드라이브 폴더를 앱 안에서 바로 보기 (드라이브 앱·계정 선택 창 없이) */
var fd = document.createElement("dialog"); fd.id = "fdDlg";
fd.innerHTML = '<div class="dhead"><h3 id="fdT">드라이브</h3><button class="btn sm" id="fdClose" type="button">닫기</button></div><div class="dbody"><div class="fdnav"><button class="btn sm" id="fdUp" type="button">‹ 위로</button><b id="fdPath"></b></div><div id="fdBody"></div></div>';
document.body.appendChild(fd);
var fdc = document.createElement("style");
fdc.textContent = "#fdDlg #fdUp[hidden]{display:none}#fdDlg{width:min(720px,96vw)}#fdDlg .fdnav{display:flex;align-items:center;gap:8px;margin-bottom:10px}#fdDlg .fdnav b{flex:1;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fdDlg .fdf{display:grid;gap:8px;margin-bottom:12px}#fdDlg .fdf button{text-align:left;min-height:46px;font-weight:700;font-size:15px}#fdDlg .fdg{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}#fdDlg .fdc{display:block;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff;color:#111;text-decoration:none;cursor:pointer;padding:0;text-align:left;font:inherit}#fdDlg .fdc img{width:100%;aspect-ratio:3/4;object-fit:cover;object-position:top;display:block;background:#e9ecf2}#fdDlg .fdc .nopv{display:flex;align-items:center;justify-content:center;aspect-ratio:3/4;font-size:28px;background:#eef0f4}#fdDlg .fdc span{display:block;padding:4px 6px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#fdDlg .fdl button{min-height:42px;font-weight:600;white-space:normal;word-break:keep-all}";
document.head.appendChild(fdc);
$("#fdClose").addEventListener("click", function () { fd.close(); });
var fdKind = "", fdCur = null;
function fsort(a, b) { var na = parseInt(a.name, 10), nb = parseInt(b.name, 10); if (!isNaN(na) && !isNaN(nb) && na !== nb) return nb - na; return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }
async function fdLoad(id) {
  var box = $("#fdBody"); box.innerHTML = '<div class="mute small">불러오는 중…</div>'; $("#fdUp").hidden = true;
  try {
    var j = await api({ action: "listFolder", kind: fdKind, id: id || "" });
    fdCur = j; $("#fdPath").textContent = j.name || ""; $("#fdUp").hidden = !!j.root;
    var fo = (j.folders || []).slice().sort(fsort), fi = (j.files || []).slice().sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
    var im = fi.filter(function (f) { return /^image\//.test(f.mime); }), dc = fi.filter(function (f) { return !/^image\//.test(f.mime); });
    /* 파일 이름 앞의 "2026년 12월 소독증명서 " 같은 공통 부분은 빼고 매장 이름만 크게 */
    function short(n) { return String(n).replace(/\.pdf$/i, "").replace(/^\d{4}년\s*\d{1,2}월\s*/, "").replace(/^소독증명서\s*/, "") || n; }
    box.innerHTML = (fo.length ? '<div class="fdf">' + fo.map(function (f) { return '<button type="button" class="btn" data-fo="' + esc(f.id) + '">📁 ' + esc(f.name) + '</button>'; }).join("") + '</div>' : "") +
      (dc.length ? '<div class="fdf fdl">' + dc.map(function (f) {
        return '<button type="button" class="btn" data-fpdf="' + esc(f.id) + '" data-n="' + esc(f.name) + '">📄 <span>' + esc(short(f.name)) + '</span></button>';
      }).join("") + '</div>' : "") +
      (im.length ? '<div class="fdg">' + im.map(function (f) {
        return '<a class="fdc" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view"><img loading="lazy" alt="" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w400"><span>' + esc(f.name) + '</span></a>';
      }).join("") + '</div>' : "") || '<div class="mute small">비어 있어요.</div>';
  } catch (er) { box.innerHTML = '<div class="mute small" style="color:var(--bad)">' + esc((er && er.msg) || "불러오지 못했어요.") + '</div>'; }
}
$("#fdUp").addEventListener("click", function () { if (fdCur && fdCur.parent) fdLoad(fdCur.parent); });
$("#fdBody").addEventListener("click", async function (e) {
  var f = e.target.closest("[data-fo]"); if (f) { fdLoad(f.dataset.fo); return; }
  var b = e.target.closest("[data-fpdf]"); if (!b || b.disabled) return;
  var w = window.open("", "_blank"); b.disabled = true; var sp = b.querySelector("span"), old = sp.textContent; sp.textContent = "여는 중…";
  try {
    var j = await api({ action: "certPdf", id: b.dataset.fpdf });
    var bin = atob(j.pdf), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var blob = new Blob([arr], { type: "application/pdf" }), url = URL.createObjectURL(blob);
    if (w) w.location.href = url; else if (I.saveBlob) I.saveBlob(j.name || b.dataset.n, blob);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  } catch (er) { if (w) w.close(); I.toast && I.toast((er && er.msg) || "파일을 열지 못했어요."); }
  b.disabled = false; sp.textContent = old;
});
/* 드라이브 버튼: 웹 드라이브(크롬)로 열기.
   ?authuser=이메일 → 구글이 그 계정으로 바로 열어 줌(계정 선택 창 없음). 이메일은 폰마다 처음 한 번 입력해 저장. */
var GKEY = "insc_gacct";
var ga = document.createElement("dialog"); ga.id = "gaDlg";
ga.innerHTML = '<div class="dhead"><h3>드라이브 계정</h3><button class="btn sm" id="gaX" type="button">닫기</button></div><div class="dbody"><p class="small" style="margin:0 0 8px">드라이브를 볼 <b>구글 계정 이메일</b>을 한 번만 넣어 주세요. 다음부터는 계정 선택 없이 바로 열려요.</p><input id="gaIn" type="email" inputmode="email" autocomplete="email" placeholder="예: abc@gmail.com" style="width:100%;font-size:16px;padding:10px;border:1px solid var(--line);border-radius:8px"><p id="gaErr" class="small" style="color:var(--bad);min-height:1em;margin:6px 0"></p><button class="btn pri" id="gaOk" type="button" style="width:100%">저장하고 열기</button></div>';
document.body.appendChild(ga);
var gaHref = "";
$("#gaX").addEventListener("click", function () { ga.close(); });
$("#gaOk").addEventListener("click", function () {
  var v = $("#gaIn").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $("#gaErr").textContent = "이메일 주소를 확인해 주세요."; return; }
  try { localStorage.setItem(GKEY, v); } catch (er) {}
  ga.close(); if (gaHref) openDrive(gaHref, v);
});
function askAcct(href) { gaHref = href || ""; var v = ""; try { v = localStorage.getItem(GKEY) || ""; } catch (er) {} $("#gaIn").value = v; $("#gaErr").textContent = ""; $("#gaOk").textContent = href ? "저장하고 열기" : "저장"; ga.showModal(); }
function openDrive(href, acct) {
  var id = (href.match(/folders\/([\w-]+)/) || [])[1];
  var u = "https://drive.google.com/drive/folders/" + id + "?authuser=" + encodeURIComponent(acct);
  if (/Android/i.test(navigator.userAgent)) {
    /* 처음처럼 드라이브 앱으로 열되, 저장한 계정(accountName)을 함께 넘겨 계정 선택 창을 건너뛰게 함 */
    location.href = "intent://" + u.replace(/^https:\/\//, "") + "#Intent;scheme=https;action=android.intent.action.VIEW;package=com.google.android.apps.docs;S.accountName=" + encodeURIComponent(acct) + ";S.authAccount=" + encodeURIComponent(acct) + ";S.browser_fallback_url=" + encodeURIComponent(u) + ";end";
  } else {
    window.open(u, "_blank", "noopener");
  }
}
function goDrive(e, a) {
  e.preventDefault();
  if (a.dataset.acct) { askAcct(""); return; }
  var acct = ""; try { acct = localStorage.getItem(GKEY) || ""; } catch (er) {}
  if (!acct) { askAcct(a.getAttribute("href")); return; }
  openDrive(a.getAttribute("href"), acct);
}
$("#mdMenu").addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a) return; e.stopPropagation(); $("#mdMenu").hidden = true; goDrive(e, a); });
/* 오늘 화면 MYBOX 아래 드라이브 버튼 (이달 서류 창의 드라이브 버튼과 같은 모양, 크게) */
(function () {
  var bar = $("#v-today .bar"); if (!bar) return;
  var w = document.createElement("div"); w.className = "tdrv";
  w.innerHTML = '<button class="btn" id="tDrive" type="button" aria-haspopup="true">' + CLOUD + '드라이브</button><div class="mdmenu" id="tMenu" hidden>' + $("#mdMenu").innerHTML + '</div>';
  bar.appendChild(w);
  /* MYBOX 버튼과 같은 너비 */
  function fit() { var m = document.getElementById("myBox"), t = $("#tDrive"); if (m && t && m.offsetWidth) { t.style.width = m.getBoundingClientRect().width + "px"; w.style.top = (m.offsetTop + m.offsetHeight + 8) + "px"; } }
  fit(); setTimeout(fit, 500); window.addEventListener("resize", fit); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  $("#tDrive").addEventListener("click", function (e) { e.stopPropagation(); $("#tMenu").hidden = !$("#tMenu").hidden; });
  document.addEventListener("click", function (e) { if (!e.target.closest(".tdrv")) $("#tMenu").hidden = true; });
  $("#tMenu").addEventListener("click", function (e) { var a = e.target.closest("a"); if (!a) return; $("#tMenu").hidden = true; goDrive(e, a); });
})();

var cur = null, ym = "";
function shift(m) { var p = ym.split("-"), d = new Date(+p[0], +p[1] - 1 + m, 1); ym = d.getFullYear() + "-" + I.pad(d.getMonth() + 1); load(); }
$("#mdPrev").addEventListener("click", function () { shift(-1); });
$("#mdNext").addEventListener("click", function () { shift(1); });

async function api(body) {
  var c = I.webCfg && I.webCfg();
  if (!I.ONWEB || !c) throw { msg: "이달 서류는 kindman1000.github.io 현장용 페이지에서 접속 코드를 넣은 뒤에 볼 수 있어요." };
  body.key = c.key;
  var r = await fetch(c.api, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
  var j = await r.json().catch(function () { return { error: "bad" }; });
  if (j.error === "key") throw { msg: "접속 코드가 맞지 않아요." };
  if (!j.ok) throw { msg: j.message || "불러오지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  return j;
}

async function load() {
  var p = ym.split("-"), box = $("#mdBody"), want = cur.id + "|" + ym;
  $("#mdYm").textContent = p[0] + "년 " + (+p[1]) + "월";
  box.innerHTML = '<div class="mute small">불러오는 중…</div>';
  try {
    var j = await api({ action: "monthDocs", store: cur.name, official: (cur.cert && cur.cert.official) || "", biz: (cur.trade && cur.trade.bizName) || "", ym: ym });
    if (cur.id + "|" + ym !== want) return;
    var cs = j.certs || [], ph = j.photos || [];
    box.innerHTML = '<h4>소독증명서 · 거래명세서 (' + cs.length + ')</h4>' +
      (cs.length ? '<div class="mdg">' + cs.map(function (f) { return '<button type="button" class="mdc" data-cert="' + esc(f.id) + '" data-n="' + esc(f.name) + '">' + (f.th ? '<img alt="" src="data:image/png;base64,' + f.th + '">' : '<div class="nopv">PDF</div>') + '<span>' + esc(f.name) + '</span></button>'; }).join("") + '</div>' : '<div class="mute small">이 달에 보낸 증명서가 없어요.</div>') +
      '<h4>서비스리포트 사진 (' + ph.length + ')</h4>' +
      (ph.length ? '<div class="mdg">' + ph.map(function (f) { return '<div class="mdw"><button type="button" class="mdmv" data-pmv="' + esc(f.id) + '" data-dd="' + esc(f.date || "") + '" aria-label="다른 매장으로 옮기기">옮기기</button><button type="button" class="mddel" data-pdel="' + esc(f.id) + '" data-dd="' + esc(f.date || "") + '" aria-label="사진 삭제">삭제</button><a class="mdc" target="_blank" rel="noopener" href="https://drive.google.com/file/d/' + encodeURIComponent(f.id) + '/view"><img loading="lazy" alt="" src="https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w400"><span>' + esc(f.date || f.name) + '</span></a></div>'; }).join("") + '</div>' : '<div class="mute small">이 달에 올린 사진이 없어요.</div>');
  } catch (e) { box.innerHTML = '<div class="mute small" style="color:var(--bad)">' + esc((e && e.msg) || "불러오지 못했어요.") + '</div>'; }
}

/* 서비스리포트 사진 삭제 (드라이브 휴지통) */
$("#mdBody").addEventListener("click", async function (e) {
  var b = e.target.closest("[data-pdel]"); if (!b) return;
  e.preventDefault(); e.stopPropagation(); if (b.disabled) return;
  if (!confirm("이 서비스리포트 사진을 삭제할까요? (드라이브 휴지통으로 옮겨져요)")) return;
  b.disabled = true; b.textContent = "삭제 중…";
  try {
    var jr = await api({ action: "delPhoto", id: b.dataset.pdel, store: cur.name });
    var dd = jr.date || b.dataset.dd, nm = cur.name;
    if (jr.left === false && I.unmarkRep) I.unmarkRep(dd, nm);
    try { var k = "insc_doneLocal", l = JSON.parse(localStorage.getItem(k) || "[]").filter(function (x) { return !(x[0] === "rep" && x[1] === dd && x[2] === nm); }); localStorage.setItem(k, JSON.stringify(l)); } catch (er) {}
    I.toast && I.toast("사진을 삭제했어요");
    load();
  } catch (er) { b.disabled = false; b.textContent = "삭제"; I.toast && I.toast((er && er.msg) || "삭제하지 못했어요."); }
}, true);

/* 서비스리포트 사진을 같은 날 다른 일정 매장으로 옮기기 */
var mv = document.createElement("dialog");
mv.id = "mvDlg";
mv.innerHTML = '<div class="dhead"><h3 id="mvT">옮길 매장</h3><button class="btn sm" id="mvClose" type="button">닫기</button></div><div class="dbody"><div class="mute small" id="mvSub" style="margin-bottom:8px"></div><div class="mvl" id="mvList"></div></div>';
document.body.appendChild(mv);
$("#mvClose").addEventListener("click", function () { mv.close(); });
var mvJob = null;
function sameDay(date) {
  var out = [], seen = {}, p = (I.people || []).find(function (x) { return x.key === I.person; });
  var ps = p ? [p] : (I.people || []);
  ps.forEach(function (pp) { I.dayEvents(pp, date).forEach(function (e) { (I.docPieces ? I.docPieces(I.splitPieces(e.s)) : I.splitPieces(e.s)).forEach(function (piece) { var id = I.matchPiece(piece), s = id && I.byId[id]; if (s && !seen[id] && s.id !== cur.id) { seen[id] = 1; out.push(s); } }); }); });
  return out;
}
$("#mdBody").addEventListener("click", function (e) {
  var b = e.target.closest("[data-pmv]"); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  var dd = b.dataset.dd;
  if (!dd) { I.toast && I.toast("작업일을 알 수 없는 사진이에요."); return; }
  var list = sameDay(dd), pp = dd.split("-");
  mvJob = { id: b.dataset.pmv, date: dd };
  $("#mvT").textContent = "어느 매장으로 옮길까요?";
  $("#mvSub").textContent = (+pp[1]) + "월 " + (+pp[2]) + "일 일정 · 지금: " + cur.name;
  $("#mvList").innerHTML = list.length ? list.map(function (s) { return '<button type="button" class="btn" data-to="' + esc(s.id) + '">' + esc(s.name) + '</button>'; }).join("") : '<div class="mute small">그 날 다른 일정 매장이 없어요.</div>';
  mv.showModal();
}, true);
$("#mvList").addEventListener("click", async function (e) {
  var b = e.target.closest("[data-to]"); if (!b || !mvJob) return;
  var to = I.byId[b.dataset.to]; if (!to) return;
  [].forEach.call($("#mvList").querySelectorAll("button"), function (x) { x.disabled = true; });
  b.textContent = to.name + " · 옮기는 중…";
  try {
    var j = await api({ action: "movePhoto", id: mvJob.id, from: cur.name, to: to.name });
    var dd = j.date || mvJob.date;
    if (j.left === false && I.unmarkRep) I.unmarkRep(dd, cur.name);
    if (I.markDone) I.markDone("rep", dd, to.name);
    mv.close();
    I.toast && I.toast(to.name + "(으)로 옮겼어요");
    load();
  } catch (er) {
    [].forEach.call($("#mvList").querySelectorAll("button"), function (x) { x.disabled = false; });
    b.textContent = to.name;
    I.toast && I.toast((er && er.msg) || "옮기지 못했어요.");
  }
});

/* 증명서 PDF 열기 */
$("#mdBody").addEventListener("click", async function (e) {
  var b = e.target.closest("[data-cert]"); if (!b || b.disabled) return;
  var w = window.open("", "_blank");
  b.disabled = true; var sp = b.querySelector("span"), old = sp.textContent; sp.textContent = "여는 중…";
  try {
    var j = await api({ action: "certPdf", id: b.dataset.cert });
    var bin = atob(j.pdf), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: "application/pdf" }));
    if (w) w.location.href = url; else if (I.saveBlob) I.saveBlob(j.name || b.dataset.n, new Blob([arr], { type: "application/pdf" }));
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  } catch (er) { if (w) w.close(); I.toast && I.toast((er && er.msg) || "PDF를 열지 못했어요."); }
  b.disabled = false; sp.textContent = old;
});

function open(id) {
  var s = I.byId[id]; if (!s) return;
  cur = s; ym = String(I.evDate || new Date().toLocaleDateString("sv-SE")).slice(0, 7);
  $("#mdT").textContent = s.name + " · 서류";
  dlg.showModal(); load();
}

/* 사진 크게 보기: 드라이브로 넘어가지 않고 앱 안에서 바로 (계정 선택 창 없음) */
var lb = document.createElement("dialog"); lb.id = "lbDlg";
lb.innerHTML = '<button type="button" class="btn sm" id="lbClose">닫기</button><img id="lbImg" alt="서비스리포트 사진">';
document.body.appendChild(lb);
var lbc = document.createElement("style"); lbc.textContent = "#lbDlg{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;background:#000;border-radius:0}#lbDlg::backdrop{background:#000}#lbDlg img{width:100%;height:100%;object-fit:contain;display:block}#lbClose{position:fixed;top:12px;right:12px;z-index:2;background:#fff!important;color:#111!important}"; document.head.appendChild(lbc);
$("#lbClose").addEventListener("click", function () { lb.close(); });
lb.addEventListener("click", function (e) { if (e.target.id === "lbImg") lb.close(); });
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href*="drive.google.com/file/d/"]'); if (!a) return;
  var m = a.getAttribute("href").match(/file[/]d[/]([^/?#]+)/); if (!m) return;
  e.preventDefault();
  $("#lbImg").src = "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w2000";
  lb.showModal();
}, true);

/* 방문 카드 맨 밑에 버튼 달기 */
function deco() {
  [].forEach.call(document.querySelectorAll("#visits .visit"), function (v) {
    var a = v.querySelector(".acts[data-sid]"); if (!a || v.querySelector(".mdbtn")) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "btn mdbtn"; b.dataset.md = a.dataset.sid; b.textContent = "📂 이달 서류";
    (v.lastElementChild || v).appendChild(b);
  });
}
var vis = $("#visits");
if (vis) { deco(); new MutationObserver(deco).observe(vis, { childList: true }); vis.addEventListener("click", function (e) { var b = e.target.closest("[data-md]"); if (b) open(b.dataset.md); }); }
})();
