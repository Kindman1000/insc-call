/* 인스케어 현장용: 매장 정보 수정·새 매장 창에서 사업자등록증 사진을 올리면 글자를 읽어(폰 안 OCR) 소독증명서 칸을 채움 */
(function () {
var I = window.INSC; if (!I) return;
var $ = function (s) { return document.querySelector(s); };
var TV = "5.1.1", CDN = "https://cdn.jsdelivr.net/npm/";

/* ── 읽은 글자에서 항목 뽑기 ── */
function after(line) { var m = line.match(/[:：]\s*(.*)$/); return (m ? m[1] : "").trim(); }
function cutAt(v, labels) { var k = v.length; labels.forEach(function (l) { var re = new RegExp(l.split("").join("\\s*")); var m = v.match(re); if (m && m.index < k) k = m.index; }); return v.slice(0, k).trim(); }
function fixAddr(a) {
  a = String(a || "").replace(/\s+/g, " ").replace(/\s*,\s*/g, ", ").replace(/\s*\(\s*/g, "(").replace(/\s*\)/g, ")").trim();
  a = a.replace(/(특별시|광역시|특별자치시|특별자치도|[가-힣]{2}도)(?=[가-힣])/, "$1 ");
  a = a.replace(/^(\S+ )([가-힣]{1,4}?[시군구])(?=[가-힣]{2,})/, "$1$2 ");
  a = a.replace(/^(\S+ \S+[시] )([가-힣]{1,4}구)(?=[가-힣])/, "$1$2 ");
  a = a.replace(/([로길])\s*(\d+)(?!\s*번)/, "$1 $2").replace(/로\s+(\d+)\s*번\s*길/, "로$1번길").replace(/(\d)\s*,\s*/, "$1, ");
  return a;
}
function parse(text) {
  var out = {}, lines = String(text || "").split(/\n/);
  var no = String(text).match(/(\d{3})\s*-\s*(\d{2})\s*-\s*(\d{5})/); if (no) out.no = no[1] + "-" + no[2] + "-" + no[3];
  lines.forEach(function (ln, i) {
    var c = ln.replace(/\s+/g, "");
    if (!out.name && /^(법인명|상호)/.test(c)) out.name = cutAt(after(ln), ["성명", "생년월일", "대표자"]).replace(/^\(?단체명\)?\s*[:：]?\s*/, "");
    if (!out.boss && /(대표자|성명)/.test(c)) { var v = after(ln.slice(ln.search(/대\s*표\s*자|성\s*명/))); var m = v.replace(/\s+/g, "").match(/^[가-힣]{2,4}/); if (m) out.boss = m[0]; }
    if (!out.addr && /^사업장소재지/.test(c)) {
      var a = after(ln), nx = lines[i + 1] || "";
      if (nx && !/[:：]/.test(nx) && /[가-힣\d]/.test(nx) && !/^본점|^사업의|^개업/.test(nx.replace(/\s/g, ""))) a += " " + nx.trim();
      out.addr = fixAddr(a);
    }
    if (!out.type && /업태/.test(c)) { var t = ln.replace(/^.*?업\s*태\s*[|\]]?/, ""); out.type = cutAt(t, ["종목"]).replace(/[\[\]|]/g, "").trim(); var j = t.match(/종\s*목\s*[|\]]?\s*(.*)$/); if (j) out.item = j[1].replace(/[\[\]|]/g, "").trim(); }
  });
  if (out.name) out.name = out.name.replace(/\s+/g, " ").replace(/^\(\s*주\s*\)/, "(주)").trim();
  return out;
}
I.parseBizCert = parse;

/* ── OCR 엔진(처음 한 번만 받아 옴, 약 2MB) ── */
var engP = null;
function engine() {
  if (!engP) engP = new Promise(function (ok, no) {
    if (window.Tesseract) return ok(window.Tesseract);
    var s = document.createElement("script"); s.src = CDN + "tesseract.js@" + TV + "/dist/tesseract.min.js";
    s.onload = function () { ok(window.Tesseract); }; s.onerror = function () { engP = null; no(new Error("load")); };
    document.head.appendChild(s);
  }).then(function (T) { return T.createWorker("kor", 1, { langPath: CDN + "@tesseract.js-data/kor/4.0.0_best_int" }); });
  return engP;
}
function prep(file) {
  return new Promise(function (ok, no) {
    var img = new Image(), u = URL.createObjectURL(file);
    img.onload = function () { var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(2.5, 2000 / Math.max(w, h)), cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k); var g = cv.getContext("2d"); g.filter = "grayscale(1) contrast(1.15)"; g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv); };
    img.onerror = function () { URL.revokeObjectURL(u); no(new Error("img")); };
    img.src = u;
  });
}

var css = document.createElement("style");
css.textContent = ".bzo{border:1px dashed var(--org);border-radius:10px;padding:10px;margin:8px 0;background:#fff8f0}.bzo label.btn{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:700}.bzo input[type=file]{display:none}.bzo .bzm{margin-top:6px}";
document.head.appendChild(css);

function setF(f, i, v, onlyEmpty) {
  var el = f.querySelector('[data-i="' + i + '"]'); if (!el || v == null || v === "") return false;
  if (onlyEmpty && el.value.trim()) return false;
  el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); return true;
}
function mount() {
  var f = $("#eForm"); if (!f || f.querySelector(".bzo")) return;
  var h = [].find.call(f.querySelectorAll("h4"), function (x) { return /소독증명서/.test(x.textContent); }); if (!h) return;
  var isNew = /새 매장/.test(($("#eT") || {}).textContent || "");
  var box = document.createElement("div"); box.className = "bzo";
  box.innerHTML = '<label class="btn sm">📄 사업자등록증 사진으로 채우기<input type="file" accept="image/*"></label><div class="bzm small mute">' + (isNew ? "사업자등록증 사진을 올리면 상호·소재지·대표자를 읽어서 아래 소독증명서 칸을 채워요. 매장명은 직접 넣어 주세요." : "사진을 올리면 상호·소재지·대표자를 읽어서 채워요. 채운 칸은 주황 테두리로 보여요.") + '</div>';
  if (isNew) f.insertBefore(box, f.firstChild); else h.insertAdjacentElement("afterend", box);
  var msg = box.querySelector(".bzm");
  box.querySelector("input").addEventListener("change", async function () {
    var file = this.files && this.files[0]; this.value = ""; if (!file) return;
    msg.className = "bzm small"; msg.style.color = ""; msg.textContent = "글자 읽는 중… (처음 한 번은 10~20초 걸려요)";
    try {
      var cv = await prep(file), w = await engine(), r = await w.recognize(cv), p = parse(r.data.text), n = 0, miss = [];
      if (setF(f, 7, p.name)) n++; else miss.push("상호");
      if (setF(f, 10, p.addr)) n++; else miss.push("소재지");
      if (p.boss) { setF(f, 11, "대 표"); setF(f, 12, p.boss.split("").join(" ")); n++; } else miss.push("대표자");
      setF(f, 13, "방충, 방서, 방균", true);
      setF(f, 14, "비오델타유제(120배) / 1L\n맥스포스셀렉트이지겔 / 2g", true);
      msg.style.color = n ? "var(--ok, #1a7f37)" : "var(--bad)";
      msg.textContent = n ? "읽어서 채웠어요" + (p.no ? " (등록번호 " + p.no + ")" : "") + ". 틀린 글자가 없는지 확인하고, 실시면적은 직접 넣어 주세요." + (miss.length ? " 못 읽은 칸: " + miss.join(", ") : "")
        : "글자를 읽지 못했어요. 등록증이 화면에 꽉 차게, 밝은 곳에서 다시 찍어 주세요.";
    } catch (er) {
      msg.style.color = "var(--bad)"; msg.textContent = (er && er.message === "load") ? "글자 읽기 도구를 받지 못했어요. 인터넷 연결을 확인해 주세요." : "사진을 읽지 못했어요. 다시 시도해 주세요.";
    }
  });
}
var ef = $("#eForm"); if (ef) new MutationObserver(mount).observe(ef, { childList: true });
})();
