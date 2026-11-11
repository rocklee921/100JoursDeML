// ---------- Moteur de séance : étapes, minuteurs, repos, écran verrouillé ----------
// Une séance est une suite d'étapes { t, label, s, img, sec, rest }. Sport et Cuisine la construisent ;
// le moteur gère le déroulé, les repos, les sons et la Live Activity de l'iPhone (bouton « Terminé »).
const live = (m, o = {}) => (NATIVE && window.Capacitor.nativePromise ? window.Capacitor.nativePromise("SeanceLive", m, o).catch(() => null) : Promise.resolve(null));
let seTick = null, sePoll = 0, seBack = false;

function seanceBegin(def) {
  if (ui.se) { const old = ui.se; seStop(); old.def.onQuit && old.def.onQuit(old); }
  ui.se = { def, i: 0, phase: "step", end: null, total: 0, start: Date.now(), seq: 1, done: 0 };
  keepAwake(true);
  seSync("start");
  clearInterval(seTick);
  seTick = setInterval(seLoop, 250);
}
function sePayload() {
  const S = ui.se;
  return JSON.stringify({ title: S.def.title, kind: S.def.kind, index: S.i, phase: S.phase, end: S.end, seq: S.seq,
    steps: S.def.steps.map((st) => ({ t: st.short || st.t, s: st.short ? st.gear || "" : st.label || "", sec: st.sec || 0, rest: st.rest || 0 })) });
}
function seSync(m = "update") { if (ui.se) live(m, { json: sePayload(), notify: document.hidden }); }
function seStop() { clearInterval(seTick); seTick = null; ui.se = null; keepAwake(false); live("end"); }
function seGo(i) { const S = ui.se; S.i = Math.max(0, Math.min(S.def.steps.length - 1, i)); S.phase = "step"; S.end = null; S.total = 0; S.rang = false; }
function seChanged(sound = "select") { const S = ui.se; S.seq++; seSync(); play(sound); render(); window.scrollTo(0, 0); }

function seNext() {
  const S = ui.se; if (!S) return;
  const st = S.def.steps[S.i], last = S.i >= S.def.steps.length - 1;
  if (S.phase === "step") {
    S.done++; vibrate(20);
    if (last) return seFinish();
    if (st.rest > 0) { S.phase = "rest"; S.total = st.rest; S.end = Date.now() + st.rest * 1000; }
    else seGo(S.i + 1);
  } else seGo(S.i + 1);
  seChanged();
}
function seFinish() { const S = ui.se; seStop(); S.def.onDone(S); }

// Chaque quart de seconde : chrono à l'écran, fin du repos, et rattrapage des touches faites sur l'écran verrouillé.
async function seLoop() {
  const S = ui.se; if (!S) return;
  if (S.end && !(seBack && NATIVE)) {
    const left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000)), t = document.getElementById("se-t"), ring = document.getElementById("se-ring");
    if (t) t.textContent = mmss(left);
    if (ring) ring.style.strokeDashoffset = String(289 * (1 - left / Math.max(1, S.total)));
    if (!left) {
      if (S.phase === "rest") { vibrate([120, 80, 220]); seGo(S.i + 1); seChanged("levelup"); }
      else { S.end = null; S.rang = true; vibrate([200, 100, 200, 100, 300]); toast("Minuteur terminé · passe à la suite"); seChanged("levelup"); }
      return;
    }
  }
  if (!NATIVE || document.hidden || Date.now() - sePoll < 1500) return;
  sePoll = Date.now();
  const r = await live("get"), back = seBack;
  seBack = false;
  if (!r || !ui.se || ui.se !== S) return;
  if (!(r.seq > S.seq)) { if (back) seSync(); return; }
  S.seq = r.seq;
  if (r.phase === "fin") { S.done = S.def.steps.length; return seFinish(); }
  S.done = Math.max(S.done, r.index + (r.phase === "rest" ? 1 : 0));
  S.i = r.index; S.phase = r.phase; S.end = r.end || null;
  S.total = S.phase === "rest" ? S.def.steps[S.i].rest || 1 : S.def.steps[S.i].sec || 1;
  seSync();
  render();
}
// En partant : la Live Activity prend le relais (notification de fin de repos). Au retour : on lit d'abord
// ce qui a été validé sur l'écran verrouillé, sans l'écraser.
document.addEventListener("visibilitychange", () => { if (document.hidden) seSync(); else { sePoll = 0; seBack = true; } });

actions.senext = () => seNext();
actions.seprev = () => { if (ui.se && ui.se.i > 0) { seGo(ui.se.i - 1); seChanged(); } };
actions.serest = () => { const S = ui.se; if (S && S.phase === "rest") { S.end += 20000; S.total += 20; S.seq++; seSync(); } };
actions.setimer = () => { const S = ui.se, st = S && S.def.steps[S.i]; if (!st || !st.sec) return; S.total = st.sec; S.end = Date.now() + st.sec * 1000; S.rang = false; seChanged(); };
actions.setimeroff = () => { const S = ui.se; if (S) { S.end = null; seChanged(); } };
actions.sequit = () => { const S = ui.se; if (!S) return; seStop(); S.def.onQuit && S.def.onQuit(S); render(); };

function seRing(left, total, cls = "") {
  return `<div class="rest-ring se-ring ${cls}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" class="bg"/><circle id="se-ring" cx="50" cy="50" r="46" class="fg" stroke-dasharray="289" stroke-dashoffset="${289 * (1 - left / Math.max(1, total))}"/></svg><b id="se-t">${mmss(left)}</b></div>`;
}
function seanceView() {
  const S = ui.se, D = S.def, steps = D.steps, n = steps.length, st = steps[S.i], nx = steps[S.i + 1], last = S.i === n - 1;
  const left = S.end ? Math.max(0, Math.ceil((S.end - Date.now()) / 1000)) : 0, pct = Math.round(((S.i + (S.phase === "rest" ? 1 : 0)) / n) * 100);
  const head = `<button class="back-link" data-action="sequit">${BACK} ${esc(D.quitLabel || "Quitter")}</button>
    <div class="se-bar"><em style="width:${pct}%"></em></div>
    <div class="sys-tag">${esc(D.title).toUpperCase()} · ÉTAPE ${Math.min(n, S.i + (S.phase === "rest" ? 2 : 1))}/${n}</div>`;
  const lock = NATIVE ? `<p class="se-lock">${ico("bolt")} Tu peux verrouiller ton téléphone : l'étape, le chrono et le bouton « Terminé » restent sur l'écran verrouillé.</p>` : "";
  if (S.phase === "rest") {
    const up = steps[S.i + 1];
    return `<div class="tool-view left run se">${head}<section class="rest"><small>REPOS</small>${seRing(left, S.total, "rest")}
      <p class="sub">Ensuite : <b>${esc(up.t)}</b>${up.label ? ` · ${esc(up.label)}` : ""}</p>
      ${up.img ? `<img class="se-peek" src="${up.img}" alt="" onerror="this.remove()">` : ""}
      <div class="cook-nav"><button class="btn ghost" data-action="serest">+20 s</button><button class="btn primary" data-action="senext">Je suis prêt</button></div></section>${lock}</div>`;
  }
  const timer = st.sec ? (S.end ? `<div class="se-timer">${seRing(left, S.total)}<button class="link" data-action="setimeroff">Arrêter le minuteur</button></div>`
    : `<button class="cook-timer ${S.rang ? "rang" : ""}" data-action="setimer">${ico("bolt")} ${S.rang ? "Relancer" : "Lancer"} le minuteur · ${mmss(st.sec)}</button>`) : "";
  return `<div class="tool-view left run se">${head}
    ${st.img ? `<img class="${D.kind === "cook" ? "cook-shot" : "run-shot"}" src="${st.img}" alt="" onerror="this.remove()">` : D.banner || ""}
    ${D.kind === "cook" ? `<p class="cook-step">${esc(st.t)}</p>` : `<h2 class="big-title">${esc(st.t)}</h2>`}
    ${st.label ? `<div class="se-label">${esc(st.label)}</div>` : ""}
    ${st.gear ? `<p class="run-gear">${esc(st.gear)}</p>` : ""}${st.s ? `<p class="sub">${esc(st.s)}</p>` : ""}
    ${timer}
    <button class="btn primary se-done" data-action="senext">${last ? esc(D.doneLabel || "Terminer") : "Terminé"}</button>
    <div class="se-foot">${S.i > 0 ? `<button class="link" data-action="seprev">Étape précédente</button>` : "<span></span>"}
      ${nx ? `<small>Après : ${esc(nx.short || nx.t).slice(0, 48)}${st.rest ? ` · repos ${st.rest} s` : ""}</small>` : ""}</div>
    ${lock}${D.note ? `<p class="sub small">${esc(D.note)}</p>` : ""}</div>`;
}
