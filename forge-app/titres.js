// ---------- Combat du jour en phases, Gardien de la semaine, titres et auras ----------
// Les dégâts viennent uniquement des quêtes validées (une fois chacune) : cliquer ne fait rien perdre au boss.

// [phase II, phase III] par boss du jour (index = jour de la semaine) : sa capacité, et la parade concrète.
const BOSS_PHASES = [
  [["Murmure du renoncement", "Pare-le : valide ta quête la plus courte maintenant."], ["Dernier rempart", "Pare-le : une seule quête de plus et il tombe."]],
  [["Poids des chaînes", "Pare-le : commence n'importe quelle tâche pendant 5 minutes."], ["Racines de pierre", "Pare-le : lève-toi et fais la prochaine action, sans réfléchir."]],
  [["Écho du doute", "Pare-le : note une chose déjà réussie aujourd'hui."], ["Ombre du passé", "Pare-le : agis avant que la pensée ne revienne."]],
  [["Tête de la notification", "Pare-la : téléphone en mode Concentration pendant ta prochaine quête."], ["Tête du défilement", "Pare-la : ferme l'appli qui t'aspire et termine une quête."]],
  [["Contrat du « plus tard »", "Pare-le : fais la quête maintenant, même en version courte."], ["Excuse en or", "Pare-le : distingue la vraie contrainte de l'excuse, puis agis."]],
  [["Étreinte de fatigue", "Pare-la : choisis la quête la moins exigeante, mais fais-la."], ["Sommeil de plomb", "Pare-le : un verre d'eau, deux minutes de lumière, puis une quête."]],
  [["Tempête sans plan", "Pare-la : écris les deux quêtes qui restent et l'heure où tu les fais."], ["Brasier du désordre", "Pare-le : range ton espace cinq minutes, puis termine."]],
];
const dayProgressFlat = dayProgress;
dayProgress = function () {
  const html = dayProgressFlat(), B = bossState(), i = bossIndex();
  if (B.dead) return html;
  const ratio = B.hits / Math.max(1, B.max), ph = ratio >= 2 / 3 ? 2 : ratio >= 1 / 3 ? 1 : 0, ab = ph ? BOSS_PHASES[i][ph - 1] : null;
  const phases = `<div class="boss-phases">${["I", "II", "III"].map((n, k) => `<span class="${k < ph ? "past" : k === ph ? "now" : ""}">PHASE ${n}</span>`).join("")}</div>
    ${ab ? `<div class="boss-ability"><small>CAPACITÉ · ${esc(ab[0]).toUpperCase()}</small><p>${esc(ab[1])}</p></div>` : ""}`;
  return html.replace('<p class="boss-say">', `${phases}<p class="boss-say">`);
};

// ---------- Le Gardien de la Constance : 15 quêtes sur la semaine, du lundi au dimanche ----------
const WEEK_BOSS_GOAL = 15;
function weekQuests() {
  let n = 0, d = weekKey();
  for (; d <= today(); d = addDays(d, 1)) n += doneOn(d).filter((id) => !id.startsWith("ev")).length;
  return n;
}
function weekBossCard() {
  const n = Math.min(WEEK_BOSS_GOAL, weekQuests()), won = (state.weekBoss || {})[weekKey()], dayLeft = 7 - isoDay(today());
  return `<section class="weekboss ${won ? "won" : ""}"><img src="assets/art/boss-5.jpg" alt=""><div><small>BOSS DE LA SEMAINE</small><b>Le Gardien de la Constance</b>
    <i class="wb-bar"><em style="width:${Math.round((n / WEEK_BOSS_GOAL) * 100)}%"></em></i>
    <em>${won ? `${ico("check")} Vaincu cette semaine · +100 XP` : `${n}/${WEEK_BOSS_GOAL} quêtes cette semaine · ${dayLeft ? `${dayLeft} jour${dayLeft > 1 ? "s" : ""} restant${dayLeft > 1 ? "s" : ""}` : "dernier jour"}`}</em></div></section>`;
}
const chapterBossFlat = chapterBossCard;
chapterBossCard = function () { return chapterBossFlat() + weekBossCard(); };

// ---------- Titres : chacun récompense un accomplissement réel, certains débloquent une aura ----------
// [id, titre, comment l'obtenir, aura débloquée ou null, test]
const TITLES = [
  ["initie", "L'Initié", "7 journées réussies", "#5ee1ff", () => okDays() >= 7],
  ["constant", "Le Constant", "Vaincre le Gardien de la Constance", "#9c56ff", () => Object.keys(state.weekBoss || {}).length >= 1],
  ["chasseur", "Le Chasseur", "Vaincre 20 boss du jour", "#f04462", () => okDays() >= 20],
  ["eveille", "L'Éveillé", "Terminer le chapitre I", null, () => chapDoneN(1)],
  ["discipline", "Le Discipliné", "Terminer le chapitre II", null, () => chapDoneN(2)],
  ["resistant", "Le Résistant", "Terminer le chapitre III", null, () => chapDoneN(3)],
  ["ascendant", "L'Ascendant", "Terminer le chapitre IV", null, () => chapDoneN(4)],
  ["transforme", "Le Transformé", "Terminer les 100 jours", "#f5c66b", () => chapDoneN(5)],
  ["forgeron", "Le Forgeron", "1 000 minutes de focus", null, () => (state.extra || []).filter((e) => e.kind === "focus").reduce((n, e) => n + (e.min || 0), 0) >= 1000],
  ["stratege", "Le Stratège", "Battre un boss d'échecs de rang B", null, () => !!(state.chess && state.chess.beaten && state.chess.beaten.B)],
  ["lie", "Le Cœur lié", "Terminer les 6 chapitres du Lien", null, () => Object.keys((state.lien || {}).chapters || {}).length >= 6],
];
const okDays = () => Object.keys(state.log || {}).filter((d) => dayValidated(d)).length;
const chapDoneN = (k) => Object.keys(state.chapDone || {}).some((x) => x.endsWith("-" + k));
// Où en est le joueur vers chaque titre : [fait, objectif].
const TITLE_GOAL = {
  initie: () => [okDays(), 7], constant: () => [weekQuests(), WEEK_BOSS_GOAL, "quêtes cette semaine"], chasseur: () => [okDays(), 20],
  forgeron: () => [metrics().focus, 1000, "min"], lie: () => [Object.keys((state.lien || {}).chapters || {}).length, 6], stratege: () => [0, 1],
};
["eveille", "discipline", "resistant", "ascendant", "transforme"].forEach((id, k) => (TITLE_GOAL[id] = () => [Math.min((k + 1) * 20, cycleOf() > 1 ? CHALLENGE_DAYS : dayInCycle()), (k + 1) * 20, "jours"]));
const titleOf = (id) => TITLES.find((t) => t[0] === id);
let titleBusy = 0;
function titlesCheck() {
  if (!state || Date.now() - titleBusy < 1500 || document.querySelector(".levelup")) return;
  titleBusy = Date.now();
  // Gardien de la semaine : la récompense part une seule fois par semaine.
  const wk = weekKey();
  if (!(state.weekBoss || {})[wk] && weekQuests() >= WEEK_BOSS_GOAL) {
    state.weekBoss = state.weekBoss || {}; state.weekBoss[wk] = today();
    awardExtra("weekboss-" + wk, 100, "DIS", 1); save();
    return seReward("BOSS DE LA SEMAINE", "Le Gardien de la Constance est vaincu.", [`${WEEK_BOSS_GOAL} quêtes en une semaine : la constance commence à porter ses fruits.`, "<b>+100 XP</b> de Discipline."]);
  }
  state.titles = state.titles || {};
  const fresh = TITLES.find(([id, , , , test]) => !state.titles[id] && test());
  if (!fresh) return;
  const [id, name, how, aura] = fresh;
  state.titles[id] = today();
  if (!state.title) state.title = id;
  save();
  seReward("QUÊTE ACCOMPLIE", `Nouveau titre : ${name}`, [`${esc(how)}.`, aura ? `Récompense : <b style="color:${aura}">nouvelle aura</b> pour ton héros, à choisir dans ton profil.` : "Choisis ton titre affiché dans ton profil."]);
}
// Les titres déjà mérités avant cette mise à jour sont accordés en silence, sans pluie de fenêtres.
if (state && !state.titlesInit) { state.titles = state.titles || {}; for (const [id, , , , test] of TITLES) if (test()) state.titles[id] = state.titles[id] || today(); state.titlesInit = true; save(); }
const renderTitles = window.render;
window.render = function (...a) { const r = renderTitles.apply(this, a); setTimeout(() => { badgesCheck(); titlesCheck(); }, 600); return r; };

actions.title = (el) => { state.title = el.dataset.v; save(); vibrate(10); render(); };
actions.aura = (el) => { state.aura = el.dataset.v || null; save(); vibrate(10); render(); };
// Profil : titre affiché, collection des titres, auras gagnées.
const heroCardFlat = heroCard;
heroCard = function (compact = false) {
  let html = heroCardFlat(compact);
  if (state.aura) html = html.replace(/style="--rc:[^"]+"/, `style="--rc:${state.aura}"`);
  const t = state.title && titleOf(state.title);
  if (compact) return t ? html.replace("<small>TON HÉROS", `<small>${esc(t[1]).toUpperCase()} · TON HÉROS`) : html;
  return html;
};
const frDate = (d) => parseYmd(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const progLine = ([n, max, unit]) => `<i class="pg-bar"><em style="width:${Math.min(100, Math.round((n / max) * 100))}%"></em></i><small>${Math.min(n, max).toLocaleString("fr-FR")} / ${max.toLocaleString("fr-FR")}${unit ? " " + unit : ""}</small>`;
function titlesCard() {
  const mine = state.titles || {}, got = TITLES.filter(([id]) => mine[id]), auras = got.filter((x) => x[3]), list = [...got, ...TITLES.filter(([id]) => !mine[id])];
  return `<section class="card titles"><h3>Titres · ${got.length}/${TITLES.length}</h3>
    <div class="tt-list">${list.map(([id, name, how, aura]) => { const has = mine[id], on = state.title === id; return `<button class="tt ${has ? "got" : ""} ${on ? "on" : ""}" ${has ? `data-action="title" data-v="${id}" aria-pressed="${on}"` : "disabled"}><b>${has ? "" : ico("lock")}${esc(name)}${on ? "<u>AFFICHÉ</u>" : ""}</b><span>${esc(how)}</span>
      ${has ? `<small class="tt-ok">${ico("check")} Obtenu le ${frDate(has)}</small>` : progLine(TITLE_GOAL[id]())}${aura ? `<small class="tt-gift" style="--a:${aura}">Récompense : une aura</small>` : ""}</button>`; }).join("")}</div>
    ${auras.length ? `<h3 class="tt-aura-h">Aura du héros</h3><div class="tt-auras"><button class="${state.aura ? "" : "on"}" data-action="aura" data-v="" style="--a:#8a9bbf">Rang</button>${auras.map(([, name, , c]) => `<button class="${state.aura === c ? "on" : ""}" data-action="aura" data-v="${c}" style="--a:${c}">${esc(name.replace(/^(L'|Le |La )/, ""))}</button>`).join("")}</div>` : ""}</section>`;
}

// ---------- Badges et trophées : condition, progression, date ----------
const BADGE_HOW = { best: ["jours validés d'affilée", "jours"], quests: ["quêtes faites", ""], focus: ["minutes de focus", "min"], journal: ["pages de journal", ""], books: ["livres lus", ""] };
// Première fois : les badges déjà gagnés n'ont pas de date connue, on ne l'invente pas.
function badgesCheck() {
  if (!state || ui.screen !== "app") return;
  const first = !state.badges, m = metrics(), mine = (state.badges = state.badges || {}), fresh = BADGES.filter((b) => !(b.id in mine) && m[b.key] >= b.goal);
  fresh.forEach((b) => (mine[b.id] = first ? "" : today()));
  if (first || fresh.length) save();
  if (!first && fresh.length) toast(`Badge obtenu : ${esc(fresh[0].label)}`);
}
function badgesCard() {
  const m = metrics(), mine = state.badges || {}, T = Object.values(state.trophies || {}), has = (b) => b.id in mine || m[b.key] >= b.goal;
  return `<section class="card"><h3>Badges · ${BADGES.filter(has).length}/${BADGES.length}</h3><div class="bd-list">${BADGES.map((b) => { const got = has(b), [how, unit] = BADGE_HOW[b.key]; return `<div class="bd-row ${got ? "got" : ""}"><span>${ico(got ? b.ico : "lock")}</span><div><b>${esc(b.label)}</b><em>${b.goal} ${how}</em>${got ? `<small>${mine[b.id] ? `Obtenu le ${frDate(mine[b.id])}` : "Obtenu"}</small>` : progLine([m[b.key], b.goal, unit])}</div></div>`; }).join("")}</div></section>
    <section class="card"><h3>Trophées de saison</h3>${T.length ? `<div class="bd-list">${T.map((t) => `<div class="bd-row got"><span>${ico(t.ico)}</span><div><b>${esc(t.name)} ${esc(String(t.year))}</b><em>${EVENT_GOAL} journées complètes pendant l'épreuve</em></div></div>`).join("")}</div>`
      : `<p class="sub small">Une épreuve de saison a lieu du 1er au ${EVENT_DAYS} de chaque mois, pour tous les joueurs. Termine ${EVENT_GOAL} journées complètes pour gagner son trophée.</p>`}</section>`;
}
// ---------- Profil en quatre parties : héros, titres, journal, réglages ----------
const PROF_SEGS = [["hero", "Héros"], ["titles", "Titres"], ["journal", "Journal"], ["set", "Réglages"]];
const viewCollection = () => `<p class="sub small prof-note">Chaque récompense vient de ce que tu as vraiment fait. Rien ne s'achète.</p>${titlesCard()}${badgesCard()}`;
function viewMyJournal() {
  const pages = metrics().journal, open = typeof toolOpen !== "function" || toolOpen("journal"), n = state.tf && state.tf.count;
  return `<div class="prof-links">${open ? `<button class="program" data-action="program" data-v="journal"><span class="pg-ico">${ico("pen")}</span><b>Mon journal</b><small>${pages ? `${pages} page${pages > 1 ? "s" : ""} écrite${pages > 1 ? "s" : ""}` : "Écris ta première page"}</small></button>` : ""}
    <button class="program" data-action="tfopen"><span class="pg-ico">${ico("camera")}</span><b>Journal de transformation</b><small>${n ? `${n} photo${n > 1 ? "s" : ""}, privées, sur ce téléphone` : "Ton point de départ en photos, facultatif et privé"}</small></button></div>${mbtiSection()}`;
}
