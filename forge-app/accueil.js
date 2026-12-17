// SOUL LEVELING : accueil épuré. En haut le boss du jour, puis une seule mission « Maintenant », puis la journée en liste par moment.
// Le reste de l'aventure (mentor, chapitre, rituels, boss complet, saison, mission secrète) passe dans l'onglet Parcours.
const HQ_MOMENTS = ["Ce matin", "Dans la journée", "Cet après-midi", "Ce soir", "Règles du jour, à valider ce soir"];
const HQ_MORNING = ["wake", "sunlight", "nophone", "top3", "bed", "coldshower", "eatfrog", "breath", "meditate"];
const HQ_EVENING = ["noscreen", "bedtime", "stretch", "plan", "journal", "gratitude", "nosnack", "expenses", "st-notes", "st-sac", "call", "pl-rest"];

// Titre sans l'heure ou le moment en tête (« 18h00 · Appeler maman » devient « Appeler maman »), et son moment de la journée.
function hqParse(q) {
  const t = q.title.match(/^(\d{1,2})h(\d{2}) · (.+)$/), w = q.title.match(/^(Ce matin|Cet après-midi|Ce soir|À midi) · (.+)$/);
  if (t) { const h = Number(t[1]); return { title: t[3], at: `${t[1]}h${t[2]}`, m: h < 12 ? 0 : h < 18 ? 2 : 3 }; }
  if (w) return { title: w[2], at: "", m: w[1] === "Ce matin" ? 0 : w[1] === "Ce soir" ? 3 : w[1] === "À midi" ? 1 : 2 };
  const kind = typeof coachKind === "function" ? coachKind(q) : "";
  if (kind === "rule") return { title: q.title, at: "", m: 4 };
  if (kind === "evening") return { title: q.title, at: "", m: 3 };
  if (q.id === "wake" || HQ_MORNING.includes(q.id)) return { title: q.title, at: "", m: 0 };
  if (HQ_EVENING.includes(q.id)) return { title: q.title, at: "", m: 3 };
  return { title: q.title, at: "", m: 1 };
}
const hqNowMoment = () => { const h = new Date().getHours(); return h < 12 ? 0 : h < 19 ? 2 : 3; };

// Missions (celles qui valident la journée, plus ce que le joueur a prévu) et bonus.
function hqLists(d = today()) {
  const all = questsFor(d).filter((q) => !q.event), P = typeof prioOf === "function" && prioOf(d);
  // « Je sais pas encore » : la quête passe en mission secondaire pour aujourd'hui.
  const side = (state.later && state.later.date === d && state.later.side) || {};
  const main = (P ? all.filter((q) => P.includes(q.id) || q.id.startsWith("pl-")) : all).filter((q) => !side[q.id]);
  return { main, bonus: all.filter((q) => !main.includes(q)), P: P || null };
}
// La mission à faire maintenant : celle que le joueur a choisie, sinon la première pas faite dont le moment est arrivé.
function hqNow(lists, done) {
  const missed = typeof missOf === "function" ? missOf() : {};
  const open = (q) => !done.includes(q.id) && !missed[q.id] && !hqLaterOf(q.id);
  const picked = ui.hqFocus && [...lists.main, ...lists.bonus].find((q) => q.id === ui.hqFocus && open(q));
  if (picked) return picked;
  // Les règles se valident au bilan du soir ; les quêtes du soir n'arrivent qu'à partir de 19h.
  const now = hqNowMoment(), due = (q) => hqParse(q).m < 4 && (hqParse(q).m < 3 || now === 3);
  const byMoment = (L) => [...L].filter((q) => open(q) && due(q)).sort((a, b) => hqParse(a).m - hqParse(b).m);
  const main = byMoment(lists.main);
  // La priorité choisie dans le point du jour passe devant, dès que son moment est arrivé.
  const top = typeof planOf === "function" && (planOf() || {}).top, first = top && main.find((q) => q.id === "pl-" + top && !hqParse(q).at && hqParse(q).m <= Math.max(1, now));
  if (first) return first;
  return main.find((q) => hqParse(q).m <= now) || main[0] || byMoment(lists.bonus)[0] || null;
}

function hqHead() {
  const s = globalStreak(), n = dayNumber(), ch = CHAPTERS[chapterIndex()], cyc = cycleOf(n);
  return `<header class="hq-head"><div class="hq-top"><h1>Jour ${dayInCycle(n)}<small>/${CHALLENGE_DAYS}</small></h1>${s ? `<span class="hq-streak" aria-label="Série de ${s} jour${s > 1 ? "s" : ""}">${ico("flame")} ${s} j</span>` : ""}</div>
    <small class="hq-ch">${cyc > 1 ? `CYCLE ${ROMAN[cyc] || cyc} · ` : ""}CHAPITRE ${ch[2]} · ${esc(ch[3]).toUpperCase()}</small></header>${hqHero()}`;
}
// Le héros du joueur, dès l'accueil : sa forme, son rang, et l'XP qu'il lui manque, clairement nommée.
function hqHero() {
  const L = levelInfo(totalXp()), R = rankFor(L.lvl), next = RANKS[RANKS.indexOf(R) + 1], mine = state.avatar, ttl = state.title && titleOf(state.title);
  return `<button class="hq-hero" data-action="tab" data-v="profile" style="--rc:${state.aura || R.color}" aria-label="Voir mon héros">
    <span class="hq-hero-pic ${mine ? "me" : ""}"><img src="${mine ? safeImg(mine) : `assets/art/hero-${R.letter.toLowerCase()}.png`}" alt=""></span>
    <span class="hq-hero-txt"><b>${mine ? esc(state.name) : esc(HERO_FORMS[R.letter])}</b><em>NIV. ${L.lvl} · RANG ${R.letter}${ttl ? ` · ${esc(ttl[1])}` : ""}</em>
      <span class="hq-xp"><i style="width:${Math.round((L.cur / L.need) * 100)}%"></i></span><small>${L.cur} / ${L.need} XP vers le niveau ${L.lvl + 1}</small>${next ? `<small class="hq-nextform">Prochaine forme : ${esc(HERO_FORMS[next.letter])}, niveau ${next.min}</small>` : ""}</span></button>`;
}

function hqBoss() {
  if (typeof featureOpen === "function" && !featureOpen("boss")) return "";
  const d = today(), i = bossIndex(d), B = bossState(d), left = B.max - B.hits;
  const line = B.dead ? (lootDone("win") ? "Vaincu. Journée validée." : "Vaincu. Ton coffre t'attend.") : `Encore ${left} coup${left > 1 ? "s" : ""} pour l'abattre`;
  return `<section class="hq-boss ${B.dead ? "dead" : ""}" id="boss">
    <button class="hq-boss-in" data-action="pathopen" data-v="day" aria-label="Voir le combat"><img src="assets/art/boss-${i}.jpg" alt="">
      <span class="hq-boss-txt"><i class="hq-boss-k">BOSS DU JOUR · ${left}/${B.max} PV</i><b>${esc(BOSSES[i][0])}</b>${bossHp(B)}<small>${line}</small></span></button>
    ${B.dead && !lootDone("win") ? `<button class="btn primary hq-loot" data-action="loot" data-v="win">${CHEST} Ouvrir</button>` : ""}</section>`;
}

// La nuit, avant l'heure du réveil, la quête « Se lever » n'est pas encore jouable : le Système dit d'aller dormir.
const hqNight = () => {
  const wake = (state.answers && state.answers.wake) || "07:00", n = new Date();
  return n.getHours() * 60 + n.getMinutes() < toMin(wake) - 30 && !doneOn(today()).includes("wake") && !(typeof prayerNowActive === "function" && prayerNowActive());
};
// Bouton « vrai réveil » : seulement dans l'appli iPhone, tant que l'alarme n'est pas réglée.
const hqAlarmBtn = () => (NATIVE && !(state.reminders && state.reminders.realAlarm)
  ? `<button class="btn ghost small hq-alarm" data-action="wakealarm">${ico("timer")} Mettre mon réveil à ${wakeLabel(state.answers.wake || "07:00")} sur l'iPhone</button>` : "");
function hqNowCard(q) {
  if (hqNight()) return `<section class="hq-now hq-wait"><small>CETTE NUIT</small><b>Le Système veille.</b><p>Ta journée commence à ${wakeLabel(state.answers.wake || "07:00")}. Dormir aussi fait monter de niveau : pose le téléphone.</p>${hqAlarmBtn()}</section>`;
  if (!q) {
    const wait = questsFor(today()).filter((x) => hqLaterOf(x.id) && !doneOn(today()).includes(x.id)).sort((a, b) => hqLaterOf(a.id).localeCompare(hqLaterOf(b.id)))[0];
    if (wait) return `<section class="hq-now hq-wait"><small>PROCHAINE MISSION</small><b>${esc(hqParse(wait).title)}</b><p>À ${hqLaterOf(wait.id).replace(":", "h")}. Le Système te prévient, profite en attendant.</p></section>`;
    const eve = questsFor(today()).find((x) => hqParse(x).m === 3 && !doneOn(today()).includes(x.id));
    if (eve) return `<section class="hq-now hq-wait"><small>PROCHAINE MISSION</small><b>${esc(hqParse(eve).title)}</b><p>Ce soir, à partir de 19h. D'ici là, tiens tes règles du jour.</p></section>`;
    return `<section class="hq-now hq-clear"><small>MAINTENANT</small><b>Tout est fait pour aujourd'hui.</b><p>Repose-toi, le Système te retrouve demain.</p></section>`;
  }
  const p = hqParse(q), when = p.at || HQ_MOMENTS[p.m];
  return `<section class="hq-now"><small>${q.stat === "FOI" ? "MAINTENANT" : say("MAINTENANT", "ORDRE DU JOUR")}</small>
    <div class="hq-now-meta">${esc(when)} · +${q.xp} XP ${esc(STATS[q.stat].label)}${(typeof prioOf === "function" && prioOf(today()) || []).includes(q.id) ? ` · <b class="hq-dmg">−1 PV au boss</b>` : ""}</div>
    <h2>${esc(p.title)}</h2>${q.sub ? `<p>${esc(q.sub)}</p>` : ""}
    <button class="btn primary hq-done" data-action="quest" data-id="${esc(q.id)}">${ico("check")} ${q.stat === "FOI" ? "C'est fait" : say("C'est fait", "Mission accomplie")}</button>
    <div class="hq-now-btns"><button class="btn ghost hq-later" data-action="hqlater" data-id="${esc(q.id)}">${ico("timer")} Pas encore</button>
      <button class="btn ghost q-miss" data-action="qmiss" data-id="${esc(q.id)}">Pas réussi</button></div></section>`;
}

// Ordre réel de la journée, en minutes : l'heure choisie, sinon celle de « Pas encore », sinon le moment.
function hqMin(q) {
  const p = hqParse(q), t = p.at ? p.at.replace("h", ":") : hqLaterOf(q.id);
  const wake = toMin(state.answers.wake || "07:00");
  if (q.id === "wake") return wake;
  return t ? toMin(t) : [wake + 10, 13 * 60, 15 * 60, 20 * 60, 23 * 60 + 59][p.m];
}
const hqSort = (L) => L.map((q, k) => [q, hqMin(q), k]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]);
function hqRow(q, done, P, nowId) {
  const p = hqParse(q), ok = done.includes(q.id), missed = typeof missOf === "function" && missOf()[q.id], later = !ok && hqLaterOf(q.id);
  return `<div class="hq-row ${ok ? "done" : ""} ${q.id === nowId ? "cur" : ""}" data-id="${esc(q.id)}">
    <button class="hq-check" data-action="quest" data-id="${esc(q.id)}" aria-label="${ok ? "Annuler" : "Valider"} ${esc(p.title)}">${ok ? ico("check") : ""}</button>
    <button class="hq-title" data-action="hqfocus" data-id="${esc(q.id)}">${p.at ? `<em>${p.at}</em>` : later ? `<em>${later.replace(":", "h")}</em>` : ""}${esc(p.title)}${missed && !ok ? `<small>pas réussi, noté</small>` : ""}<span class="hq-meta">${esc(STATS[q.stat].label)}${p.m === 4 && !p.at ? " · à valider ce soir" : ""}</span></button>
    <span class="hq-gain">+${q.xp} XP</span></div>`;
}

function hqDay(lists, done, nowQ) {
  const nowId = nowQ && nowQ.id, P = lists.P, count = (L) => L.filter((q) => done.includes(q.id)).length;
  const first = hqSort(P ? lists.main.filter((q) => P.includes(q.id)) : lists.main), rest = P ? hqSort(lists.main.filter((q) => !P.includes(q.id))) : [];
  const rows = (L) => L.map((q) => hqRow(q, done, P, nowId)).join(""), bonusLeft = lists.bonus.filter((q) => !done.includes(q.id)).length, valid = dayValidated(today());
  return `<div class="hq-sec"><span>${P ? "MISSIONS PRIORITAIRES" : "TES MISSIONS"} · ${count(first)}/${first.length}</span><button class="link" data-action="planedit">${ico("plus")} Ajouter</button></div>
    <p class="hq-rule">${valid ? `${ico("check")} Journée validée · +${DAY_BONUS} XP` : `Chacune retire 1 PV au boss. Journée réussie : +${DAY_BONUS} XP.`}</p>
    <div class="hq-list">${rows(first)}</div>
    ${rest.length ? `<div class="hq-sec"><span>LE RESTE DE TA JOURNÉE · ${count(rest)}/${rest.length}</span></div><div class="hq-list">${rows(rest)}</div>` : ""}
    ${lists.bonus.length ? `<button class="hq-bonus" data-action="hqbonus" aria-expanded="${!!ui.hqBonus}">${bonusLeft ? `${bonusLeft} quête${bonusLeft > 1 ? "s" : ""} secondaire${bonusLeft > 1 ? "s" : ""}` : "Quêtes secondaires faites"}<span>${ico(ui.hqBonus ? "up" : "down")}</span></button>
      ${ui.hqBonus ? `<div class="hq-list">${rows(hqSort(lists.bonus))}</div>` : ""}` : ""}`;
}

const viewQuestsFull = viewQuests;
viewQuests = function () {
  if ((ui.se && ui.se.def.host === "quests") || ui.tf) return viewQuestsFull();
  const d = today(), done = doneOn(d), lists = hqLists(d), nowQ = hqNow(lists, done);
  return `${hqHead()}${hqBoss()}
    ${ui.planEdit ? planCard() : ""}
    ${hqNowCard(nowQ)}
    ${hqDay(lists, done, nowQ)}
    ${typeof orgCap === "function" ? orgCap() : ""}
    ${typeof askCard === "function" ? askCard() : ""}
    ${ui.hqLater ? hqLaterSheet() : ""}`;
};
actions.hqfocus = (el) => { ui.hqFocus = el.dataset.id; vibrate(8); render(); document.querySelector(".hq-now")?.scrollIntoView({ behavior: "smooth", block: "center" }); };
actions.hqbonus = () => { ui.hqBonus = !ui.hqBonus; render(); };
// Mission faite : la carte « Maintenant » passe à la suivante.
const questHq = actions.quest;
actions.quest = (el) => { if (ui.hqFocus === el.dataset.id) ui.hqFocus = null; questHq(el); };

// ---------- « Pas encore » : la quête attend son heure, avec un rappel à ce moment-là ----------
// state.later = { date, items: { id: "17:00" } } ; elle revient dans « Maintenant » quand l'heure arrive.
function hqLaterOf(id) {
  const L = state.later;
  if (!L || L.date !== today() || !L.items[id]) return "";
  const n = new Date(), t = L.items[id];
  return t > `${pad(n.getHours())}:${pad(n.getMinutes())}` ? t : "";
}
function hqLaterChoices(q) {
  const n = new Date(), h = n.getHours(), out = [];
  // Une quête du soir se repousse à une heure du soir, pas à 12h.
  const evening = q && hqParse(q).m === 3;
  const add = (t, label) => { if (t > `${pad(h)}:${pad(n.getMinutes())}` && !out.some((o) => o[0] === t)) out.push([t, label]); };
  add(`${pad(Math.min(23, h + 1))}:${pad(n.getMinutes() < 30 ? 0 : 30)}`, "Dans 1 h");
  (evening ? [20, 21, 22, 23] : [12, 17, 18, 20]).forEach((x) => add(`${pad(x)}:00`, `${x}h`));
  return out.slice(0, 4);
}
function hqLaterSheet() {
  const q = questsFor(today()).find((x) => x.id === ui.hqLater);
  if (!q) return "";
  return `<div class="modal" data-action="hqlaterclose"><div class="sheet miss-sheet" data-action="noop"><div class="sys-tag">[SYSTÈME] PAS ENCORE</div><h2>${esc(hqParse(q).title)}</h2>
    <p class="sub">${q.stat === "FOI" ? "Pas de souci. À quelle heure tu comptes la faire ? Le Système te la rappelle à ce moment-là." : say("Pas de souci. À quelle heure tu comptes la faire ? Le Système te la rappelle à ce moment-là.", "Un report, pas un abandon. Donne une heure et tiens-la.")}</p>
    <div class="miss-why">${hqLaterChoices(q).map(([t, n]) => `<button class="btn ghost" data-action="hqlaterset" data-v="${t}">${n}</button>`).join("")}</div>
    <input class="text-in miss-time" id="laterTime" type="time" value="18:00">
    <button class="btn primary" data-action="hqlaterset">Cette heure-là</button>
    <button class="link hq-side" data-action="hqlaterside">Je sais pas encore : mets-la en secondaire</button></div></div>`;
}
actions.hqlater = (el) => { ui.hqLater = el.dataset.id; render(); };
actions.hqlaterclose = () => { ui.hqLater = null; render(); };
actions.hqlaterside = () => {
  const id = ui.hqLater;
  if (!state.later || state.later.date !== today()) state.later = { date: today(), items: {} };
  state.later.side = { ...(state.later.side || {}), [id]: 1 };
  if (ui.hqFocus === id) ui.hqFocus = null;
  ui.hqLater = null; ui.hqBonus = true; save(); vibrate(10); render();
  toast("Rangée dans tes quêtes secondaires. Fais-la quand tu peux.");
};
actions.hqlaterset = async (el) => {
  const t = el.dataset.v || (document.getElementById("laterTime") || {}).value || "18:00", id = ui.hqLater;
  if (!state.later || state.later.date !== today()) state.later = { date: today(), items: {} };
  state.later.items[id] = t;
  if (ui.hqFocus === id) ui.hqFocus = null;
  ui.hqLater = null; save(); vibrate(10); render();
  toast(`${ico("timer")} Rappel à ${t.replace(":", "h")}`);
  if (typeof track === "function") track("quest_later", { q: id.startsWith("pl-") ? "plan" : id });
  const N = plugin("LocalNotifications"), q = questsFor(today()).find((x) => x.id === id);
  if (!N || !q) return;
  const [hh, mm] = t.split(":").map(Number), at = new Date(); at.setHours(hh, mm, 0, 0);
  if (at <= new Date()) return;
  await N.requestPermissions().catch(() => {});
  await N.schedule({ notifications: [{ id: 340 + (Object.keys(state.later.items).indexOf(id) % 20), title: q.prayer ? "[SYSTÈME] Un moment pour ta prière" : say("[SYSTÈME] C'est l'heure", "[ORDRE] Exécution", true), body: q.prayer ? `${q.title} : prends quelques minutes, au calme.` : hqParse(q).title, sound: "default", schedule: { at, allowWhileIdle: true } }] }).catch(() => {});
};

// Rangs (carte du Parcours) : toucher une étape dit où elle en est.
actions.rankinfo = (el) => {
  const r = RANKS[Number(el.dataset.v)], L = levelInfo(totalXp());
  toast(L.lvl >= r.min ? `Rang ${r.letter} · ${r.name} : atteint` : `Rang ${r.letter} · ${r.name} : au niveau ${r.min}. Sa forme reste secrète jusque-là.`);
};
