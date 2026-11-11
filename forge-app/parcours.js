// ---------- Le parcours des 100 jours : chapitres, bilan des journées, mentor, boss de chapitre ----------
// Tout repose sur les quêtes et les réponses d'inscription déjà enregistrées : rien n'est redemandé.
// [premier jour, dernier jour, numéro, titre, objectif, boss de chapitre, image du boss]
const CHAPTERS = [
  [1, 20, "I", "L'Éveil", "Découvrir ton potentiel et installer tes premières habitudes.", "Le Gardien du Seuil", 1],
  [21, 40, "II", "La Discipline", "Tenir tes efforts, même les jours sans envie.", "Le Juge de la Constance", 4],
  [41, 60, "III", "La Résistance", "Persévérer quand c'est difficile, et savoir repartir.", "Le Colosse de l'Usure", 5],
  [61, 80, "IV", "L'Ascension", "Consolider tes habitudes et viser plus haut.", "Le Veilleur des Cimes", 6],
  [81, 100, "V", "La Transformation", "Ancrer tes progrès et préparer la suite.", "Ton Ancien Toi", 0],
];
const chapterIndex = (n = dayInCycle()) => Math.min(4, Math.floor((n - 1) / 20));
const cycleStart = () => addDays(state.startDate, (cycleOf() - 1) * CHALLENGE_DAYS);
// Statut d'une journée : réussie, partielle, ou sans mission validée. Jamais « échec ».
const dayStatus = (d) => { const n = doneOn(d).filter((id) => !id.startsWith("ev")).length; return dayValidated(d) ? "ok" : n ? "part" : "none"; };
function daysTally(from, to) {
  const t = { ok: 0, part: 0, none: 0 };
  for (let d = from; d <= to; d = addDays(d, 1)) t[dayStatus(d)]++;
  return t;
}

function chapterCard(compact = false) {
  const n = dayInCycle(), k = chapterIndex(n), [a, b, num, title, goal] = CHAPTERS[k], start = cycleStart(), yesterday = addDays(today(), -1);
  const all = n > 1 ? daysTally(start, yesterday) : { ok: 0, part: 0, none: 0 };
  const dots = Array.from({ length: 20 }, (_, i) => { const dn = a + i, d = addDays(start, dn - 1); return `<i class="${dn < n ? dayStatus(d) : dn === n ? "now " + (dayStatus(d) === "none" ? "" : dayStatus(d)) : ""}${i === 19 ? " boss" : ""}"></i>`; }).join("");
  return `<section class="chapter ${compact ? "compact" : ""}">${compact ? "" : `<div class="ch-top"><small>CHAPITRE ${num}</small><b>${esc(title)}</b><em>${esc(goal)}</em></div>`}
    <div class="ch-dots">${dots}</div>
    <div class="ch-legend"><span>${b - n > 0 ? `Boss de chapitre dans ${b - n} jour${b - n > 1 ? "s" : ""}` : "Jour du boss de chapitre"}</span><span><b class="ok">${all.ok}</b> réussies · <b class="part">${all.part}</b> partielles · <b>${all.none}</b> sans mission</span></div></section>`;
}

// ---------- Pourquoi cette quête : la raison vient des réponses d'inscription ----------
const SPECIAL_KEY = {};
for (const [k, v] of Object.entries(SPECIAL)) (Array.isArray(v) ? v : [v]).forEach((s) => (SPECIAL_KEY[s.id] = k));
function questWhy(q) {
  const a = state.answers || {};
  if (q.custom) return "Quête que tu as ajoutée toi-même.";
  if (q.id === "wake") return "L'heure de réveil que tu as choisie.";
  if (q.id === "dream" && a.dream) return `Pour ton rêve : ${a.dream.trim().slice(0, 50)}.`;
  if (q.id.startsWith("g-")) { const dom = q.id.slice(2), o = GOALS[dom] && GOALS[dom].o.find((x) => x[0] === a["goal_" + dom]); return o ? `Pour ton objectif : ${o[1].toLowerCase()}.` : ""; }
  if (q.id.startsWith("p-")) return PATHS[a.path] ? `Quête de ta ${PATHS[a.path].name}.` : "";
  const k = SPECIAL_KEY[q.id];
  if (k) {
    if (has(a.enemy, k) && ENEMY_SENTENCE[k]) return `Tu l'as dit : « ${ENEMY_SENTENCE[k]} »`;
    if ((a.quit || []).includes(k)) return "Pour te libérer de ce que tu veux arrêter.";
    if (has(a.mindIssue, k)) return "Pour alléger ce qui te pèse en ce moment.";
    if ((a.focus || []).includes("faith")) return "Pour remettre ta foi au centre, comme tu l'as demandé.";
  }
  const sp = Object.entries(SPORT_QUESTS).find(([, S]) => (S.ref || S.id) === q.id);
  if (sp && (a.sports || []).includes(sp[0])) return "Un sport que tu pratiques déjà.";
  if ((STATUS_QUESTS[a.status] || []).some((c) => c.id === q.id)) return "Adaptée à ta situation actuelle.";
  const weak = weakestAxis(profileScores(a));
  return q.stat === weak ? `Pour renforcer ton point faible : ${STATS[weak].label}.` : "";
}

// ---------- Difficulté ajustable : on reconstruit le programme d'inscription un cran plus haut ou plus bas ----------
const intensityOf = (a = state.answers) => Number(a.intensity) || { 15: 1, 30: 2, 60: 3, 120: 4 }[a.time] || 2;
const INTENSITY_NAMES = ["", "Léger", "Régulier", "Soutenu", "Intense"];
function reprogram(delta) {
  const a = state.answers, to = Math.max(1, Math.min(4, intensityOf(a) + delta)), d = today();
  if (to === intensityOf(a)) return false;
  a.intensity = to;
  const fresh = buildProgram(a), live = state.quests.filter((q) => !q.until);
  if (delta < 0 && live.filter((q) => !q.custom).length <= 3) return false;
  // Les quêtes retirées gardent leur historique : elles s'arrêtent hier, les jours passés ne changent pas.
  // Alléger ne fait que retirer ou adoucir, monter ne fait qu'ajouter ou durcir.
  if (delta < 0) for (const q of live) if (!q.custom && !q.id.startsWith("p-") && !fresh.some((f) => f.id === q.id)) q.until = addDays(d, -1);
  for (const f of fresh) {
    const cur = state.quests.find((q) => q.id === f.id);
    if (cur && !cur.until) Object.assign(cur, { title: f.title, sub: f.sub, xp: f.xp });
    else if (delta > 0 && cur) { Object.assign(cur, { title: f.title, sub: f.sub, xp: f.xp }); delete cur.until; cur.since = d; }
    else if (delta > 0) state.quests.push({ ...f, since: d });
  }
  state.adaptAt = d;
  save();
  return true;
}
actions.adapt = (el) => {
  const delta = Number(el.dataset.v);
  if (delta && reprogram(delta)) { play("levelup"); toast(`Programme ajusté · rythme ${INTENSITY_NAMES[intensityOf()]}`); }
  else { state.adaptAt = today(); save(); }
  render();
};

// ---------- Mentor : des règles simples, à partir de ce qui est réellement enregistré ----------
function absenceDays() {
  const days = Object.keys(state.log).filter((d) => d < today() && doneOn(d).length).sort(), last = days[days.length - 1] || addDays(state.startDate, -1);
  return Math.max(0, diffDays(last, today()) - 1);
}
function mentorCard() {
  const a = state.answers || {}, d = today(), n = dayNumber(), doneToday = doneOn(d).filter((id) => !id.startsWith("ev")).length, gap = absenceDays();
  const from = addDays(d, -7) < state.startDate ? state.startDate : addDays(d, -7), span = diffDays(from, d), wk = span > 0 ? daysTally(from, addDays(d, -1)) : null;
  const i = intensityOf(a), asked = state.adaptAt && diffDays(state.adaptAt, d) < 7, left = typeof prioLeft === "function" ? prioLeft() : Math.max(0, needed() - doneToday);
  let text, btns = "";
  if (gap >= 3 && !doneToday) text = `Tu reviens après ${gap} jours. Le compteur a continué, ton niveau et tes rangs sont intacts. Mission de reprise : valide une seule quête aujourd'hui. Elle vaut 20 XP de plus.`;
  else if (wk && span >= 5 && wk.ok >= 5 && i < 4 && !asked) {
    text = `${wk.ok} journées réussies sur les ${span} dernières. Tu tiens le rythme. Prêt pour un cran de plus ?`;
    btns = `<button class="btn primary" data-action="adapt" data-v="1">Monter d'un cran</button><button class="btn ghost" data-action="adapt" data-v="0">Rester ainsi</button>`;
  } else if (wk && span >= 5 && wk.ok <= 2 && i > 1 && !asked) {
    text = `${wk.ok} journée${wk.ok > 1 ? "s" : ""} réussie${wk.ok > 1 ? "s" : ""} sur les ${span} dernières. Le programme est peut-être trop chargé en ce moment. On l'allège pour retrouver le rythme ?`;
    btns = `<button class="btn primary" data-action="adapt" data-v="-1">Alléger</button><button class="btn ghost" data-action="adapt" data-v="0">Garder ce rythme</button>`;
  } else if (dayValidated(d)) text = `Journée réussie. ${wk && span >= 3 ? `Cela fait ${wk.ok + 1} sur les ${span + 1} derniers jours.` : "Chaque journée validée compte pour ton chapitre."}`;
  else if (n === 1) text = `Premier jour. Tes ${needed()} missions prioritaires suffisent à réussir ta première journée. Les autres quêtes sont des bonus.`;
  else text = `${left > 0 ? `Encore ${left} mission${left > 1 ? "s" : ""} prioritaire${left > 1 ? "s" : ""} pour réussir la journée.` : ""}${wk && span >= 3 ? ` ${wk.ok} journée${wk.ok > 1 ? "s" : ""} réussie${wk.ok > 1 ? "s" : ""} sur les ${span} dernières.` : ""}`.trim();
  const goal = (a.mainGoal || "").trim();
  return `<section class="mentor"><div class="mt-head"><img src="assets/art/system.webp" alt="" onerror="this.remove()"><div><small>LE MENTOR · RYTHME ${INTENSITY_NAMES[i].toUpperCase()}</small>${goal ? `<em>Ton objectif : ${esc(goal.slice(0, 60))}</em>` : ""}</div></div>
    <p>${esc(text)}</p>${btns ? `<div class="cook-nav">${btns}</div>` : ""}</section>`;
}
// Bonus de reprise : la première quête validée après trois jours d'absence ou plus.
function parcoursOnQuest(gapBefore) { if (gapBefore >= 3) awardExtra("reprise", 20, "DIS", 1); }

// ---------- Boss de chapitre : il attend au jour 20, 40, 60, 80 et 100, et se bat avec une journée réussie ----------
const chapKey = (k) => `${cycleOf()}-${k + 1}`;
function pendingChapter() {
  const n = dayInCycle(), done = state.chapDone || {};
  for (let k = 0; k < 5; k++) if (n >= CHAPTERS[k][1] && !done[chapKey(k)]) return k;
  return -1;
}
function chapterBossCard() {
  const k = pendingChapter(); if (k < 0) return "";
  const [a, b, num, title, , boss, img] = CHAPTERS[k], start = cycleStart(), from = addDays(start, a - 1), to = addDays(start, b - 1) < today() ? addDays(start, b - 1) : today();
  const t = daysTally(from, to), ready = dayValidated(today()), goal = ((state.answers || {}).mainGoal || "").trim();
  let xp = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) { for (const id in state.log[d] || {}) xp += state.log[d][id].xp; }
  for (const e of state.extra || []) if (e.date >= from && e.date <= to) xp += e.xp;
  return `<section class="chboss ${ready ? "ready" : ""}"><img src="assets/art/boss-${img}.jpg" alt=""><div class="cb-body"><small>BOSS DU CHAPITRE ${num} · ${esc(title).toUpperCase()}</small><b>${esc(boss)}</b>
    <div class="cb-stats"><span><b>${t.ok}</b>réussies</span><span><b>${t.part}</b>partielles</span><span><b>${t.none}</b>sans mission</span><span><b>${xp}</b>XP gagnés</span></div>
    ${ready ? `<p>${goal ? `Ton objectif : « ${esc(goal.slice(0, 70))} ». ` : ""}Où en es-tu vraiment ? Ta réponse porte le coup final.</p>
      <div class="cb-feel"><button data-action="chapwin" data-v="2">En avance</button><button data-action="chapwin" data-v="1">En bonne voie</button><button data-action="chapwin" data-v="0">En retard</button></div>`
      : `<p>Il ne tombe que devant une journée réussie. Valide tes quêtes d'aujourd'hui pour l'affronter. Il t'attendra le temps qu'il faut.</p>`}</div></section>`;
}
const CHAP_FEEL = ["En retard sur ton objectif : tu le sais, donc tu peux corriger.", "En bonne voie vers ton objectif.", "En avance sur ton objectif."];
actions.chapwin = (el) => {
  const k = pendingChapter(); if (k < 0 || !dayValidated(today())) return;
  const feel = Number(el.dataset.v), next = CHAPTERS[k + 1];
  state.chapDone = state.chapDone || {}; state.chapDone[chapKey(k)] = { date: today(), feel };
  awardExtra("chapter-" + chapKey(k), 100, "DIS", 1);
  save(); render();
  seReward(`CHAPITRE ${CHAPTERS[k][2]} TERMINÉ`, `${CHAPTERS[k][5]} est vaincu.`, [CHAP_FEEL[feel], "<b>+100 XP</b> de Discipline.", next ? `Le chapitre ${next[2]} s'ouvre : <b>${esc(next[3])}</b>. ${esc(next[4])}` : "Les 100 jours sont accomplis. Une nouvelle saison t'attend."]);
};
