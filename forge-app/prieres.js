// SOUL LEVELING : les prières à l'heure (horaires du jour sur l'accueil, rappels à chaque prière)
// et le vrai réveil de l'iPhone (alarme qui sonne même en silencieux, iOS 26 et plus).
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
// Fin de chaque prière : le lever du soleil pour Fajr, puis la prière suivante ; Isha court jusqu'à minuit.
const PRAYER_END = { Fajr: "Sunrise", Dhuhr: "Asr", Asr: "Maghrib", Maghrib: "Isha", Isha: "" };
// Numéros réservés : 500 à 524 (5 jours × 5 prières) et 540 à 559 (2 jours × 5 prières × 2 relances douces).
// iOS garde au plus 64 notifications en attente : on reste à 45, refaites à chaque ouverture de l'appli.
const PRAYER_DAYS = 5, NUDGE_DAYS = 2;
const PRAYER_IDS = [...Array.from({ length: 25 }, (_, k) => 500 + k), ...Array.from({ length: 20 }, (_, k) => 540 + k), ...Array.from({ length: 15 }, (_, k) => 320 + k)];
const FAITH_ASK = ["faith", "faithOther", "faithGoal", "faithGoalOther", "prayerCity"];
const isFaithQ = (q) => q.stat === "FOI" && /^(f-|pr-)/.test(q.id);
const prayerQuests = () => (state ? state.quests.filter((q) => q.prayer) : []);
const prayerCityOf = () => (state.faith && state.faith.city) || state.answers.prayerCity || "";
const prayerTime = (name, d = today()) => {
  const c = state && state.prayerCal;
  return c && c.city === prayerCityOf() && c.days[d] ? c.days[d][name] || "" : "";
};
const nowHM = () => { const n = new Date(); return `${pad(n.getHours())}:${pad(n.getMinutes())}`; };
// La prière est « en cours » entre son heure et la fin de son temps.
function prayerOpen(q, now = nowHM()) {
  const t = prayerTime(q.prayer), end = PRAYER_END[q.prayer] ? prayerTime(PRAYER_END[q.prayer]) : "24:00";
  return !!t && t <= now && (!end || now < end);
}
// Son temps est passé sans qu'elle soit cochée : elle se rattrape, elle n'est jamais « ratée ».
const prayerLate = (q, now = nowHM()) => {
  const end = PRAYER_END[q.prayer] && prayerTime(PRAYER_END[q.prayer]);
  return !!end && now >= end && !doneOn(today()).includes(q.id);
};
const prayerWeek = (from) => Array.from({ length: 7 }, (_, k) => doneOn(addDays(today(), -from - k)).filter((id) => id.startsWith("pr-")).length).reduce((a, b) => a + b, 0);
const prayerNowActive = () => prayerQuests().some((q) => !doneOn(today()).includes(q.id) && prayerOpen(q));

// Horaires du mois (méthode UOIF), gardés dans la sauvegarde : l'accueil et les rappels marchent hors ligne.
let prayerLoading = false;
async function prayerEnsure(force) {
  if (!state || prayerLoading || !prayerQuests().length) return;
  const city = prayerCityOf();
  if (!city) return;
  const c = state.prayerCal, need = [today(), addDays(today(), 6)];
  if (!force && c && c.city === city && need.every((d) => c.days[d])) return;
  prayerLoading = true;
  try {
    const days = !force && c && c.city === city ? { ...c.days } : {};
    let geo = null;
    for (const ym of [...new Set(need.map((d) => d.slice(0, 7)))]) {
      const [y, m] = ym.split("-");
      let j = await fetch(`https://api.aladhan.com/v1/calendarByCity/${y}/${Number(m)}?city=${encodeURIComponent(city)}&country=France&method=12`).then((r) => r.json()).catch(() => ({}));
      if (j.code !== 200) {
        // Secours : coordonnées de la ville, puis horaires par position.
        if (!geo) geo = ((await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=fr`).then((r) => r.json())).results || [])[0];
        if (!geo) throw new Error("ville");
        j = await fetch(`https://api.aladhan.com/v1/calendar/${y}/${Number(m)}?latitude=${geo.latitude}&longitude=${geo.longitude}&method=12`).then((r) => r.json());
      }
      if (j.code !== 200 || !Array.isArray(j.data)) throw new Error("horaires");
      j.data.forEach((x) => {
        const [dd, mm, yy] = x.date.gregorian.date.split("-");
        days[`${yy}-${mm}-${dd}`] = Object.fromEntries([...PRAYERS, "Sunrise"].map((n) => [n, String(x.timings[n] || "").slice(0, 5)]));
      });
    }
    const from = addDays(today(), -1);
    state.prayerCal = { city, days: Object.fromEntries(Object.entries(days).filter(([d]) => d >= from)) };
    state.prayerErr = null;
    save();
    render();
    scheduleReminders();
  } catch {
    state.prayerErr = city;
    render();
  }
  prayerLoading = false;
}

// Accueil : chaque prière affiche son heure du jour et se range dans le bon moment.
const hqParseBase = hqParse;
hqParse = function (q) {
  if (!q.prayer) return hqParseBase(q);
  const t = prayerTime(q.prayer), h = t ? Number(t.slice(0, 2)) : { Fajr: 6, Dhuhr: 13, Asr: 15, Maghrib: 18, Isha: 20 }[q.prayer];
  return { title: q.title, at: t ? t.replace(":", "h") : "", m: h < 12 ? 0 : h < 17 ? 2 : 3 };
};
// Les prières choisies font toujours partie de la journée, jamais des quêtes secondaires.
const hqListsBase = hqLists;
hqLists = function (d) {
  const L = hqListsBase(d), side = (state.later && state.later.date === (d || today()) && state.later.side) || {};
  const move = L.bonus.filter((q) => q.prayer && !side[q.id]);
  return { ...L, main: [...L.main, ...move], bonus: L.bonus.filter((q) => !move.includes(q)) };
};
// « Maintenant » : la prière en cours passe avant tout le reste ; hors de son temps, elle reste dans la liste.
const hqNowBase = hqNow;
hqNow = function (lists, done) {
  const missed = typeof missOf === "function" ? missOf() : {};
  const cur = !ui.hqFocus && lists.main.find((q) => q.prayer && !done.includes(q.id) && !missed[q.id] && !hqLaterOf(q.id) && prayerOpen(q));
  if (cur) return cur;
  if (ui.hqFocus) return hqNowBase(lists, done);
  return hqNowBase({ ...lists, main: lists.main.filter((q) => !q.prayer), bonus: lists.bonus.filter((q) => !q.prayer) }, done);
};

// Relances douces : une fois le temps bien entamé, une autre avant la fin. Le ton reste le même, même en mode militaire.
const NUDGE_SOFT = [
  (q, end) => `Pas encore eu le temps ? ${q.title} t'attend jusqu'à ${end}. Quelques minutes suffisent.`,
  (q, end) => `Une pause, un souffle, puis ${q.title}. Tu as jusqu'à ${end}.`,
  (q, end) => `Personne ne change en un jour. ${q.title} est un pas de plus, encore possible jusqu'à ${end}.`,
];
const NUDGE_LAST = [
  (q) => `Il reste un peu de temps pour ${q.title}. Pose ce que tu fais, ça peut attendre.`,
  (q) => `${q.title} se termine bientôt. Même fatigué${heroGender() === "woman" ? "e" : ""}, ton effort compte.`,
];
// Heures des deux relances (minutes) : un tiers du temps, 30 min au plus ; puis 25 min avant la fin si le temps est long.
function prayerNudges(name, d) {
  const t = prayerTime(name, d), e = PRAYER_END[name] ? prayerTime(PRAYER_END[name], d) : "24:00";
  if (!t || !e) return [];
  const a = toMin(t), b = toMin(e), len = b - a;
  if (len < 20) return [];
  const one = a + Math.min(30, Math.round(len / 3)), two = name === "Isha" ? Math.min(b - 45, a + 150) : b - 25;
  return two - one >= 20 ? [one, two] : [one];
}
const scheduleRemindersBase = scheduleReminders;
scheduleReminders = async function () {
  await scheduleRemindersBase();
  const N = plugin("LocalNotifications");
  if (!N || !state) return;
  await N.cancel({ notifications: PRAYER_IDS.map((id) => ({ id })) }).catch(() => {});
  const list = prayerNotes();
  if (list.length) await N.schedule({ notifications: list }).catch(() => {});
};
function prayerNotes(now = Date.now()) {
  const R = state.reminders, Q = prayerQuests(), list = [];
  if (!R || !R.on || (R.off || {}).prayer || !Q.length) return list;
  const push = (id, d, min, title, body) => {
    const at = parseYmd(d); at.setHours(Math.floor(min / 60), min % 60, 0, 0);
    if (at.getTime() > now) list.push({ id, title, body, sound: "default", schedule: { at, allowWhileIdle: true } });
  };
  for (let k = 0; k < PRAYER_DAYS; k++) {
    const d = addDays(today(), k), done = k ? [] : doneOn(d);
    Q.forEach((q) => {
      const t = prayerTime(q.prayer, d), i = PRAYERS.indexOf(q.prayer);
      if (!t || done.includes(q.id)) return;
      push(500 + k * 5 + i, d, toMin(t), `[SYSTÈME] ${q.title}`, `C'est l'heure de ${q.sub.replace(/^La /, "la ")}.`);
      if (k >= NUDGE_DAYS || (R.off || {}).prayerNudge) return;
      const e = PRAYER_END[q.prayer] ? prayerTime(PRAYER_END[q.prayer], d) : "", end = e ? wakeLabel(e) : "minuit", day = parseYmd(d).getDate();
      prayerNudges(q.prayer, d).forEach((m, n) => push(540 + k * 10 + i * 2 + n, d, m, q.title, n ? (i === 4 ? "Avant de te coucher, pense à Isha. Finir la journée en paix, ça compte." : NUDGE_LAST[(day + i) % NUDGE_LAST.length](q)) : NUDGE_SOFT[(day + i) % NUDGE_SOFT.length](q, end)));
    });
  }
  return list;
}
// Prière cochée ou décochée : les relances du jour suivent.
const questPr = actions.quest;
actions.quest = (el) => {
  questPr(el);
  if (String(el.dataset.id).startsWith("pr-")) { clearTimeout(ui.prTimer); ui.prTimer = setTimeout(() => scheduleReminders(), 800); }
};

// Dans la liste : une prière dont le temps est passé se rattrape.
const hqRowBase = hqRow;
hqRow = function (q, ...r) {
  const h = hqRowBase(q, ...r);
  return q.prayer && prayerLate(q) ? h.replace("<small>pas réussi, noté</small>", "").replace(/(<button class="hq-title"[^>]*>.*?)<\/button>/s, "$1<small>à rattraper quand tu peux</small></button>") : h;
};

// « Pas encore » et « Pas réussi » pour une prière : des mots et des choix à part, sans quête « allégée » ni « secondaire ».
const clock = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
function prayerSheet(q, close, tag) {
  const now = toMin(nowHM()), open = prayerOpen(q), e = PRAYER_END[q.prayer] ? prayerTime(PRAYER_END[q.prayer]) : "", end = e ? toMin(e) : 1440;
  const late = prayerLate(q), wk = prayerWeek(0), old = prayerWeek(7);
  const slots = (late ? [[15, "Dans 15 min"], [60, "Dans 1 h"], [120, "Dans 2 h"]] : [[10, "Dans 10 min"], [20, "Dans 20 min"], [45, "Dans 45 min"], [90, "Dans 1 h 30"]])
    .filter(([m]) => now + m < (late ? 1439 : end - 5) && (open || late));
  const text = late ? "Son temps est passé, mais ce n'est pas perdu : tu peux la rattraper dès maintenant. Ce qui compte, c'est d'y revenir."
    : open ? `Tu as jusqu'à ${e ? wakeLabel(e) : "minuit"}. Prends le temps de te préparer, le Système te fait signe.`
    : "Son heure n'est pas encore arrivée. Le Système te préviendra.";
  const step = wk > old && old ? `${wk} prières sur 7 jours, contre ${old} la semaine d'avant. Tu avances.` : wk ? `${wk} prière${wk > 1 ? "s" : ""} ces 7 derniers jours. Petit à petit, ça devient une habitude.` : "Commence par une seule aujourd'hui. Le reste viendra petit à petit.";
  return `<div class="modal" data-action="${close}"><div class="sheet miss-sheet" data-action="noop"><div class="sys-tag">[SYSTÈME] ${tag}</div><h2>${esc(q.title)}</h2>
    <p class="sub">${text}</p>
    ${slots.length ? `<div class="miss-why">${slots.map(([m, n]) => `<button class="btn ghost" data-action="prayerlater" data-id="${esc(q.id)}" data-v="${clock(now + m)}">${n}</button>`).join("")}</div>` : ""}
    ${late ? `<button class="btn primary" data-action="prayerdone" data-id="${esc(q.id)}">${ico("check")} Je l'ai rattrapée</button>` : ""}
    <p class="sub small">${step}</p>
    <button class="link hq-side" data-action="${close}">Fermer</button></div></div>`;
}
actions.prayerlater = (el) => { ui.miss = null; ui.hqLater = el.dataset.id; return actions.hqlaterset(el); };
actions.prayerdone = (el) => { ui.miss = null; ui.hqLater = null; actions.quest(el); };
const laterSheetBase = hqLaterSheet;
hqLaterSheet = function () {
  const q = prayerQuests().find((x) => x.id === ui.hqLater);
  return q ? prayerSheet(q, "hqlaterclose", "QUAND TU PEUX") : laterSheetBase();
};
const missSheetBase = missSheet;
missSheet = function () {
  const q = ui.miss && prayerQuests().find((x) => x.id === ui.miss.id);
  return q ? prayerSheet(q, "missclose", "CE N'EST PAS PERDU") : missSheetBase();
};

// Réglages : le ton du Système et les relances de prière.
actions.tone = () => {
  state.answers.tone = { soft: "mix", mix: "army", army: "soft" }[state.answers.tone] || "mix";
  state.asked = state.asked || {}; state.asked.tone = 1;
  save(); vibrate(armyTone() ? [60, 40, 60] : 10); scheduleReminders(); render();
  toast(armyTone() ? "Ton militaire. À partir de maintenant, pas d'excuse." : mixTone() ? "Un peu des deux. Doux d'abord, ferme si tu traînes." : "Ton bienveillant. On avance pas à pas.");
};
const settingsTone = viewSettings;
viewSettings = function () {
  const row = state.answers.life === "crisis" ? "" : setRow(ico("chat"), "Ton du Système", `${armyTone() ? "Militaire : ordres secs et relances" : mixTone() ? "Un peu des deux : doux d'abord, ferme si tu traînes" : "Bienveillant : encouragements, pas à pas"} · touche pour changer`, chevron, 'data-action="tone"');
  return settingsTone().replace('<h3 class="set-title">Son et rappels</h3>\n    <div class="set-group">', (m) => m + row);
};

// Réponses du Système sur la foi : les quêtes de foi sont refaites selon la religion et les objectifs choisis.
const askRefreshBase = askRefresh;
askRefresh = function (id) {
  if (!FAITH_ASK.includes(id)) return askRefreshBase(id);
  if (id === "prayerCity") {
    if (!state.faith || typeof state.faith !== "object") state.faith = { date: today(), done: [], dhikr: 0 };
    state.faith.city = String(state.answers.prayerCity || "").trim().slice(0, 40);
    setTimeout(() => {
      prayerEnsure(true);
      // Pour être prévenu à chaque prière, il faut les rappels : on les propose tout de suite.
      if (NATIVE && !(state.reminders && state.reminders.on)) actions.reminders();
    }, 400);
    return [];
  }
  if (id === "faithGoal") setTimeout(() => prayerEnsure(), 400);
  const fresh = buildProgram(state.answers).filter(isFaithQ), keep = new Set(fresh.map((q) => q.id));
  state.quests = state.quests.filter((q) => !isFaithQ(q) || keep.has(q.id));
  const have = new Set(state.quests.map((q) => q.id));
  const add = fresh.filter((q) => !have.has(q.id)).map((q) => ({ ...q, since: today() }));
  state.quests.push(...add);
  return add;
};

// Vrai réveil : une alarme de l'iPhone (comme celles de l'appli Horloge), qui sonne même en silencieux.
actions.wakealarm = async () => {
  state.reminders = state.reminders || { evening: "20:30" };
  const R = state.reminders, wake = state.answers.wake || "07:00", [hour, minute] = hm(wake, "07:00");
  R.alarm = true;
  R.off = R.off || {};
  delete R.off.wake;
  save();
  const r = !ADMIN && window.Capacitor && window.Capacitor.nativePromise
    ? await window.Capacitor.nativePromise("SystemAlarm", "set", { hour, minute, title: "Réveil du Système" }).catch(() => ({ ok: false }))
    : { ok: false, reason: "web" };
  R.realAlarm = !!(r && r.ok);
  save();
  if (R.realAlarm) toast(`${ico("bolt")} Réveil réglé à ${wakeLabel(wake)}, tous les jours. Il sonne même en silencieux.`);
  else if (r && r.reason === "denied") toast("Autorise les alarmes : Réglages, Soul Leveling, Alarmes.");
  else if (r && r.reason === "unsupported") toast("La vraie alarme demande iOS 26. Le Système t'enverra 3 rappels au réveil à la place.");
  else toast("Le réveil se règle depuis l'appli sur iPhone.");
  if (!R.realAlarm && NATIVE && !R.on) actions.reminders();
  render();
};

// À chaque ouverture et à chaque sortie : horaires à jour, puis rappels refaits pour les jours suivants.
const prayerSync = () => { if (state && prayerQuests().length) { prayerEnsure(); scheduleReminders(); } };
setTimeout(prayerSync, 1200);
document.addEventListener("visibilitychange", prayerSync);
