// ---------- Les 3 missions prioritaires du jour ----------
// Chaque jour, le Système choisit 3 quêtes parmi les tiennes : une pour ton objectif, une pour ton point faible,
// une selon le chapitre en cours. Elles seules décident si la journée est réussie ; les autres sont des bonus.
// Le choix est enregistré pour le jour : il ne change plus, et les journées passées gardent leur ancienne règle.
const PRIO_SLOTS = ["OBJECTIF", "POINT FAIBLE", "CHAPITRE"];
const CHAPTER_PICK = [
  ["Une habitude simple pour lancer la machine.", (L) => [...L].sort((a, b) => a.xp - b.xp)[0]],
  ["La discipline d'abord, pour tenir le rythme.", (L) => L.find((q) => q.stat === "DIS") || L[0]],
  ["Celle que tu as le plus évitée ces deux dernières semaines.", (L) => [...L].sort((a, b) => questDone14(a.id) - questDone14(b.id))[0]],
  ["La plus exigeante, pour viser plus haut.", (L) => [...L].sort((a, b) => b.xp - a.xp)[0]],
  ["Un deuxième pas vers ton objectif.", (L) => L.find((q) => q.id.startsWith("g-") || q.id === "dream") || [...L].sort((a, b) => b.xp - a.xp)[0]],
];
function questDone14(id) { let n = 0; for (let k = 1; k <= 14; k++) if (doneOn(addDays(today(), -k)).includes(id)) n++; return n; }
function prioPick(d) {
  const a = state.answers || {}, L = questsFor(d).filter((q) => !q.event), pick = [], why = [];
  if (L.length <= 3) return { ids: L.map((q) => q.id), why: L.map(() => "") };
  const take = (q, w) => { if (q && !pick.includes(q.id)) { pick.push(q.id); why.push(w); return true; } return false; };
  const rest = () => L.filter((q) => !pick.includes(q.id));
  // 1. Objectif : la quête liée à ton domaine prioritaire, puis à ton rêve, sinon la plus exigeante.
  const dom = (a.focus || [])[0], goal = L.find((q) => q.id === "g-" + dom) || L.find((q) => q.id.startsWith("g-")) || L.find((q) => q.id === "dream") || mainMissionOf(L);
  take(goal, goal.id.startsWith("g-") || goal.id === "dream" ? "Elle sert directement ton objectif d'inscription." : "Ta quête la plus importante du jour.");
  // 2. Point faible : l'attribut le plus bas de ton profil.
  const weak = weakestAxis(profileScores(a)), byWeak = rest().find((q) => q.stat === weak);
  const second = (a.focus || []).slice(1).map((f) => rest().find((q) => q.id === "g-" + f)).find(Boolean);
  const hist = Object.keys(state.log || {}).length >= 7;
  if (byWeak) take(byWeak, `Elle travaille ton point faible : ${STATS[weak].label}.`);
  else if (second) take(second, "Elle sert ton deuxième objectif d'inscription.");
  else { const w = [...rest()].sort((x, y) => questDone14(x.id) - questDone14(y.id))[0]; take(w, hist ? "Celle que tu fais le moins souvent." : "Une quête de ton programme à installer."); }
  // 3. Chapitre : ce que le chapitre en cours entraîne.
  const [txt, fn] = CHAPTER_PICK[chapterIndex()];
  take(fn(rest()) || rest()[0], txt);
  return { ids: pick, why };
}
// Les missions du jour, figées une fois choisies ; null pour les journées d'avant cette règle.
function prioOf(d) {
  if (!state || !state.prioFrom || d < state.prioFrom) return null;
  state.prio = state.prio || {};
  if (!state.prio[d]) {
    if (d !== today()) return null;
    state.prio[d] = prioPick(d);
    for (const k of Object.keys(state.prio).sort().slice(0, -120)) delete state.prio[k];
    setTimeout(save, 0);
  }
  return state.prio[d].ids;
}
const prioLeft = (d = today()) => { const P = prioOf(d); return P ? P.filter((id) => !doneOn(d).includes(id)).length : Math.max(0, needed(d) - doneOn(d).length); };
// Mise en place : si des quêtes sont déjà validées aujourd'hui, la nouvelle règle commence demain, pour ne rien retirer.
if (state && !state.prioFrom) { state.prioFrom = doneOn(today()).length ? addDays(today(), 1) : today(); save(); }

// Remplacer une mission inadaptée : une fois par mission et par jour, par la quête suivante la plus pertinente.
actions.prioswap = (el) => {
  const d = today(), P = state.prio && state.prio[d], k = Number(el.dataset.v); if (!P) return;
  P.swapped = P.swapped || [];
  if (P.swapped.includes(k)) return toast("Cette mission a déjà été remplacée aujourd'hui.");
  const cand = questsFor(d).filter((q) => !q.event && !P.ids.includes(q.id) && !doneOn(d).includes(q.id)).sort((a, b) => questDone14(b.id) - questDone14(a.id));
  if (!cand.length) return toast("Aucune autre quête disponible aujourd'hui.");
  P.ids[k] = cand[0].id; P.why[k] = "Mission de remplacement, choisie par toi."; P.swapped.push(k);
  save(); vibrate(15); render();
};
// Tableau des missions : les 3 priorités en tête, puis les bonus.
const missionBoardFlat = missionBoard;
missionBoard = function (todo) {
  const d = today(), P = prioOf(d);
  if (!P) return missionBoardFlat(todo);
  const info = state.prio[d], done = doneOn(d), byId = (id) => questsFor(d).find((q) => q.id === id);
  const prios = P.map((id, k) => {
    const q = byId(id); if (!q) return "";
    const ok = done.includes(id);
    return `<div class="prio ${ok ? "done" : ""}"><div class="prio-tag"><small>${(info.slots || PRIO_SLOTS)[k]}</small>${info.why[k] ? `<em>${esc(info.why[k])}</em>` : ""}${!ok && !(info.swapped || []).includes(k) ? `<button class="link" data-action="prioswap" data-v="${k}">Remplacer</button>` : ""}</div>${ok ? `<div class="prio-done">${ico("check")} ${esc(q.title)}</div>` : questCard(q)}</div>`;
  }).join("");
  const bonus = todo.filter((q) => !P.includes(q.id));
  const n = P.filter((id) => done.includes(id)).length;
  const html = missionBoardFlat(bonus).replace('<h3 class="m-tag">MISSIONS SECONDAIRES</h3>', '<h3 class="m-tag">BONUS · XP EN PLUS, SANS OBLIGATION</h3>');
  return `<h3 class="m-tag main prio-h">◆ TES 3 MISSIONS PRIORITAIRES · ${n}/${P.length}</h3><div class="prios">${prios}</div>${html}`;
};
