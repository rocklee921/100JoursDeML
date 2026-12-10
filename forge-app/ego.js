// SOUL LEVELING — outil Comportement : un scénario interactif par jour pour dompter l'ego (données dans ego-data.js).
const EGO_THEMES = {
  humilite: ["Humilité", "Contre l'orgueil"], colere: ["Calme", "Contre la colère"], empathie: ["Empathie", "Contre l'indifférence"],
  honnetete: ["Honnêteté", "Contre le mensonge"], respect: ["Respect", "Contre le mépris"], jalousie: ["Bienveillance", "Contre la jalousie"],
  courage: ["Courage", "Contre la lâcheté"], patience: ["Patience", "Contre l'impulsivité"], generosite: ["Générosité", "Contre l'égoïsme"],
  responsabilite: ["Responsabilité", "Contre les excuses"],
};
const EGO_LEVELS = [[0, "Novice"], [3, "Éveillé"], [8, "Solide"], [15, "Exemplaire"], [25, "Maître"]];
// Verdicts selon le karma total des deux choix : [minimum, titre, phrase].
const EGO_VERDICTS = [[3, "Voie du sage", "Tu as agi comme la personne que tu veux devenir."], [1, "Bon réflexe", "Tu as pris la bonne direction, sans aller au bout."],
  [-1, "Ego en embuscade", "Rien de grave, mais l'ego a tenu le volant un instant."], [-9, "L'ego a gagné", "Aujourd'hui il a parlé à ta place. Demain tu le verras venir."]];
const egoList = () => [...EGO_SCENARIOS].sort((a, b) => a.id - b.id);
const egoState = () => (state.ego = state.ego || { done: {}, last: "", streak: 0, pts: {}, acts: {} });
// L'image patience-2 montre des baskets trop proches d'une marque : on prend la 1 à la place.
const egoImg = (s) => `assets/art/ego-${s.theme}-${s.theme === "patience" && s.img === 2 ? 1 : s.img}.jpg`;
const egoLevel = (n) => [...EGO_LEVELS].reverse().find(([m]) => n >= m);
const egoVerdict = (k) => EGO_VERDICTS.find(([m]) => k >= m);
// Le scénario du jour est le premier jamais joué ; un seul nouveau par jour.
function egoToday() {
  const E = egoState(), list = egoList(), next = list.find((s) => !E.done[s.id]);
  return { next, locked: E.last === today(), count: Object.keys(E.done).length, total: list.length };
}
const karmaTag = (k) => `<span class="karma ${k > 0 ? "up" : k < 0 ? "down" : ""}">${k > 0 ? `+${k} Sagesse` : k < 0 ? `${k} Ego` : "Neutre"}</span>`;
actions.egoplay = (el) => { const id = Number(el.dataset.v); ui.ego = { id, step: 0, c1: null, c2: null, replay: !!egoState().done[id] }; play("system"); render(); window.scrollTo(0, 0); };
actions.egopick = (el) => {
  const P = ui.ego, i = Number(el.dataset.v); if (!P) return;
  if (P.step === 0) { P.c1 = i; P.step = 1; } else if (P.step === 1) { P.c2 = i; P.step = 2; egoFinish(); }
  vibrate(15); play("select"); render(); window.scrollTo(0, 0);
};
function egoFinish() {
  const P = ui.ego, s = EGO_SCENARIOS.find((x) => x.id === P.id), c = s.choices[P.c1], k = c.k + c.next.opts[P.c2].k;
  P.k = k;
  if (P.replay) return;
  const E = egoState(), d = today();
  E.done[s.id] = { k, d };
  E.streak = E.last === ymd(new Date(Date.now() - 864e5)) ? E.streak + 1 : 1; E.last = d;
  E.pts[s.theme] = (E.pts[s.theme] || 0) + 1 + Math.max(0, k);
  awardExtra("ego", 15 + Math.max(0, k) * 5, "MEN", 1); save();
}
actions.egoact = (el) => { const E = egoState(), id = el.dataset.v; if (E.acts[id]) return; E.acts[id] = today(); awardExtra("ego-act", 10, "SOC", 2); play("system"); save(); render(); };
actions.egoquit = () => { ui.ego = null; render(); window.scrollTo(0, 0); };
function egoPlayView() {
  const P = ui.ego, s = EGO_SCENARIOS.find((x) => x.id === P.id), [tn] = EGO_THEMES[s.theme], E = egoState();
  const c1 = P.c1 === null ? null : s.choices[P.c1], c2 = P.c2 === null ? null : c1.next.opts[P.c2];
  const panel = `<figure class="ego-panel"><img src="${egoImg(s)}" alt=""><figcaption><small>${esc(s.place)}</small><b>${esc(s.title)}</b></figcaption><span class="ego-theme">${tn.toUpperCase()}</span></figure>`;
  const steps = `<div class="cook-dots">${[0, 1, 2].map((i) => `<i class="${i < P.step ? "done" : i === P.step ? "cur" : ""}"></i>`).join("")}</div>`;
  const opts = (list) => `<div class="options ego-opts">${list.map((o, i) => `<button class="opt" data-action="egopick" data-v="${i}"><span>${esc(o.t)}</span></button>`).join("")}</div>`;
  let body;
  if (P.step === 0) body = `<p class="ego-scene">${esc(s.scene)}</p><small class="game-count">QUE FAIS-TU ?</small>${opts(s.choices)}`;
  else if (P.step === 1) body = `<div class="ego-log"><small>TON CHOIX</small><p>${esc(c1.t)}</p></div>
    <div class="ego-result"><p>${esc(c1.r)}</p>${karmaTag(c1.k)}</div>
    <p class="ego-scene">${esc(c1.next.q)}</p><small class="game-count">ET MAINTENANT ?</small>${opts(c1.next.opts)}`;
  else {
    const [, vt, vs] = egoVerdict(P.k), best = Math.max(...s.choices.map((c) => c.k + Math.max(...c.next.opts.map((o) => o.k))));
    body = `<div class="ego-log"><small>TES CHOIX</small><p>${esc(c1.t)}</p><p>${esc(c2.t)}</p></div>
      <div class="ego-result"><p>${esc(c2.r)}</p>${karmaTag(c2.k)}</div>
      <section class="card ego-verdict v${P.k >= 3 ? 3 : P.k >= 1 ? 2 : P.k >= -1 ? 1 : 0}"><small>VERDICT DU SYSTÈME</small><b>${vt}</b><p>${vs}</p>
        <em>Karma de la scène : ${P.k > 0 ? "+" : ""}${P.k} sur ${best} possible</em></section>
      <section class="card ego-moral"><small>LA LEÇON</small><p>${esc(s.moral)}</p></section>
      <section class="card ego-act"><small>DÉFI RÉEL DU JOUR</small><p>${esc(s.act)}</p>
        ${E.acts[s.id] ? `<p class="art-done">${ico("check")} Défi relevé.</p>` : `<button class="btn primary" data-action="egoact" data-v="${s.id}">Je l'ai fait (+10 XP)</button>`}</section>
      ${P.k < best ? `<button class="btn ghost" data-action="egoplay" data-v="${s.id}">Rejouer pour trouver la meilleure voie</button>` : ""}
      <button class="btn ${P.k < best ? "link" : "ghost"}" data-action="egoquit">Retour</button>`;
  }
  return `<div class="tool-view left ego"><button class="back-link" data-action="egoquit">${BACK} Comportement</button>${panel}${steps}${body}</div>`;
}
function viewEgo() {
  if (ui.ego) return egoPlayView();
  const E = egoState(), T = egoToday(), list = egoList(), s = T.next;
  const wise = Object.values(E.done).reduce((n, x) => n + Math.max(0, x.k), 0), ego = Object.values(E.done).reduce((n, x) => n + Math.max(0, -x.k), 0), pct = wise + ego ? Math.round((wise / (wise + ego)) * 100) : 50;
  const streak = E.last && diffDays(E.last, today()) <= 1 ? E.streak : 0, last = list.filter((x) => E.done[x.id]).sort((a, b) => (E.done[b.id].d || "").localeCompare(E.done[a.id].d || ""));
  const pending = last.find((x) => !E.acts[x.id]);
  return `<div class="tool-view left ego"><div class="sys-tag">[SYSTÈME] COMPORTEMENT</div><h2 class="big-title">Dompte ton ego.</h2>
    <p class="sub">Un scénario par jour pendant 100 jours. Tu choisis, tu vois les conséquences, tu retiens la leçon.</p>
    <section class="card ego-karma"><div class="ek-top"><span><small>EGO</small><b>${ego}</b></span><span class="ek-mid"><small>SCÉNARIO</small><b>${T.count}/${T.total}</b></span><span><small>SAGESSE</small><b>${wise}</b></span></div>
      <i class="ek-bar"><em style="width:${pct}%"></em></i>
      <p class="sub small">${T.count ? `${pct} % de tes choix vont vers la sagesse.` : "Ta balance est vide. Ton premier choix la fera pencher."}${streak ? ` Série de ${streak} jour${streak > 1 ? "s" : ""}.` : ""}</p></section>
    ${s ? `<section class="ego-day ${T.locked ? "locked" : ""}"><figure class="ego-panel"><img src="${egoImg(s)}" alt=""><figcaption><small>${T.locked ? "PROCHAINE LEÇON · DEMAIN" : `LEÇON DU JOUR · ${T.count + 1}/${T.total}`}</small><b>${T.locked ? "Scénario scellé" : esc(s.title)}</b></figcaption><span class="ego-theme">${EGO_THEMES[s.theme][0].toUpperCase()}</span></figure>
      ${T.locked ? `<p class="sub small">Tu as déjà vécu ta leçon aujourd'hui. Le prochain scénario s'ouvre à minuit.</p>` : `<button class="btn primary" data-action="egoplay" data-v="${s.id}">Vivre le scénario</button>`}</section>`
      : `<section class="card"><h3>Les 100 scénarios sont terminés.</h3><p class="sub">Rejoue ceux où l'ego a gagné pour trouver la meilleure voie.</p></section>`}
    ${pending ? `<section class="card ego-act"><small>DÉFI RÉEL EN ATTENTE · ${esc(pending.title)}</small><p>${esc(pending.act)}</p><button class="btn ghost" data-action="egoact" data-v="${pending.id}">Je l'ai fait (+10 XP)</button></section>` : ""}
    <h3 class="j-past-title">Tes 10 vertus</h3>
    <div class="virtues">${Object.entries(EGO_THEMES).map(([k, [name, against]]) => { const n = E.pts[k] || 0, lv = egoLevel(n), nx = EGO_LEVELS.find(([m]) => m > n);
      return `<div class="virtue ${n ? "" : "off"}"><img src="assets/art/ego-${k}-${k === "patience" ? 3 : 2}.jpg" alt="" loading="lazy"><b>${name}</b><small>${lv[1]}</small><i class="pg-bar"><em style="width:${nx ? Math.round(((n - lv[0]) / (nx[0] - lv[0])) * 100) : 100}%"></em></i><em>${against}</em></div>`; }).join("")}</div>
    ${last.length ? `<h3 class="j-past-title">Ton parcours</h3><div class="ego-past">${last.slice(0, 30).map((x) => `<button data-action="egoplay" data-v="${x.id}"><img src="${egoImg(x)}" alt="" loading="lazy"><span><b>${esc(x.title)}</b><small>${EGO_THEMES[x.theme][0]} · ${egoVerdict(E.done[x.id].k)[1]}</small></span>${karmaTag(E.done[x.id].k)}</button>`).join("")}</div>` : ""}
    <p class="sub small">Ces scénarios entraînent ton jugement. Ils ne remplacent pas un professionnel si tu traverses une période difficile.</p></div>`;
}
