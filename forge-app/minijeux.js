// ---------- Mini-jeux solo de l'Arène : le Tribunal des Ombres et le Labyrinthe mental ----------

// ===== Le Tribunal des Ombres : un seul témoignage ment, trouve-le grâce aux faits et aux autres témoins =====
// Chaque affaire est générée pour qu'un seul témoignage contredise le reste : les vrais sont toujours confirmés deux fois.
const TB_NAMES = ["Yanis", "Léa", "Karim", "Inès", "Tom", "Aïcha", "Lucas", "Fatou", "Mehdi"];
const TB_PLACES = ["la forge", "la taverne", "le moulin", "le temple", "le marché", "le puits", "la bibliothèque"];
const TB_LOOT = ["la lanterne d'argent", "la clé du grenier", "le registre du maire", "la bourse du marchand", "le pendentif de la prêtresse", "la carte des souterrains"];
const tbAt = (p) => (p.startsWith("le ") ? "au " + p.slice(3) : "à " + p);
function tbCase(level, seed = Math.random) {
  const pick = (a) => a[(seed() * a.length) | 0], shuf = (a) => [...a].sort(() => seed() - 0.5);
  const n = Math.min(5, 3 + Math.floor(level / 2)), names = shuf(TB_NAMES).slice(0, n), places = shuf(TB_PLACES), crime = places[0], loot = pick(TB_LOOT), T = 20 + ((seed() * 4) | 0);
  const c = (seed() * n) | 0, culprit = names[c], inno = names.filter((_, i) => i !== c);
  const say = {}; names.forEach((x) => (say[x] = []));
  const facts = [`${loot[0].toUpperCase() + loot.slice(1)} a disparu ${tbAt(crime)} vers ${T} h.`];
  // Les innocents : deux d'entre eux se servent d'alibi l'un à l'autre, les autres sont ailleurs.
  const [p1, p2] = inno, pairPlace = places[1];
  say[p1].push(`À ${T} h, j'étais ${tbAt(pairPlace)} avec ${p2}.`);
  say[p2].push(`À ${T} h, j'étais ${tbAt(pairPlace)} avec ${p1}.`);
  inno.slice(2).forEach((x, k) => say[x].push(`À ${T} h, j'étais ${tbAt(places[2 + k])}, des voisins m'ont vu.`));
  const type = pick(["closed", "pair", "seen"]);
  let lie;
  if (type === "closed") {
    const shut = places[5]; facts.push(`${shut[0].toUpperCase() + shut.slice(1)} n'a pas ouvert de la soirée : la clé est restée chez le maire.`);
    lie = `À ${T} h, j'étais ${tbAt(shut)}, tranquille, je n'ai vu personne.`;
  } else if (type === "pair") {
    lie = `À ${T} h, j'étais ${tbAt(places[6])} avec ${p1}.`;
    if (inno[2]) say[inno[2]].push(`En passant ${tbAt(pairPlace)}, j'ai vu ${p1} et ${p2} ensemble.`);
    else facts.push(`L'aubergiste confirme que ${p1} et ${p2} étaient ${tbAt(pairPlace)} toute la soirée.`);
  } else {
    lie = `Je n'ai pas quitté ${places[6]} de la soirée.`;
    say[p1].push(`En rentrant, j'ai aperçu ${culprit} qui marchait vers ${crime}.`);
    if (inno[2]) say[inno[2]].push(`Vers ${T} h, j'ai entendu la voix de ${culprit} près ${crime.startsWith("le ") ? "du " + crime.slice(3) : "de " + crime}.`);
    else facts.push(`Le veilleur de nuit a vu ${culprit} près ${crime.startsWith("le ") ? "du " + crime.slice(3) : "de " + crime} vers ${T} h.`);
  }
  say[culprit].push(lie);
  // Une phrase vraie de plus chacun, pour brouiller les pistes sans créer de contradiction.
  const filler = [`Ensuite, retour à la maison vers ${T + 1} h.`, "Je ne connais pas bien le marchand.", "Il pleuvait, les rues étaient presque vides.", "J'ai entendu la cloche du temple sonner l'heure.", "Je n'aime pas qu'on m'accuse sans preuve."];
  names.forEach((x) => say[x].push(pick(filler)));
  const lines = []; names.forEach((x) => shuf(say[x]).forEach((t) => lines.push({ who: x, t, lie: x === culprit && t === lie })));
  return { level, names, facts: shuf(facts), lines, culprit, lieText: lie, type, loot, crime, tries: 3, found: false };
}
const tbState = () => (state.tribunal = state.tribunal || { solved: 0, best: 0 });
actions.tbstart = () => { const S = tbState(); ui.tb = tbCase(S.solved); play("system"); render(); window.scrollTo(0, 0); };
actions.tbobj = (el) => {
  const C = ui.tb, L = C.lines[Number(el.dataset.v)]; if (C.found || !C.tries) return;
  if (L.lie) {
    C.found = true; const S = tbState(); S.solved++; S.best = Math.max(S.best, C.level + 1);
    awardExtra("tribunal", 20, "SAV", 1); save(); play("levelup"); vibrate([40, 60, 120]);
  } else { C.tries--; C.wrong = Number(el.dataset.v); play("error"); vibrate([30, 40, 30]); }
  render();
};
const TB_WHY = { closed: "Le lieu de son alibi était fermé toute la soirée.", pair: "Les deux personnes de son alibi étaient ensemble ailleurs, et un témoin le confirme.", seen: "Deux témoignages le placent près du lieu du vol." };
function tbView() {
  const C = ui.tb, S = tbState(), cast = castOf(C.names.map((n, i) => ({ id: i, name: n })), -1);
  const head = `<button class="back-link" data-action="arena" data-v="">${BACK} Arène</button><div class="sys-tag">[TRIBUNAL DES OMBRES] AFFAIRE ${S.solved + (C.found ? 0 : 1)} · ${C.names.length} SUSPECTS</div>`;
  const facts = `<section class="tb-facts"><small>LES FAITS</small>${C.facts.map((f) => `<p>${ico("check")} ${esc(f)}</p>`).join("")}</section>`;
  const byWho = C.names.map((n, i) => `<div class="tb-suspect ${C.found && n === C.culprit ? "guilty" : ""}"><img src="assets/art/char-${cast[i]}.png" alt=""><div><b>${esc(n)}</b>${C.lines.map((L, k) => (L.who === n ? `<button class="tb-line ${C.wrong === k ? "wrong" : ""} ${C.found && L.lie ? "lie" : ""}" data-action="tbobj" data-v="${k}" ${C.found || !C.tries ? "disabled" : ""}>« ${esc(L.t)} »</button>` : "")).join("")}</div></div>`).join("");
  const status = C.found ? `<section class="tb-verdict won"><small>OBJECTION ACCEPTÉE</small><b>${esc(C.culprit)} a menti.</b><p>${TB_WHY[C.type]} Objet retrouvé : ${esc(C.loot)}. +20 XP de Savoir, une fois par jour.</p><button class="btn primary" data-action="tbstart">Affaire suivante</button></section>`
    : !C.tries ? `<section class="tb-verdict"><small>AFFAIRE CLASSÉE</small><b>Le coupable était ${esc(C.culprit)}.</b><p>${TB_WHY[C.type]} Relis ses mots : « ${esc(C.lieText)} »</p><button class="btn primary" data-action="tbstart">Nouvelle affaire</button></section>`
    : `<p class="tb-help">Un seul témoignage ment. Touche-le pour faire objection. ${"◆".repeat(C.tries)} ${C.tries} objection${C.tries > 1 ? "s" : ""} restante${C.tries > 1 ? "s" : ""}.${C.wrong !== undefined ? " Ce témoignage tient : il est confirmé ailleurs." : ""}</p>`;
  return `<div class="tool-view left tb">${head}${facts}${status}<div class="tb-list">${byWho}</div>
    <p class="sub small">Entraîne l'esprit critique : comparer les versions, chercher ce qui ne colle pas, ne pas accuser sans preuve.</p></div>`;
}

// ===== Le Labyrinthe mental : retenir des runes qui s'allument, de plus en plus nombreuses =====
const lbState = () => (state.laby = state.laby || { best: 0, games: 0 });
let lbTimer = null;
function lbRound() {
  const G = ui.lb, size = G.level < 4 ? 3 : G.level < 9 ? 4 : 5, count = Math.min(size * size - 2, 2 + G.level);
  const cells = Array.from({ length: size * size }, (_, i) => i).sort(() => Math.random() - 0.5).slice(0, count);
  Object.assign(G, { size, target: cells, picked: [], phase: "show", miss: 0 });
  render();
  clearTimeout(lbTimer);
  lbTimer = setTimeout(() => { if (ui.lb === G) { G.phase = "play"; render(); } }, 900 + count * 350);
}
actions.lbstart = () => { ui.arena = null; ui.tb = null; ui.lb = { level: 1, lives: 3 }; play("system"); lbRound(); };
actions.lbcell = (el) => {
  const G = ui.lb; if (!G || G.phase !== "play") return;
  const i = Number(el.dataset.v); if (G.picked.includes(i)) return;
  G.picked.push(i);
  if (!G.target.includes(i)) { G.miss++; vibrate([30, 40, 30]); play("error"); }
  else { vibrate(8); play("select"); }
  const hits = G.picked.filter((x) => G.target.includes(x)).length;
  if (G.miss >= 2) { G.lives--; G.phase = "fail"; render(); return setTimeout(() => (G.lives > 0 ? lbRound() : lbEnd()), 1100); }
  if (hits === G.target.length) { G.phase = "win"; render(); G.level++; return setTimeout(lbRound, 700); }
  render();
};
function lbEnd() {
  const G = ui.lb, S = lbState(), reached = G.level - 1;
  S.games++; const record = reached > S.best; S.best = Math.max(S.best, reached);
  if (reached >= 5) awardExtra("labyrinthe", 15, "MEN", 1);
  G.phase = "end"; G.record = record; save(); play(record ? "levelup" : "system"); render();
}
actions.lbquit = () => { clearTimeout(lbTimer); ui.lb = null; render(); };
function lbView() {
  const G = ui.lb, S = lbState();
  const head = `<button class="back-link" data-action="lbquit">${BACK} Arène</button><div class="sys-tag">[LABYRINTHE MENTAL] ${G.phase === "end" ? "FIN" : `SALLE ${G.level}`}</div>`;
  if (G.phase === "end") return `<div class="tool-view left lb">${head}<section class="tb-verdict ${G.level - 1 >= 5 ? "won" : ""}"><small>${G.record ? "NOUVEAU RECORD" : "FIN DU PARCOURS"}</small><b>Salle ${G.level - 1} atteinte</b><p>Record : salle ${S.best}. ${G.level - 1 >= 5 ? "+15 XP de Mental, une fois par jour." : "Atteins la salle 5 pour gagner de l'XP."}</p>
    <button class="btn primary" data-action="lbstart">Rejouer</button><button class="btn ghost" data-action="lbquit">Retour</button></section></div>`;
  const msg = G.phase === "show" ? "Mémorise les runes allumées…" : G.phase === "win" ? "Parfait. La porte s'ouvre." : G.phase === "fail" ? "Le labyrinthe se referme. Une vie perdue." : `Touche les ${G.target.length} runes. Deux erreurs ferment la salle.`;
  const grid = Array.from({ length: G.size * G.size }, (_, i) => {
    const t = G.target.includes(i), p = G.picked.includes(i), cls = G.phase === "show" && t ? "lit" : p ? (t ? "ok" : "ko") : (G.phase === "fail" && t ? "missed" : "");
    return `<button class="lb-cell ${cls}" data-action="lbcell" data-v="${i}"><i></i></button>`;
  }).join("");
  return `<div class="tool-view left lb">${head}<div class="lb-top"><span>${"◆".repeat(G.lives)}${"◇".repeat(3 - G.lives)}</span><span>Record : salle ${S.best}</span></div>
    <p class="lb-msg">${msg}</p><div class="lb-grid" style="--n:${G.size}">${grid}</div>
    <p class="sub small">Entraîne la mémoire de travail : une compétence utile pour apprendre, réviser et rester concentré.</p></div>`;
}

// ===== Branchement dans l'Arène =====
const viewArenaMini = viewArena;
viewArena = function () {
  if (ui.arena === "tribunal") { if (!ui.tb) actions.tbstart(); return tbView(); }
  if (ui.lb) return lbView();
  return viewArenaMini().replace('<button class="arena-card" data-action="program" data-v="games">', `<button class="arena-card" data-action="arena" data-v="tribunal"><img src="assets/art/om-oracle.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>LOGIQUE · SOLO</small><b>Le Tribunal des Ombres</b><em>Un seul témoin ment. Trouve-le.</em></div></button>
    <button class="arena-card" data-action="lbstart"><img src="assets/art/tool-revision.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>MÉMOIRE · SOLO</small><b>Le Labyrinthe mental</b><em>Retiens les runes, salle après salle.</em></div></button>
    <button class="arena-card" data-action="program" data-v="games">`);
};
const arenaMini = actions.arena;
actions.arena = (el) => { ui.tb = null; ui.lb = null; clearTimeout(lbTimer); arenaMini(el); };
