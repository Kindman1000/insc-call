/* 인스케어 현장용: 소독증명서·거래명세서 PDF를 매장 메일로 바로 보내기 */
(function () {
var I = window.INSC;
if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var mk = $("#mkPdf");
if (!mk) return;
var acts = mk.parentNode;
var lab = document.createElement("label");
lab.className = "f";
lab.innerHTML = '받는 메일 (여러 곳이면 쉼표로 구분)<input id="dMail" type="text" inputmode="email" autocomplete="off" placeholder="시트의 이메일 칸에서 자동으로 채워져요">';
acts.parentNode.insertBefore(lab, acts);
var btn = document.createElement("button");
btn.className = "btn pri";
btn.id = "sendMail";
btn.textContent = "메일로 보내기";
acts.appendChild(btn);

var ERR = {
key: "접속 코드가 맞지 않아요.",
to: "받는 메일 주소를 확인해 주세요. (한 번에 3곳까지)",
unknown: "구글 시트 '이메일' 칸(W열)에 없는 주소예요. 시트에 먼저 적어 주세요.",
pdf: "PDF가 너무 커서 보낼 수 없어요.",
quota: "오늘 보낼 수 있는 메일 수를 다 썼어요. 내일 다시 보내 주세요.",
bad: "요청이 잘못됐어요. 새로고침 후 다시 시도해 주세요."
};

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

btn.addEventListener("click", async function () {
var msg = $("#docMsg");
if (!I.D) { msg.textContent = "먼저 매장을 골라 주세요."; return; }
if (!I.ONWEB) { msg.textContent = "메일 보내기는 kindman1000.github.io 주소의 현장용 페이지에서만 돼요."; return; }
var c = I.webCfg();
if (!c) { msg.textContent = "접속 코드가 설정되지 않았어요."; return; }
var to = $("#dMail").value.split(/[,;\s]+/).map(function (t) { return t.trim(); }).filter(Boolean);
if (!to.length || to.some(function (t) { return !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t); })) {
msg.textContent = "받는 메일 주소를 확인해 주세요."; $("#dMail").focus(); return;
}
var x = I.collect(), ps = I.pages(x);
if (!ps.length) { msg.textContent = "보낼 서류를 하나 이상 체크해 주세요."; return; }
btn.disabled = true; msg.textContent = "PDF를 만드는 중이에요…";
try {
var r = await buildPdf(x, ps);
if (!confirm(to.join(", ") + " 로\n「" + r.fn + "」\n파일을 메일로 보낼까요?")) { msg.textContent = "보내기를 취소했어요."; return; }
msg.textContent = "메일을 보내는 중이에요…";
var me = I.people.find(function (p) { return p.key === I.person; });
var who = (me && me.name) || "";
var body = "안녕하세요, 인스케어입니다.\n\n" + r.nm + " " + r.ym + " " + r.kinds + "를 첨부해 보내드립니다.\n확인 부탁드립니다.\n\n감사합니다.\n" + I.SUPPLIER.name + (who ? " " + who : "");
var st0 = I.byId[I.D.id];
var res = await fetch(c.api, {
method: "POST",
headers: { "Content-Type": "text/plain;charset=utf-8" },
body: JSON.stringify({
key: c.key, to: to.join(","), subject: "[인스케어] " + r.ym + " " + r.kinds + " - " + r.nm,
body: body, filename: r.fn, pdf: r.pdf.output("datauristring").split(",")[1],
store: (st0 && st0.name) || r.nm, sender: who
})
});
var j = await res.json().catch(function () { return { error: "bad" }; });
if (j.ok) { msg.textContent = "보냈어요: " + to.join(", "); if (I.toast) I.toast("메일을 보냈어요"); }
else msg.textContent = ERR[j.error] || ("메일을 보내지 못했어요. " + (j.message || "다시 시도해 주세요."));
} catch (e) {
msg.textContent = "메일을 보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.";
} finally { btn.disabled = false; }
});
})();
