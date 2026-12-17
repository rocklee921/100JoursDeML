// ---------- L'aventure : navigation du Parcours, calendrier des 100 jours, annulation d'une quête ----------
// Le Parcours se lit en quatre parties courtes au lieu d'une longue page. Les chapitres, boss et calculs viennent de parcours.js.
const PATH_SEGS = [["map", "100 jours"], ["day", "Combat"], ["progs", "Programmes"], ["stats", "Bilan"]];
const segBar = (action, cur, list) => `<div class="seg-bar" role="tablist">${list.map(([k, n]) => `<button role="tab" aria-selected="${k === cur}" class="${k === cur ? "on" : ""}" data-action="${action}" data-v="${k}">${n}</button>`).join("")}</div>`;
actions.pathseg = (el) => { ui.pathSeg = el.dataset.v; render(); window.scrollTo(0, 0); };
actions.profseg = (el) => { ui.profSeg = el.dataset.v; render(); window.scrollTo(0, 0); };
actions.pathopen = (el) => {
  if (!tabOpen("path")) return actions.tab({ dataset: { v: "path" } });
  ui.pathSeg = el.dataset.v; actions.tab({ dataset: { v: "path" } });
};

function viewPath() {
  const seg = ui.pathSeg || "map", body = { map: pathCal, day: pathDay, progs: programsHub, stats: pathStats }[seg]();
  return `<h1 class="page-title">Ton parcours</h1>${segBar("pathseg", seg, PATH_SEGS)}${body}`;
}

// ---------- Les 100 jours : le calendrier, toujours au premier niveau du Parcours ----------
// 100 cases sur 10 colonnes. Chaque état a sa couleur ET son signe. Toucher une case ouvre le détail de la journée.
const chapterDays = (k) => { const s = cycleStart(); return Array.from({ length: 20 }, (_, i) => addDays(s, CHAPTERS[k][0] - 1 + i)); };
const DAY_NAMES = { ok: "Validé", part: "Partiel", none: "Manqué", future: "À venir" };
const DAY_SIGN = { ok: "✓", part: "–", none: "×" };
const calDay = (n) => addDays(cycleStart(), n - 1);
const calState = (n, now = dayInCycle()) => (n > now ? "future" : n === now && dayStatus(calDay(n)) === "none" ? "" : dayStatus(calDay(n)));
function pathCal() {
  const now = dayInCycle(), cyc = cycleOf(), st = Array.from({ length: CHALLENGE_DAYS }, (_, i) => calState(i + 1, now)), count = (k) => st.filter((x) => x === k).length;
  // Jours écoulés et jours validés sont deux choses : aujourd'hui ne compte dans la régularité qu'une fois validé.
  const ok = count("ok"), past = now - 1 + (st[now - 1] === "ok" ? 1 : 0);
  return `<section class="c100"><div class="c100-head"><h2>${cyc > 1 ? `CYCLE ${ROMAN[cyc] || cyc} · ` : ""}LES ${CHALLENGE_DAYS} JOURS</h2><p><b>Jour ${now}</b> · ${ok} jour${ok > 1 ? "s" : ""} validé${ok > 1 ? "s" : ""}</p></div>
      <div class="c100-grid" role="group" aria-label="Calendrier des ${CHALLENGE_DAYS} jours">${st.map((s, i) => { const n = i + 1, cur = n === now; return `<button class="${s}${cur ? " now" : ""}" data-action="dayopen" data-v="${n}" ${cur ? 'aria-current="date"' : ""} aria-label="Jour ${n}, ${cur ? "aujourd'hui" : ""}${cur && s ? ", " : ""}${s ? DAY_NAMES[s].toLowerCase() : ""}">${n}${DAY_SIGN[s] ? `<i aria-hidden="true">${DAY_SIGN[s]}</i>` : ""}</button>`; }).join("")}</div>
      <div class="cal-key">${["ok", "part", "none"].map((k) => `<span><i class="${k}">${DAY_SIGN[k]}</i>${DAY_NAMES[k]}</span>`).join("")}<span><i class="now"></i>Aujourd'hui</span><span><i></i>À venir</span></div>
      <button class="c100-today" data-action="dayopen" data-v="${now}"><span><b>Jour ${now} · Aujourd'hui</b><small>Voir le détail de la journée</small></span><i class="chev">›</i></button>
      <p class="c100-reg">${past ? `Régularité : <b>${ok} validé${ok > 1 ? "s" : ""} sur ${past} jour${past > 1 ? "s" : ""} écoulé${past > 1 ? "s" : ""}</b>.` : "Ta régularité s'affichera dès demain."}${count("none") ? " Un jour manqué ne retire jamais ton niveau ni ton rang." : ""}</p></section>
    ${pendingChapter() >= 0 ? chapterBossCard() : ""}${mentorCard()}${chapterList()}
    ${state.answers.mainGoal ? `<div class="goal-pin">${ico("target")}<span><small>TON OBJECTIF</small>${esc(state.answers.mainGoal)}</span></div>` : ""}${ui.dayOpen ? daySheet(ui.dayOpen) : ""}`;
}
// Les chapitres restent de simples repères, repliés : ils ne servent jamais à naviguer.
function chapterList() {
  const cur = chapterIndex(), n = dayInCycle(), [, b, num, title] = CHAPTERS[cur];
  return `<details class="chaps"><summary><span><small>REPÈRE · CHAPITRE ${num}</small><b>${esc(title)}</b></span><em>${b > n ? `boss dans ${b - n} j` : "jour du boss"}</em></summary>
    ${CHAPTERS.map(([a, z, r, t, goal, boss], k) => `<div class="${k === cur ? "cur" : ""}"><i>${(state.chapDone || {})[chapKey(k)] ? ico("check") : r}</i><span><b>${esc(t)}</b><small>Jours ${a} à ${z} · ${esc(boss)}</small>${k === cur ? `<em>${esc(goal)}</em>` : ""}</span></div>`).join("")}
    ${cycleOf() === 1 ? `<p>Après le jour ${CHALLENGE_DAYS} : le Mode Système. Tes quêtes continuent par cycles, si tu le veux.</p>` : ""}</details>`;
}
// Détail d'une journée, avec de grandes flèches : les cases sont petites, on peut passer au jour voisin sans viser.
function daySheet(n) {
  const arrow = (to, s, l) => `<button data-action="dayopen" data-v="${to}" aria-label="${l}" ${to < 1 || to > CHALLENGE_DAYS ? "disabled" : ""}>${s}</button>`;
  return `<div class="modal" data-action="dayclose"><div class="sheet day-sheet" role="dialog" aria-modal="true" aria-label="Jour ${n}" data-action="noop"><button class="org-x" data-action="dayclose" aria-label="Fermer">×</button>
    ${dayDetail(n)}<div class="day-nav">${arrow(n - 1, "‹ Jour précédent", "Jour précédent")}${arrow(n + 1, "Jour suivant ›", "Jour suivant")}</div></div></div>`;
}
function dayDetail(n) {
  const d = calDay(n), s = calState(n), now = n === dayInCycle(), date = parseYmd(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const head = `<div class="sys-tag">CHAPITRE ${CHAPTERS[chapterIndex(n)][2]} · JOUR ${n}</div><h2>${now ? "Aujourd'hui" : `Jour ${n}`} · ${s ? DAY_NAMES[s].toLowerCase() : "en cours"}</h2><p class="sub">${date}</p>`;
  if (s === "future") return `${head}<div class="cal-day"><p>Cette journée n'est pas encore écrite.</p></div>`;
  const log = state.log[d] || {}, P = typeof prioOf === "function" && prioOf(d), known = [...state.quests, ...(typeof planQuests === "function" ? planQuests(d) : []), ...questsFor(d)];
  const ids = Object.keys(log).filter((id) => !id.startsWith("ev")), ok = dayValidated(d), xp = ids.reduce((t, id) => t + log[id].xp, 0) + (ok ? DAY_BONUS : 0);
  return `${head}<div class="cal-day">${ids.length ? `<ul>${ids.map((id) => `<li>${ico("check")}<span>${esc((known.find((q) => q.id === id) || { title: "Quête accomplie" }).title)}${P && P.includes(id) ? "<small>−1 PV au boss</small>" : ""}</span><em>+${log[id].xp} XP</em></li>`).join("")}</ul><p>${xp} XP ce jour-là${ok ? `, dont ${DAY_BONUS} pour ${esc(BOSSES[bossIndex(d)][0])}, vaincu` : ""}.</p>`
    : `<p>${now ? "Ta journée commence. Une première quête suffit à la lancer." : "Aucune quête ce jour-là. Ton niveau et ton rang n'ont pas bougé."}</p>`}</div>`;
}
actions.dayopen = (el) => { ui.dayOpen = Math.max(1, Math.min(CHALLENGE_DAYS, Number(el.dataset.v))); vibrate(8); render(); };
actions.dayclose = () => { ui.dayOpen = null; render(); };

// ---------- Combat : le boss du jour, tes coups, le boss de la semaine, les rituels et la mission secrète ----------
// Le lien entre ce que tu fais vraiment et les PV du boss : une mission prioritaire = un seul PV.
function hitLog() {
  if (!featureOpen("boss")) return "";
  const d = today(), P = typeof prioOf === "function" && prioOf(d), done = doneOn(d), B = bossState(d), all = questsFor(d);
  const name = (id) => { const q = all.find((x) => x.id === id) || state.quests.find((x) => x.id === id); return esc(q ? (typeof hqParse === "function" ? hqParse(q).title : q.title) : "Quête accomplie"); };
  const hits = P ? P.filter((id) => done.includes(id)) : done.filter((id) => !id.startsWith("ev")).slice(0, B.max), left = P ? P.filter((id) => !done.includes(id)) : [];
  return `<section class="card hits"><h3>Tes coups du jour · ${B.hits}/${B.max}</h3><ul>${hits.map((id) => `<li class="on"><i>${ico("check")}</i><span>${name(id)}</span><em>−1 PV</em></li>`).join("")}${left.map((id) => `<li><i></i><span>${name(id)}</span><em>à porter</em></li>`).join("")}</ul>
    ${B.dead ? "" : `<p class="sub small">${hits.length ? "Continue avec la plus simple des missions qui restent." : "Commence par la plus courte : un seul coup suffit à lancer le combat."} Si la journée est trop pleine, le combat reprend demain et tu gardes tout ton XP.</p>`}</section>`;
}
function pathDay() {
  const found = secretDone(), m = dailySecret(), quote = QUOTES[dayNumber() % QUOTES.length];
  return `<div class="home-adv">${dayProgress()}${hitLog()}${featureOpen("boss") ? weekBossCard() : ""}</div>${ritualCard()}
    <h3 class="m-tag secret">MISSION SECRÈTE</h3>
    <div class="secret-card ${found ? "found" : ""}"><b>${found ? esc(m.title) : "? ? ?"}</b><small>${found ? "Accomplie · +40 XP" : esc(m.hint)}</small>
      ${found ? "" : `<em>L'action à faire est cachée derrière cet indice. Fais-la dans l'appli et elle se révèle : +40 XP.</em>`}</div>
    ${eventCard()}<blockquote>« ${esc(quote)} »</blockquote>`;
}

// ---------- Bilan : chiffres, attributs, rangs (titres, badges et trophées sont dans le Profil) ----------
function pathStats() {
  const L = levelInfo(totalXp()), pts = statPoints(), maxPts = Math.max(100, ...Object.values(pts));
  const won = Object.keys(state.log).filter((d) => dayValidated(d)).length, quests = Object.values(state.log).reduce((n, d) => n + Object.keys(d).length, 0);
  return `<div class="stats-row"><div class="stat-box"><b>${won}</b><small>jours réussis</small></div><div class="stat-box"><b>${bestStreak()}</b><small>meilleure série</small></div><div class="stat-box"><b>${quests}</b><small>quêtes</small></div></div>
    <section class="card"><h3>Attributs · ${totalXp().toLocaleString("fr-FR")} XP au total</h3>${Object.entries(STATS).map(([k, x]) => `<div class="attr"><span>${ico(x.ico)} ${x.label}</span><div class="attr-bar"><div style="width:${(pts[k] / maxPts) * 100}%;background:${x.color}"></div></div><b>${Math.floor(pts[k] / 10)}</b></div>`).join("")}</section>
    ${rankCard(L)}`;
}

// ---------- Une quête validée par erreur s'annule tout de suite, et la photo reste un choix ----------
let undoEl = null;
function undoBar(q) {
  if (undoEl) undoEl.remove();
  const el = (undoEl = document.createElement("div")), d = today();
  el.className = "undo-bar"; el.setAttribute("role", "status");
  el.innerHTML = `<span>+${q.xp} XP ${esc(STATS[q.stat].label)}</span>${q.proof === "photo" ? `<button data-k="photo">Ajouter une photo</button>` : ""}<button data-k="undo">Annuler</button>`;
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    el.remove();
    if (b.dataset.k === "photo") { ui.photoFor = q.id; const inp = document.getElementById("photo-in"); inp.value = ""; inp.click(); return; }
    if (d === today() && doneOn(d).includes(q.id)) { ui.tapId = null; actions.quest({ dataset: { id: q.id } }); toast("Validation annulée."); }
  });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

// Écran de victoire : la prochaine étape visible, avec ce qu'il reste à faire.
function nextTitleLine() {
  const n = okDays(), next = n < 7 ? ["L'Initié", 7] : n < 20 ? ["Le Chasseur", 20] : null;
  return next && featureOpen("titles") ? `<p class="bd-next">Prochain titre : <b>${next[0]}</b> · ${n}/${next[1]} journées réussies</p>` : "";
}

// Onglet encore fermé : un cadenas, pour qu'il ne ressemble pas à un bouton en panne.
const renderAdv = window.render;
window.render = function (...a) {
  const r = renderAdv.apply(this, a);
  document.querySelectorAll(".tabbar .disco-tab").forEach((b) => { if (!b.querySelector(".tab-lock")) { b.insertAdjacentHTML("beforeend", `<i class="tab-lock">${ico("lock")}</i>`); b.setAttribute("aria-label", `${b.textContent.trim()}, s'ouvre au niveau ${TAB_LVL[b.dataset.v][0]}`); } });
  return r;
};

// Parties déjà commencées : l'ancienne consigne disait que la photo était obligatoire.
if (state && (state.quests || []).some((q) => q.sub === "Prends-le en photo pour valider")) {
  state.quests.forEach((q) => { if (q.sub === "Prends-le en photo pour valider") q.sub = "Photo facultative, pour toi seul"; });
  save();
}
