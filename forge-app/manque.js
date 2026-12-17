// SOUL LEVELING : « Pas réussi ». Le joueur dit ce qui s'est passé et le Système ajuste la quête au lieu de juger.
// Réveil : heure réelle, objectif rapproché par pas de 15 min. Autres quêtes : trop dur (allégée), pas le temps (version express), oublié (rappel).
const MISS_WHY = [["time", "Pas le temps"], ["tired", "Fatigué"], ["forgot", "Oublié"], ["hard", "Trop dur"]];
const toMin = (t) => { const [h, m] = hm(t, "07:00"); return h * 60 + m; };
const wakeLabel = (t) => t.replace(":", "h").replace(/^0/, "");
const missOf = (d = today()) => (state.miss && state.miss[d]) || {};
const missQuest = (id) => state.quests.find((x) => x.id === id) || questsFor(today()).find((x) => x.id === id);

function missNote(id, why) {
  state.miss = state.miss || {};
  const limit = addDays(today(), -30);
  for (const d in state.miss) if (d < limit) delete state.miss[d];
  (state.miss[today()] = state.miss[today()] || {})[id] = why;
  save();
  if (typeof track === "function") track("quest_miss", { q: id.startsWith("pl-") ? "plan" : id, why });
}

// Trop dur deux fois depuis le dernier ajustement : le premier nombre baisse d'un tiers, sinon la quête passe en version allégée.
function missLighten(q) {
  const since = (state.missAdj || {})[q.id] || "";
  const n = Object.entries(state.miss || {}).filter(([d, m]) => d > since && m[q.id] === "hard").length;
  if (n < 2) return null;
  state.missAdj = { ...(state.missAdj || {}), [q.id]: today() };
  const num = q.title.match(/\d+(?: \d{3})*/);
  if (num) {
    const v = Number(num[0].replace(/ /g, "")), k = v >= 1000 ? 500 : v >= 20 ? 5 : 1;
    const nv = Math.max(k, Math.round((v * 0.7) / k) * k);
    q.title = q.title.replace(num[0], String(nv).replace(/\B(?=(\d{3})+(?!\d))/g, " "));
  } else q.sub = "Version allégée : la moitié compte déjà";
  save();
  return q.title;
}

// Chaque matin : si le lever d'hier est réussi, l'heure avance de 15 min vers l'objectif.
function missDaily() {
  if (!state || state.missDay === today()) return;
  const first = !state.missDay;
  state.missDay = today();
  const a = state.answers, goal = a.wakeGoal;
  if (first || !goal || !a.wake || toMin(a.wake) <= toMin(goal)) return save();
  const y = addDays(today(), -1);
  if (!(state.log[y] && state.log[y].wake)) return save();
  setWake(shiftTime(a.wake, -Math.min(15, toMin(a.wake) - toMin(goal))));
  setTimeout(() => toast(`${ico("bolt")} Réveil avancé à ${wakeLabel(a.wake)}${a.wakeGoal ? `, objectif ${wakeLabel(a.wakeGoal)}` : " : objectif atteint"}`), 900);
}
function setWake(t) {
  const a = state.answers;
  a.wake = t;
  state.asked = state.asked || {}; state.asked.wakeSet = 1;
  if (a.wakeGoal && toMin(t) <= toMin(a.wakeGoal)) delete a.wakeGoal;
  const q = state.quests.find((x) => x.id === "wake");
  if (q) {
    q.title = `Se lever à ${wakeLabel(t)}`;
    q.sub = a.wakeGoal ? `Objectif ${wakeLabel(a.wakeGoal)}, par étapes de 15 min` : "Debout au premier réveil";
  }
  save();
  scheduleReminders();
}

function missSheet() {
  const M = ui.miss, q = missQuest(M.id);
  if (!q) return "";
  const head = `<div class="sys-tag">[SYSTÈME] PAS RÉUSSI</div><h2>${esc(q.title)}</h2>`;
  let body;
  if (M.step === "wake") {
    const now = new Date(), cur = `${pad(now.getHours())}:${pad(Math.floor(now.getMinutes() / 5) * 5)}`;
    const def = toMin(cur) > toMin(state.answers.wake || "07:00") && now.getHours() < 14 ? cur : shiftTime(state.answers.wake || "07:00", 60);
    body = `<p class="sub">Pas de jugement. À quelle heure tu t'es levé${heroGender() === "woman" ? "e" : ""} ?</p>
      <input class="text-in miss-time" id="missTime" type="time" value="${def}">
      <button class="btn primary" data-action="misswake">Valider</button>`;
  } else if (M.step === "wakeplan") {
    const goal = state.answers.wakeGoal || state.answers.wake;
    body = `<p class="sub">Tu t'es levé${heroGender() === "woman" ? "e" : ""} à ${wakeLabel(M.actual)}. Demain, on vise <b>${wakeLabel(M.next)}</b>, puis 15 minutes plus tôt à chaque réussite, jusqu'à ${wakeLabel(goal)}.</p>
      <div class="ask-row"><button class="btn ghost" data-action="misskeep">Garder ${wakeLabel(state.answers.wake)}</button><button class="btn primary" data-action="missstep">D'accord</button></div>`;
  } else if (M.step === "short") {
    body = `<p class="sub">Demain, une version express ? 5 minutes suffiront pour la valider.</p>
      <div class="ask-row"><button class="btn ghost" data-action="missclose">Non merci</button><button class="btn primary" data-action="missexpress">Oui, version express</button></div>`;
  } else if (M.step === "forgot") {
    body = `<p class="sub">À quelle heure veux-tu que le Système te la rappelle chaque jour ?</p>
      <input class="text-in miss-time" id="missTime" type="time" value="${(state.questRemind || {})[q.id] || "18:00"}">
      <button class="btn primary" data-action="missremind">Me la rappeler</button>`;
  } else {
    body = `<p class="sub">${say("Noté. On ajuste, pas de jugement. Qu'est-ce qui s'est passé ?", "Mission manquée. Explique-toi, puis on corrige.")}</p>
      <div class="miss-why">${MISS_WHY.map(([k, n]) => `<button class="btn ghost" data-action="misswhy" data-v="${k}">${n}</button>`).join("")}</div>`;
  }
  return `<div class="modal" data-action="missclose"><div class="sheet miss-sheet" data-action="noop">${head}${body}</div></div>`;
}

actions.qmiss = (el) => {
  const id = el.dataset.id;
  ui.miss = { id, step: id === "wake" ? "wake" : "why" };
  render();
};
actions.missclose = () => { ui.miss = null; render(); };
actions.misswake = () => {
  const actual = document.getElementById("missTime").value || state.answers.wake;
  const late = toMin(actual) - toMin(state.answers.wake || "07:00");
  if (late <= 15) {
    ui.miss = null;
    render();
    toast("Moins de 15 minutes d'écart : la quête compte.");
    return completeQuest(null, missQuest("wake"), null);
  }
  missNote("wake", "late");
  ui.miss = { id: "wake", step: "wakeplan", actual, next: shiftTime(actual, -15) };
  render();
};
actions.missstep = () => {
  const a = state.answers;
  a.wakeGoal = a.wakeGoal || a.wake;
  setWake(ui.miss.next);
  ui.miss = null;
  render();
  toast(`${ico("bolt")} Demain, réveil à ${wakeLabel(a.wake)}`);
};
actions.misskeep = () => { ui.miss = null; render(); toast("Noté. On garde ton heure."); };
actions.misswhy = (el) => {
  const why = el.dataset.v, q = missQuest(ui.miss.id), own = state.quests.includes(q);
  missNote(q.id, why);
  if (why === "time" && own) { ui.miss.step = "short"; return render(); }
  if (why === "forgot") { ui.miss.step = "forgot"; return render(); }
  ui.miss = null;
  render();
  if (why === "tired") return toast(say("Repose-toi. Demain, on repart.", "Récupère cette nuit. Demain, je t'attends à l'heure."));
  if (why === "hard") {
    const t = own && missLighten(q);
    toast(t ? `${ico("check")} Quête allégée : ${t}` : "Noté. Si c'est encore trop dur, le Système l'allégera.");
  } else toast(say("Noté. On ajuste, pas de jugement.", "Noté. Demain, pas d'excuse."));
};
actions.missexpress = () => {
  const q = missQuest(ui.miss.id);
  q.sub = "Version express : 5 minutes suffisent";
  save();
  ui.miss = null;
  render();
  toast(`${ico("check")} Version express activée`);
};
actions.missremind = () => {
  const t = document.getElementById("missTime").value || "18:00";
  state.questRemind = { ...(state.questRemind || {}), [ui.miss.id]: t };
  save();
  ui.miss = null;
  render();
  scheduleReminders();
  toast(`${ico("check")} Rappel chaque jour à ${wakeLabel(t)}`);
};

// Rappels des quêtes oubliées (identifiants 360 à 379), en plus du programme du Système.
const _schedMiss = scheduleReminders;
scheduleReminders = async function () {
  await _schedMiss();
  const N = plugin("LocalNotifications"), R = state && state.questRemind;
  if (!N) return;
  await N.cancel({ notifications: Array.from({ length: 20 }, (_, k) => [{ id: 360 + k }, { id: 300 + k }]).flat() }).catch(() => {});
  // 300 à 319 : anciens numéros, partagés par erreur avec « Ta journée », qui repose donc les siens.
  if (typeof planRemind === "function") await planRemind();
  const list = Object.entries(R || {}).map(([id, t]) => [missQuest(id), t]).filter(([q]) => q).slice(0, 20)
    .map(([q, t], k) => { const [hour, minute] = hm(t, "18:00"); return { id: 360 + k, title: say("[SYSTÈME] Rappel", "[ORDRE] Mission oubliée", true), body: q.title, sound: "default", schedule: { on: { hour, minute }, allowWhileIdle: true } }; });
  if (!list.length) return;
  await N.requestPermissions().catch(() => {});
  await N.schedule({ notifications: list }).catch(() => {});
};

// Carte de quête : lien « Pas réussi » tant qu'elle n'est pas faite, étiquette une fois notée.
const _questCardMiss = questCard;
questCard = function (q) {
  const html = _questCardMiss(q);
  if (q.event || doneOn(today()).includes(q.id)) return html;
  const missed = missOf()[q.id];
  const tag = missed ? `<span class="tag miss">Pas réussi · noté</span>` : "";
  const link = missed ? "" : `<span class="q-miss" role="button" data-action="qmiss" data-id="${esc(q.id)}">Pas réussi</span>`;
  return html.replace('\n    </div>\n    <div class="q-side">', `${link}\n    </div>\n    <div class="q-side">`).replace('<div class="q-tags">', `<div class="q-tags">${tag}`);
};

// Réussie finalement : la note d'échec du jour disparaît.
const _questMiss = actions.quest;
actions.quest = (el) => {
  const m = state && state.miss && state.miss[today()];
  if (m && m[el.dataset.id]) { delete m[el.dataset.id]; save(); }
  _questMiss(el);
};

const _renderMiss = render;
render = function () {
  _renderMiss();
  if (state && ui.screen === "app") {
    missDaily();
    if (ui.miss) $app.insertAdjacentHTML("beforeend", missSheet());
  }
};
