/* 화면을 좌우로 밀면 옆 메뉴로 이동 (끝에서 밀면 반대쪽 끝으로 이어짐) */
(function(){
  var tabs = document.getElementById("tabs");
  if (!tabs) return;
  var st = document.createElement("style");
  st.textContent = "@keyframes swL{from{transform:translateX(40px);opacity:.3}to{transform:none;opacity:1}}" +
    "@keyframes swR{from{transform:translateX(-40px);opacity:.3}to{transform:none;opacity:1}}" +
    ".view.swL{animation:swL .18s ease-out}.view.swR{animation:swR .18s ease-out}";
  document.head.appendChild(st);

  var x0 = 0, y0 = 0, t0 = 0, on = false;

  function blocked(el){
    if (document.querySelector("dialog[open]")) return true;
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var tag = n.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "NAV") return true;
      if (n.scrollWidth > n.clientWidth + 2) {
        var ox = getComputedStyle(n).overflowX;
        if (ox === "auto" || ox === "scroll") return true;
      }
    }
    return false;
  }

  document.addEventListener("touchstart", function(e){
    on = false;
    if (e.touches.length !== 1 || blocked(e.target)) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); on = true;
  }, {passive: true});

  document.addEventListener("touchend", function(e){
    if (!on) return; on = false;
    var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8 || Date.now() - t0 > 800) return;
    var sel = window.getSelection && String(window.getSelection());
    if (sel) return;
    var bs = Array.prototype.slice.call(tabs.querySelectorAll("button[data-v]"));
    if (bs.length < 2) return;
    var cur = bs.findIndex(function(b){ return b.getAttribute("aria-selected") === "true"; });
    if (cur < 0) cur = 0;
    var dir = dx < 0 ? 1 : -1;
    var next = bs[(cur + dir + bs.length) % bs.length];
    next.click();
    next.scrollIntoView({block: "nearest", inline: "nearest"});
    var v = document.getElementById("v-" + next.dataset.v);
    if (v && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.classList.remove("swL", "swR"); void v.offsetWidth;
      v.classList.add(dir > 0 ? "swL" : "swR");
    }
  }, {passive: true});
})();
