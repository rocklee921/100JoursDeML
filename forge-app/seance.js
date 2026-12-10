// ---------- Moteur de séance : étapes, minuteurs, repos, écran verrouillé ----------
// Une séance est une suite d'étapes { t, label, s, img, sec, rest }. Sport et Cuisine la construisent ;
// le moteur gère le déroulé, les repos, les sons et la Live Activity de l'iPhone (bouton « Terminé »).
const live = (m, o = {}) => (NATIVE && window.Capacitor.nativePromise ? window.Capacitor.nativePromise("SeanceLive", m, o).catch(() => null) : Promise.resolve(null));
let seTick = null, sePoll = 0, seBack = false;

function seanceBegin(def) {
  if (ui.se) { const old = ui.se; seStop(); old.def.onQuit && old.def.onQuit(old); }
  ui.se = { def, i: 0, phase: "step", end: null, total: 0, start: Date.now(), seq: 1, done: 0 };
  seGo(0);
  keepAwake(true);
  seSync("start");
  clearInterval(seTick);
  seTick = setInterval(seLoop, 250);
}
// Poids soulevé : mémorisé par exercice, réglable pendant la séance, record battu signalé à la fin.
const liftKg = (st) => (st.lift && (state.lifts || {})[st.lift]) || 0;
const kgTxt = (k) => `${String(k).replace(".", ",")} kg`;
const seInfo = (st) => [st.label, liftKg(st) ? kgTxt(liftKg(st)) : ""].filter(Boolean).join(" · ");
function sePayload() {
  const S = ui.se;
  return JSON.stringify({ title: S.def.title, kind: S.def.kind, index: S.i, phase: S.phase, end: S.end, seq: S.seq,
    steps: S.def.steps.map((st, i) => ({ t: st.short || st.t, s: seInfo(st), sec: st.sec || 0, rest: st.rest || 0, auto: !!st.auto,
      cue: st.cue || (S.def.kind === "cook" && S.def.steps[i + 1] ? "Ensuite : " + S.def.steps[i + 1].t.slice(0, 70) : ""), br: st.br || "" })) });
}
function seSync(m = "update") { if (ui.se) live(m, { json: sePayload(), notify: document.hidden }); }
function seStop() { clearInterval(seTick); seTick = null; ui.se = null; keepAwake(false); live("end"); }
function seGo(i) {
  const S = ui.se; S.i = Math.max(0, Math.min(S.def.steps.length - 1, i)); S.phase = "step"; S.end = null; S.total = 0; S.rang = false;
  const st = S.def.steps[S.i];
  if (st.auto && st.sec) { S.total = st.sec; S.end = Date.now() + st.sec * 1000; }
}
function seChanged(sound = "select") { const S = ui.se; S.seq++; seSync(); play(sound); render(); window.scrollTo(0, 0); }

function seNext() {
  const S = ui.se; if (!S) return;
  const st = S.def.steps[S.i], last = S.i >= S.def.steps.length - 1;
  if (S.phase === "step") {
    S.done++; vibrate(20); S.flash = Date.now();
    if (st.lift) (S.log = S.log || []).push([st.grp, st.lift, liftKg(st)]);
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
      else if (S.def.steps[S.i].auto) { vibrate([200, 100, 200]); seNext(); }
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
actions.sekg = (el) => {
  const S = ui.se, st = S && S.def.steps[S.i]; if (!st || !st.lift) return;
  state.lifts = state.lifts || {};
  state.lifts[st.lift] = Math.max(0, Math.round((liftKg(st) + Number(el.dataset.v)) * 2) / 2);
  save(); vibrate(10); S.seq++; seSync(); render();
};
actions.sequit = () => { const S = ui.se; if (!S) return; seStop(); S.def.onQuit && S.def.onQuit(S); render(); };

function seRing(left, total, cls = "") {
  return `<div class="rest-ring se-ring ${cls}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" class="bg"/><circle id="se-ring" cx="50" cy="50" r="46" class="fg" stroke-dasharray="289" stroke-dashoffset="${289 * (1 - left / Math.max(1, total))}"/></svg><b id="se-t">${mmss(left)}</b></div>`;
}
function seanceView() {
  const S = ui.se, D = S.def, steps = D.steps, n = steps.length, st = steps[S.i], nx = steps[S.i + 1], last = S.i === n - 1;
  const left = S.end ? Math.max(0, Math.ceil((S.end - Date.now()) / 1000)) : 0, pct = Math.round(((S.i + (S.phase === "rest" ? 1 : 0)) / n) * 100);
  // Bandeau des étapes : ce qui est fait passe en couleur, l'étape en cours brille, le reste attend en gris.
  const doneTo = S.i + (S.phase === "rest" ? 1 : 0), groups = [];
  steps.forEach((x, i) => { const g = x.grp === undefined ? i : x.grp, last = groups[groups.length - 1]; if (last && last.g === g) last.to = i; else groups.push({ g, from: i, to: i, img: x.img, t: x.short || x.t }); });
  const strip = `<div class="se-strip">${groups.map((g) => { const st8 = g.to < doneTo ? "done" : g.from <= S.i ? "cur" : "";
    return `<i class="${st8}">${g.img ? `<img src="${g.img}" alt="" onerror="this.remove()">` : ""}${st8 === "done" ? ico("check") : ""}</i>`; }).join("")}</div>`;
  const head = `<button class="back-link" data-action="sequit">${BACK} ${esc(D.quitLabel || "Quitter")}</button>
    ${strip}<div class="se-bar"><em style="width:${pct}%"></em></div>${S.flash && Date.now() - S.flash < 1200 ? `<div class="se-ok">${ico("check")} Validé</div>` : ""}
    <div class="sys-tag">${esc(D.title).toUpperCase()} · ÉTAPE ${Math.min(n, S.i + (S.phase === "rest" ? 2 : 1))}/${n}</div>`;
  const lock = NATIVE ? `<p class="se-lock">${ico("bolt")} Tu peux verrouiller ton téléphone : l'étape, le chrono et le bouton « Terminé » restent sur l'écran verrouillé.</p>` : "";
  if (S.phase === "rest") {
    const up = steps[S.i + 1];
    return `<div class="tool-view left run se">${head}<section class="rest"><small>REPOS</small>${seRing(left, S.total, "rest")}
      <p class="sub">Ensuite : <b>${esc(up.t)}</b>${seInfo(up) ? ` · ${esc(seInfo(up))}` : ""}</p>
      ${up.br ? `<p class="sub small">${esc(up.br)}</p>` : ""}
      ${up.img ? `<img class="se-peek" src="${up.img}" alt="" onerror="this.remove()">` : ""}
      <div class="cook-nav"><button class="btn ghost" data-action="serest">+20 s</button><button class="btn primary" data-action="senext">Je suis prêt</button></div></section>${lock}</div>`;
  }
  const timer = st.sec ? (S.end ? `<div class="se-timer">${seRing(left, S.total)}<button class="link" data-action="setimeroff">Arrêter le minuteur</button></div>`
    : `<button class="cook-timer ${S.rang ? "rang" : ""}" data-action="setimer">${ico("bolt")} ${S.rang ? "Relancer" : "Lancer"} le minuteur · ${mmss(st.sec)}</button>`) : "";
  return `<div class="tool-view left run se">${head}
    ${st.img ? `<img class="${D.kind === "cook" ? "cook-shot" : "run-shot"}" src="${st.img}" alt="" onerror="this.remove()">` : D.banner || ""}
    ${D.kind === "cook" ? `<p class="cook-step">${esc(st.t)}</p>` : `<h2 class="big-title">${esc(st.t)}</h2>`}
    ${st.label ? `<div class="se-label">${esc(st.label)}</div>` : ""}
    ${st.lift ? `<div class="se-kg"><button data-action="sekg" data-v="-2.5">−</button><div><b>${liftKg(st) ? kgTxt(liftKg(st)) : "Poids ?"}</b><small>${liftKg(st) ? "charge de la série" : "règle ta charge"}</small></div><button data-action="sekg" data-v="2.5">+</button></div>` : ""}
    ${st.cue || st.br ? `<div class="se-cues">${st.cue ? `<p><small>MOUVEMENT</small>${esc(st.cue)}</p>` : ""}${st.br ? `<p><small>SOUFFLE</small>${esc(st.br)}</p>` : ""}</div>` : ""}
    ${st.gear ? `<p class="run-gear">${esc(st.gear)}</p>` : ""}${st.s && !st.cue ? `<p class="sub">${esc(st.s)}</p>` : ""}
    ${timer}
    <button class="btn primary se-done" data-action="senext">${last ? esc(D.doneLabel || "Terminer") : "Terminé"}</button>
    <div class="se-foot">${S.i > 0 ? `<button class="link" data-action="seprev">Étape précédente</button>` : "<span></span>"}
      ${nx ? `<small>Après : ${esc(nx.short || nx.t).slice(0, 48)}${st.rest ? ` · repos ${st.rest} s` : ""}</small>` : ""}</div>
    ${lock}${D.note ? `<p class="sub small">${esc(D.note)}</p>` : ""}</div>`;
}

// Écran de victoire commun aux programmes guidés.
function seReward(tag, title, lines) {
  vibrate([40, 60, 40, 60, 160]); play("levelup");
  const el = document.createElement("div");
  el.className = "levelup sportup";
  el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] ${esc(tag)}</div><div class="lu-title">${esc(title)}</div>
    ${lines.map((l) => `<p class="sub">${l}</p>`).join("")}<small>Touchez pour continuer</small></div>`;
  el.addEventListener("click", () => { el.remove(); checkLevelUp(); });
  document.body.appendChild(el);
}

// ---------- Rituels du matin et du soir ----------
// [titre, consigne, durée en secondes (0 : on valide à la main)]
const RITUALS = {
  am: { title: "Rituel du matin", stat: "DIS", hint: "8 gestes, environ 15 minutes", steps: [
    ["Pieds au sol", "Assieds-toi au bord du lit et pose les deux pieds par terre. Pas de téléphone avant la fin du rituel.", 0],
    ["Un grand verre d'eau", "Ton corps sort de huit heures sans boire. Bois le verre en entier.", 0],
    ["Lumière du jour", "Ouvre grand les rideaux et regarde dehors. La lumière règle ton horloge interne.", 60],
    ["Fais ton lit", "Couette tirée, oreiller en place. Première victoire de la journée.", 0],
    ["Réveil du corps", "10 pompes ou 20 squats, sans forcer, juste pour lancer la machine.", 0],
    ["Douche, finale froide", "Termine ta douche par 30 secondes d'eau froide. Respire lentement, ne retiens pas ton souffle.", 30],
    ["Six respirations lentes", "Inspire 5 secondes par le nez, expire 5 secondes par la bouche.", 60],
    ["Ta priorité du jour", "Écris la seule chose qui rendrait cette journée réussie. Une seule.", 0],
  ] },
  pm: { title: "Rituel du soir", stat: "MEN", hint: "8 gestes, environ 25 minutes", steps: [
    ["Range ton espace", "Cinq minutes chrono pour remettre ta chambre ou ton bureau en ordre.", 300],
    ["Prépare demain", "Vêtements, sac, affaires : tout est posé sur la chaise, prêt.", 0],
    ["Mode nuit", "Active le mode Sommeil de ton téléphone. À la fin du rituel, il dort loin de ton lit.", 0],
    ["Dents et soins du soir", "Deux minutes de brossage, le fil dentaire, puis ta crème.", 120],
    ["Trois victoires", "Note trois choses réussies aujourd'hui, même petites.", 0],
    ["Lecture", "Dix minutes de lecture sur papier. Le minuteur te prévient.", 600],
    ["Respiration lente", "Allongé, une main sur le ventre. Expire plus longtemps que tu inspires.", 120],
    ["Lumière éteinte", "Éteins. Le Système veille, toi tu dors.", 0],
  ] },
};
const ritualDone = (k) => (state.extra || []).some((e) => e.kind === "ritual-" + k && e.date === today());
function ritualDef(k) {
  const R = RITUALS[k];
  return { kind: "ritual", host: "quests", title: R.title, doneLabel: "Rituel accompli", quitLabel: "Quitter le rituel",
    steps: R.steps.map(([t, s, sec], i) => ({ t, s, img: `assets/art/ritual-${k}-${i}.jpg`, sec, auto: sec > 0, rest: 0 })),
    onDone: (S) => {
      const got = awardExtra("ritual-" + k, 25, R.stat, 1), min = Math.max(1, Math.round((Date.now() - S.start) / 60000));
      save(); render();
      seReward(k === "am" ? "RITUEL DU MATIN" : "RITUEL DU SOIR", k === "am" ? "Journée lancée." : "Journée bouclée.",
        [`${R.steps.length} gestes en ${min} minute${min > 1 ? "s" : ""}.`, got ? `<b>+25 XP</b> de ${STATS[R.stat].label}.` : "Déjà compté aujourd'hui."]);
    } };
}
actions.ritual = (el) => { seanceBegin(ritualDef(el.dataset.v)); render(); window.scrollTo(0, 0); };
function ritualCard() {
  const h = new Date().getHours(), now = h < 14 ? "am" : "pm";
  return `<section class="card rituals"><small>RITUELS GUIDÉS</small><div class="rit-row">${["am", "pm"].map((k) => { const R = RITUALS[k], done = ritualDone(k);
    return `<button class="rit ${k === now ? "now" : ""} ${done ? "done" : ""}" data-action="ritual" data-v="${k}"><img src="assets/art/ritual-${k}-${k === "am" ? 2 : 7}.jpg" alt="" onerror="this.remove()"><span><b>${R.title}</b><em>${done ? `${ico("check")} Accompli aujourd'hui` : R.hint}</em></span></button>`; }).join("")}</div></section>`;
}

// ---------- Look : routine guidée ----------
function lookDef() {
  const st = (t, s, k, o = {}) => ({ t, s, img: `assets/art/look-day-${k}.jpg`, sec: 0, rest: 0, ...o });
  return { kind: "look", title: "Routine Look", doneLabel: "Routine terminée", quitLabel: "Quitter la routine", steps: [
    st("Nettoyant doux", "Visage rincé à l'eau tiède, nettoyant en petits cercles pendant une minute, puis rinçage.", 0, { sec: 60, auto: true }),
    st("Sèche sans frotter", "Tamponne avec une serviette propre.", 0),
    st("Crème hydratante", "Une noisette, étalée du centre du visage vers l'extérieur.", 0),
    st("Écran solaire", "SPF 30 ou plus sur le visage et le cou, même s'il fait gris.", 1),
    st("Anges au mur", "Dos, tête et bras collés au mur : monte et descends les bras 10 fois.", 2, { label: "Série 1 sur 2", short: "Anges au mur · série 1/2", rest: 30 }),
    st("Anges au mur", "Même mouvement, lentement, sans décoller le bas du dos.", 2, { label: "Série 2 sur 2", short: "Anges au mur · série 2/2" }),
    st("Rentrées du menton", "10 fois : recule le menton à l'horizontale, sans baisser la tête.", 2),
    st("Brossage des dents", "Deux minutes, toutes les faces. Le minuteur s'occupe du temps.", 3, { sec: 120, auto: true }),
    st("Tenue du jour", "Vêtements à ta taille, sans plis, chaussures propres.", 4),
  ], onDone: () => {
    state.look = { date: today(), done: LOOK_DAILY.map((_, k) => k) };
    const got = awardExtra("look", 15, "SOC", 1);
    save(); render();
    seReward("LOOK", "Aura rayonnante.", ["Les 5 gestes du jour sont cochés.", got ? "<b>+15 XP</b> de Lien." : "Déjà compté aujourd'hui."]);
  } };
}
actions.lookguide = () => { seanceBegin(lookDef()); render(); window.scrollTo(0, 0); };

// ---------- Focus : blocs guidés façon Pomodoro ----------
function focusDef(n, min) {
  const steps = Array.from({ length: n }, (_, i) => ({ t: `Bloc de focus ${i + 1} sur ${n}`, short: `Focus ${i + 1}/${n}`, s: "Une seule tâche. Téléphone face cachée, notifications coupées.",
    img: "assets/art/tool-focus.jpg", sec: min * 60, auto: true, rest: i < n - 1 ? 300 : 0 }));
  const award = (S) => { const m = S.done * min; if (m) awardExtra("focus", m, "DIS", 3, { min: m }); save(); render(); return m; };
  return { kind: "focus", title: "Focus guidé", doneLabel: "Dernier bloc terminé", quitLabel: "Arrêter le focus", steps,
    note: "Entre deux blocs, cinq minutes de pause : lève-toi, bois, regarde au loin.",
    onDone: (S) => { const m = award(S); seReward("FOCUS", `${m} minutes de concentration.`, [`${n} blocs sans lâcher.`, `<b>+${m} XP</b> de Discipline (3 sessions comptées par jour).`]); },
    onQuit: (S) => { if (S.done) { const m = award(S); toast(`${S.done} bloc${S.done > 1 ? "s" : ""} gardé${S.done > 1 ? "s" : ""} · ${m} min`); } } };
}
actions.focusguide = () => { seanceBegin(focusDef(4, 25)); render(); window.scrollTo(0, 0); };

// ---------- Widget : missions cochées depuis l'écran d'accueil ----------
async function widgetPending() {
  if (!NATIVE || !state || !window.Capacitor.nativePromise) return;
  const r = await window.Capacitor.nativePromise("WidgetBridge", "pending", {}).catch(() => null);
  const d = today(), all = questsFor(d);
  for (const key of (r && r.ids) || []) {
    const [day, id] = key.split("|"), q = all.find((x) => x.id === id);
    if (day === d && q && !doneOn(d).includes(id)) completeQuest(null, q);
  }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(widgetPending, 400); });
setTimeout(widgetPending, 2500);
