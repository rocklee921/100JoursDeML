// SOUL LEVELING : les prières à l'heure (horaires du jour sur l'accueil, rappels à chaque prière)
// et le vrai réveil de l'iPhone (alarme qui sonne même en silencieux, iOS 26 et plus).
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
// Fin de chaque prière : le lever du soleil pour Fajr, puis la prière suivante ; Isha court jusqu'à minuit.
const PRAYER_END = { Fajr: "Sunrise", Dhuhr: "Asr", Asr: "Maghrib", Maghrib: "Isha", Isha: "" };
const PRAYER_IDS = Array.from({ length: 35 }, (_, k) => 300 + k); // 7 jours × 5 prières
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
  const cur = !ui.hqFocus && lists.main.find((q) => q.prayer && !done.includes(q.id) && !missed[q.id] && prayerOpen(q));
  if (cur) return cur;
  if (ui.hqFocus) return hqNowBase(lists, done);
  return hqNowBase({ ...lists, main: lists.main.filter((q) => !q.prayer), bonus: lists.bonus.filter((q) => !q.prayer) }, done);
};

// Rappels : une notification à l'heure de chaque prière, sur 7 jours (refaits à chaque ouverture).
const scheduleRemindersBase = scheduleReminders;
scheduleReminders = async function () {
  await scheduleRemindersBase();
  const N = plugin("LocalNotifications");
  if (!N || !state) return;
  await N.cancel({ notifications: PRAYER_IDS.map((id) => ({ id })) }).catch(() => {});
  const R = state.reminders, Q = prayerQuests();
  if (!R || !R.on || (R.off || {}).prayer || !Q.length) return;
  const list = [], now = Date.now();
  for (let k = 0; k < 7; k++) {
    const d = addDays(today(), k);
    Q.forEach((q) => {
      const t = prayerTime(q.prayer, d);
      if (!t) return;
      const at = parseYmd(d), [h, m] = t.split(":").map(Number);
      at.setHours(h, m, 0, 0);
      if (at.getTime() > now) list.push({ id: 300 + k * 5 + PRAYERS.indexOf(q.prayer), title: `[SYSTÈME] ${q.title}`, body: `C'est l'heure de ${q.sub.replace(/^La /, "la ")}. +${q.xp} XP de Foi.`, sound: "default", schedule: { at, allowWhileIdle: true } });
    });
  }
  if (list.length) await N.schedule({ notifications: list }).catch(() => {});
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
  const r = window.Capacitor && window.Capacitor.nativePromise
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

setTimeout(() => prayerEnsure(), 1200);
document.addEventListener("visibilitychange", () => { if (!document.hidden) prayerEnsure(); });
