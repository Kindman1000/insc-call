/* 인스케어 현장용: 메일·사진 보내기를 서비스워커 대기열에 맡김 (홈 버튼·창 닫기에도 끝까지 처리) */
(function () {
var I = window.INSC;
if (!I) return;
var SW = "serviceWorker" in navigator ? navigator.serviceWorker : null, wait = {}, seq = 0, ready = false;
/* 대기열을 아는 새 서비스워커가 답해야만 맡김 (옛 버전이면 바로 보냄) */
function ctl() { return ready && SW && SW.controller; }
function direct(url, body) { return fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return { error: "bad" }; }); }); }
/* label: 알림에 쓸 이름, meta: {k:"mail"|"rep", d:날짜, n:매장} — 앱을 다시 열었을 때 완료 표시용 */
I.qSend = function (url, body, label, meta) {
  var id = Date.now() + "-" + (seq++) + "-" + Math.random().toString(36).slice(2, 7);
  body.rid = id; /* 같은 요청이 두 번 가도 서버가 한 번만 처리 (중복 발송 방지) */
  var c = ctl();
  if (!c) return direct(url, body);
  return new Promise(function (res) { wait[id] = res; c.postMessage({ type: "q", job: { id: id, url: url, body: JSON.stringify(body), label: label || "", meta: meta || null } }); });
};
if (!SW) return;
SW.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.type === "qready") { ready = true; I.qOn = true; return; }
  if (d.type !== "qdone") return;
  var orphan = { ok: 0, bad: [] };
  (d.list || []).forEach(function (r) {
    var j = r.json || { error: "bad" };
    if (wait[r.id]) { wait[r.id](j); delete wait[r.id]; }
    else {
      if (j.ok) { orphan.ok++; if (r.meta && I.markDone) I.markDone(r.meta.k, r.meta.d, r.meta.n); }
      else orphan.bad.push(r.label || "보내기");
    }
    if (SW.controller) SW.controller.postMessage({ type: "ack", id: r.id });
  });
  if (I.toast && (orphan.ok || orphan.bad.length)) I.toast("나가 있는 동안 " + (orphan.ok ? orphan.ok + "건 보냈어요" : "") + (orphan.bad.length ? (orphan.ok ? " · " : "") + "실패: " + orphan.bad.join(", ") : ""));
});
function poll() { if (SW.controller) { SW.controller.postMessage({ type: "hello" }); SW.controller.postMessage({ type: "poll" }); } }
document.addEventListener("visibilitychange", function () { if (!document.hidden) poll(); });
SW.addEventListener("controllerchange", function () { ready = false; poll(); });
poll(); setTimeout(poll, 1500);
})();
