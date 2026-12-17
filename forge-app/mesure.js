// ---------- Mesure des usages : savoir combien de joueurs reviennent, sans savoir qui ils sont ----------
// Un identifiant au hasard par téléphone, aucun nom, e-mail, réponse d'inscription ni texte écrit.
// Les événements partent par petits paquets vers la table `events` de Supabase (supabase/mesure.sql), en écriture seule.
// Réglages > « Mesure anonyme » coupe tout : rien n'est plus enregistré ni envoyé.
const MES_KEY = "soul.mesure", MES_Q = "soul.mesure.q";
const MES_EVENTS = ["install", "open", "day_end", "onboarding_done", "level", "tab", "tool", "plan_add", "ask_answer", "paywall_view", "unlock_all"];
const mesOn = () => { if (ADMIN) return false; try { return localStorage.getItem(MES_KEY + ".off") !== "1"; } catch (e) { return false; } };
function mesId() {
  try {
    let id = localStorage.getItem(MES_KEY + ".id");
    if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)); localStorage.setItem(MES_KEY + ".id", id); }
    return id;
  } catch (e) { return null; }
}
const mesQueue = () => { try { return JSON.parse(localStorage.getItem(MES_Q) || "[]"); } catch (e) { return []; } };
const mesStore = (q) => { try { localStorage.setItem(MES_Q, JSON.stringify(q.slice(-200))); } catch (e) {} };

// Un événement = son nom, le jour de l'épreuve, le niveau et au plus quelques valeurs courtes (jamais de texte du joueur).
function track(name, props = {}) {
  if (!mesOn() || !MES_EVENTS.includes(name)) return;
  const device = mesId(); if (!device) return;
  const ev = { device, name, day: state ? Math.min(dayNumber(), 100000) : 0, level: state ? levelInfo(totalXp()).lvl : 0,
    props: { ...props, src: NATIVE ? "ios" : "web", mode: state ? state.startMode || "full" : "" }, at: new Date().toISOString() };
  const q = mesQueue(); q.push(ev); mesStore(q);
  if (q.length >= 10) mesFlush();
}
let mesBusy = false;
async function mesFlush() {
  const cfg = window.SOUL_CONFIG || {};
  // Essais sur ordinateur et tests automatiques : rien ne part vers les vrais chiffres.
  if (!NATIVE && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  if (mesBusy || !mesOn() || !cfg.supabaseUrl || !cfg.supabaseAnonKey || !navigator.onLine) return;
  const q = mesQueue(); if (!q.length) return;
  mesBusy = true;
  const batch = q.slice(0, 50);
  try {
    const r = await fetch(`${cfg.supabaseUrl}/rest/v1/events`, { method: "POST", headers: { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(batch) });
    // Envoyé, ou refusé pour de bon (table absente, ligne invalide) : on retire le paquet pour ne pas bloquer la file.
    if (r.ok || (r.status >= 400 && r.status < 500)) mesStore(mesQueue().slice(batch.length));
  } catch (e) {}
  mesBusy = false;
}

// Premier lancement, puis une ouverture par jour, avec le bilan de la veille (quêtes faites, journée validée).
function mesDaily() {
  if (!mesOn()) return;
  let seen; try { seen = localStorage.getItem(MES_KEY + ".day"); } catch (e) { return; }
  const d = typeof today === "function" ? today() : "";
  if (!localStorage.getItem(MES_KEY + ".id")) track("install", { existing: !!state });
  if (seen === d) return;
  if (seen && state) {
    const done = doneOn(seen).length, all = questsFor(seen).length;
    track("day_end", { done, count: all, validated: !!dayValidated(seen), since: diffDays(seen, d) });
  }
  try { localStorage.setItem(MES_KEY + ".day", d); } catch (e) {}
  track("open");
}

// Points de passage : fin d'inscription, onglets, outils, Ta journée, questions du Système, écran Soul Pro.
const launchMes = actions.launch;
actions.launch = (el) => { launchMes(el); if (state) track("onboarding_done"); };
const tabMes = actions.tab;
actions.tab = (el) => { tabMes(el); if (el && el.dataset.v) track("tab", { v: el.dataset.v }); };
const toolMes = actions.tool;
actions.tool = (el) => { toolMes(el); if (el && el.dataset.v && el.dataset.v !== "faith") track("tool", { v: el.dataset.v }); };
const planMes = actions.planadd;
if (planMes) actions.planadd = () => { const n = (planOf() || { items: [] }).items.length; planMes(); const P = planOf(); if (P) track("plan_add", { items: P.items.length - n, rest: !!P.rest }); };
if (typeof askAnswer === "function") { const askMes = askAnswer; askAnswer = function (s, v) { const r = askMes.apply(this, arguments); if (!(s && /^(faith|prayer)/.test(s.id))) track("ask_answer", { q: s && s.id }); return r; }; }
if (typeof openPaywall === "function") { const payMes = openPaywall; openPaywall = function () { track("paywall_view"); return payMes.apply(this, arguments); }; }
const unlockMes = actions.unlockall;
if (unlockMes) actions.unlockall = () => { unlockMes(); track("unlock_all"); };

// Montée de niveau repérée après chaque affichage.
const renderMes = window.render;
window.render = function (...a) {
  const r = renderMes.apply(this, a);
  if (state && mesOn()) {
    const lvl = levelInfo(totalXp()).lvl; let last = 0;
    try { last = Number(localStorage.getItem(MES_KEY + ".lvl")) || 0; localStorage.setItem(MES_KEY + ".lvl", lvl); } catch (e) {}
    if (last && lvl > last) track("level", { to: lvl });
  }
  return r;
};

// Réglages : la mesure se coupe d'un geste, et la file en attente est vidée.
actions.mesure = () => {
  try { if (mesOn()) { localStorage.setItem(MES_KEY + ".off", "1"); localStorage.removeItem(MES_Q); } else localStorage.removeItem(MES_KEY + ".off"); } catch (e) {}
  toast(mesOn() ? "Mesure anonyme activée. Merci, ça aide à améliorer l'appli." : "Mesure anonyme coupée. Plus rien n'est envoyé.");
  render();
};
const settingsMes = viewSettings;
viewSettings = function () {
  return settingsMes().replace('<a class="set-row" href="privacy.html"', `${setRow(ico("eye"), "Mesure anonyme", "Compte les retours et les quêtes faites, sans ton nom ni ce que tu écris. Aide à améliorer l'appli", toggle(mesOn()), 'data-action="mesure"')}<a class="set-row" href="privacy.html"`);
};

mesDaily();
setTimeout(mesFlush, 4000);
setInterval(mesFlush, 60000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { mesDaily(); setTimeout(mesFlush, 2000); } else mesFlush(); });
