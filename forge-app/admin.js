// ---------- Mode admin : une partie d'essai pour voir tous les niveaux, rangs et jours sans attendre ----------
// Entrée : 7 touches sur la dernière ligne des Réglages. Sortie : bouton ADMIN, « Quitter ».
// La partie d'essai a sa propre sauvegarde (voir STORAGE_KEY dans app.js). La vraie partie n'est jamais lue ni écrite ici,
// sauf pour en faire une copie au départ. En ligne, rien ne part : pas de compte, pas de classement, pas de mesure.
// À mettre à false avant l'envoi à l'App Store : Apple refuse les fonctions cachées (règle 2.3.1).
const ADMIN_CFG = { enabled: true };

const xpForLevel = (lvl) => { let xp = 0; for (let l = 1; l < lvl; l++) xp += xpToNext(l); return xp; };
function admSwitch(on) {
  clearTimeout(pushTimer);
  try {
    if (on) {
      const real = localStorage.getItem(REAL_KEY);
      if (!localStorage.getItem(ADMIN_KEY) && real) localStorage.setItem(ADMIN_KEY, real);
      localStorage.setItem("soul.admin", "1");
    } else localStorage.removeItem("soul.admin");
  } catch { return toast("Mémoire du téléphone pleine : mode admin impossible."); }
  location.reload();
}
// Reconstruit l'épreuve : on est au jour n, avec `rate` des journées passées réussies (1 = toutes, 0 = aucune).
function admDay(n, rate = 1) {
  const d0 = today();
  state.startDate = addDays(d0, 1 - n);
  state.log = {}; state.extra = []; state.prio = {}; state.later = null; state.miss = {};
  state.chapDone = {}; state.weekBoss = {}; state.titles = {}; state.title = state.aura = null; state.trophies = {}; state.badges = null;
  for (let k = 0; k < n - 1; k++) {
    // Les journées ratées sont réparties régulièrement, pas toutes au début.
    if (Math.floor((k + 1) * rate) === Math.floor(k * rate)) continue;
    const d = addDays(state.startDate, k);
    state.log[d] = Object.fromEntries(questsFor(d).filter((q) => !q.event).map((q) => [q.id, { xp: q.xp, stat: q.stat }]));
  }
  // Les boss des chapitres déjà passés sont vaincus : seul celui du jour reste à affronter.
  for (let k = 0; k < 5 * cycleOf(n); k++) {
    const c = Math.floor(k / 5), end = c * CHALLENGE_DAYS + CHAPTERS[k % 5][1];
    if (end < n) state.chapDone[`${c + 1}-${(k % 5) + 1}`] = { date: addDays(state.startDate, end - 1), feel: 1 };
  }
  state.systemUnlocked = Math.max(1, cycleOf(n) - (dayInCycle(n) === 1 ? 1 : 0)); // jour 101 : l'annonce du nouveau cycle se rejoue
  state.seenLevel = levelInfo(totalXp()).lvl;
  state.unlockSeen = state.seenLevel;
  save();
}
// Va pile au début du niveau demandé. S'il est sous l'XP déjà gagnée, l'historique des quêtes est vidé.
function admLevel(lvl, announce = true) {
  const want = xpForLevel(lvl), from = levelInfo(totalXp()).lvl;
  state.extra = (state.extra || []).filter((e) => e.kind !== "admin");
  if (totalXp() > want) { state.log = {}; state.extra = []; }
  const keys = Object.keys(STATS), add = want - totalXp(), each = Math.floor(add / keys.length);
  if (add > 0) keys.forEach((stat, k) => state.extra.push({ kind: "admin", xp: k ? each : add - each * (keys.length - 1), stat, date: today() }));
  // L'annonce de niveau et celle des lieux ouverts se rejouent, comme pour un vrai passage.
  state.seenLevel = announce ? Math.max(1, Math.min(from, lvl - 1)) : lvl;
  state.unlockSeen = Math.max(1, announce ? Math.min(from, lvl - 1) : lvl);
  save();
}
const admClear = () => document.querySelectorAll(".modal, .levelup, .se-reward, .paywall, .overlay").forEach((e) => e.remove());
function admGo(tab) { closeAdmin(); admClear(); if (tab) { ui.tab = tab; ui.tool = null; } ui.screen = "app"; render(); checkLevelUp(); }

// Un élément sort à droite sans être dans une zone qui défile ou qui coupe : il est invisible pour le joueur.
function admWide() {
  const app = document.getElementById("app");
  return [...app.querySelectorAll("*")].some((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || r.right <= innerWidth + 2 || e.closest("svg") || getComputedStyle(e).position === "fixed") return false;
    for (let p = e.parentElement; p && p !== app; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return false;
    return true;
  });
}
// Ouvre chaque onglet et chaque outil, et note ceux qui plantent ou dépassent de l'écran.
async function admScan() {
  const was = { tab: ui.tab, tool: ui.tool }, bad = [], seen = [];
  const look = async (name) => {
    render(); await new Promise((r) => setTimeout(r, 60));
    seen.push(name);
    if (document.querySelector("#app .rescue")) bad.push(`${name} : écran cassé`);
    else if (admWide()) bad.push(`${name} : dépasse de l'écran`);
    else if ([...document.querySelectorAll("#app img")].some((i) => i.complete && i.getAttribute("src") && !i.naturalWidth)) bad.push(`${name} : image manquante`);
    else if (/\b(undefined|NaN)\b|\[object Object\]/.test(document.getElementById("app").innerText)) bad.push(`${name} : texte cassé`);
  };
  ui.screen = "app"; ui.tool = null;
  for (const [t, n] of [["quests", "Accueil"], ["tools", "Outils"], ["guild", "Guilde"]]) if (tabOpen(t)) { ui.tab = t; await look(n); }
  if (tabOpen("path")) { ui.tab = "path"; for (const [k, n] of PATH_SEGS) { ui.pathSeg = k; await look("Parcours, " + n); } ui.pathSeg = "map"; ui.dayOpen = dayInCycle(); await look("Journée"); ui.dayOpen = null; }
  ui.tab = "profile"; for (const [k, n] of PROF_SEGS) { ui.profSeg = k; await look(n); } ui.profSeg = "hero";
  if (tabOpen("tools")) for (const t of TOOLS) if (toolOpen(t.id)) { ui.tab = "tools"; ui.tool = t.id; await look(t.name); }
  Object.assign(ui, was); render();
  return { seen, bad };
}

const ADM_DAYS = [1, 7, 20, 40, 60, 80, 100, 101];
function viewAdmin() {
  const L = state ? levelInfo(totalXp()) : null, b = (a, v, t, cls = "") => `<button class="${cls}" data-adm="${a}" data-v="${v}">${t}</button>`;
  const quit = `<h3>Sortir</h3><div class="adm-row">${b("quit", "", "Quitter et retrouver ma vraie partie", "wide main")}</div>`;
  const start = `<h3>Partie d'essai</h3><div class="adm-row">${b("copy", "", "Recopier ma vraie partie")}${b("new", "", "Nouveau joueur")}</div>`;
  if (!state) return `<div class="sys-tag">MODE ADMIN</div><p>Fais l'inscription comme un nouveau joueur. Les réglages de niveau arrivent juste après.</p>${start}${quit}`;
  const r = rankFor(L.lvl), rate = ui.admRate ?? 1;
  return `<div class="sys-tag">MODE ADMIN</div>
    <h2>Niveau ${L.lvl} · rang ${r.letter} · jour ${dayNumber()}</h2>
    <p>Partie d'essai : ta vraie progression est à l'abri et rien n'est envoyé en ligne.</p>
    <h3>Niveau</h3>
    <div class="adm-row">${b("lvl", L.lvl - 1, "− 1")}${b("lvl", L.lvl + 1, "+ 1")}<input id="admLvl" type="number" inputmode="numeric" min="1" max="99" placeholder="Niveau" aria-label="Niveau voulu">${b("lvlgo", "", "Aller")}</div>
    <h3>Rang</h3>
    <div class="adm-row">${RANKS.map((x) => b("lvl", x.min, `${x.letter}<small>niv. ${x.min}</small>`, x === r ? "on" : "")).join("")}</div>
    <h3>Jour de l'épreuve</h3>
    <div class="adm-row">${[[1, "Tout réussi"], [0.6, "6 jours sur 10"], [0, "Rien fait"]].map(([v, t]) => b("rate", v, t, v === rate ? "on" : "")).join("")}</div>
    <div class="adm-row">${ADM_DAYS.map((n) => b("day", n, n, n === dayNumber() ? "on" : "")).join("")}</div>
    <p class="small">20, 40, 60, 80 et 100 : boss de chapitre. 101 : nouveau cycle. Changer de jour recalcule le niveau.</p>
    <h3>Aujourd'hui</h3>
    <div class="adm-row">${b("almost", "", "Tout cocher sauf une")}${b("undo", "", "Tout décocher")}</div>
    <h3>Lieux et fonctions</h3>
    <div class="adm-row">${b("mode", "progressive", "Ouverts par niveau", progressive() ? "on" : "")}${b("mode", "all", "Tout ouvert", progressive() ? "" : "on")}</div>
    <h3>Voir une scène</h3>
    <div class="adm-row">${b("scene", "boss", "Boss vaincu")}${b("scene", "loot", "Coffre")}${b("scene", "week", "Boss de la semaine")}${b("scene", "cycle", "Fin des 100 jours")}${b("scene", "titles", "Tous les titres")}${b("scene", "pro", "Soul Pro")}${NATIVE ? b("scene", "notif", "Notification dans 5 s") : ""}</div>
    <h3>Contrôle</h3>
    <div class="adm-row">${b("scan", "", "Vérifier tous les écrans", "wide")}</div>
    ${start}${quit}`;
}
function closeAdmin() { const p = document.getElementById("adm"); if (p) p.remove(); }
function openAdmin() {
  closeAdmin();
  const el = document.createElement("div");
  el.id = "adm";
  el.innerHTML = `<div class="adm-sheet"><button class="adm-x" data-adm="close" aria-label="Fermer">×</button>${viewAdmin()}</div>`;
  el.addEventListener("click", (e) => {
    const x = e.target.closest("[data-adm]");
    if (x) admDo(x.dataset.adm, x.dataset.v); else if (e.target === el) closeAdmin();
  });
  document.body.appendChild(el);
}
const ADM = {
  close: closeAdmin,
  quit: () => admSwitch(false),
  copy() { const real = localStorage.getItem(REAL_KEY); if (!real) return toast("Aucune vraie partie à recopier."); localStorage.setItem(ADMIN_KEY, real); location.reload(); },
  new() { localStorage.removeItem(ADMIN_KEY); location.reload(); },
  lvl(v) { admLevel(Math.min(99, Math.max(1, Math.round(Number(v)) || 1))); admGo(); },
  lvlgo() { const v = document.getElementById("admLvl").value; if (v) ADM.lvl(v); },
  rate(v) { ui.admRate = Number(v); openAdmin(); },
  day(v) { admDay(Number(v), ui.admRate ?? 1); admGo("quests"); },
  almost() {
    const d = today(), L = questsFor(d).filter((q) => !q.event), P = typeof prioOf === "function" && prioOf(d);
    const keep = P && P.length ? P[P.length - 1] : L[L.length - 1].id; // la dernière mission prioritaire : la cocher fait tomber le boss
    const doneN = P && P.length ? L : L.slice(0, needed(d) - 1);
    state.log[d] = Object.fromEntries(doneN.filter((q) => q.id !== keep).map((q) => [q.id, { xp: q.xp, stat: q.stat }]));
    save(); admGo("quests"); toast("Coche la dernière mission pour vaincre le boss.");
  },
  undo() { const d = today(); delete state.log[d]; state.extra = (state.extra || []).filter((e) => e.date !== d || e.kind === "admin"); save(); admGo("quests"); },
  mode(v) { state.unlockMode = v; state.unlockByLevel = 1; state.unlockSeen = levelInfo(totalXp()).lvl; save(); admGo(); },
  async scan() {
    closeAdmin(); admClear();
    const { seen, bad } = await admScan(); admClear();
    modal(`<div class="sys-tag">[SYSTÈME] CONTRÔLE</div><h2>${bad.length ? `${bad.length} problème${bad.length > 1 ? "s" : ""} sur ${seen.length} écrans` : `${seen.length} écrans vérifiés, aucun problème`}</h2>${bad.map((x) => `<p class="sub">${esc(x)}</p>`).join("")}`);
  },
  scene(v) {
    closeAdmin(); admClear();
    if (v === "boss") bossDown();
    if (v === "loot") { state.extra = (state.extra || []).filter((e) => e.kind !== "loot-win" || e.date !== today()); openLoot("win"); }
    if (v === "week") seReward("BOSS DE LA SEMAINE", "Le Gardien de la Constance est vaincu.", ["Aperçu de la scène, sans gain d'XP."]);
    if (v === "cycle") { const c = state.systemUnlocked; admDay(101, ui.admRate ?? 1); ui.tab = "quests"; render(); if (c >= 2 && !document.querySelector(".levelup")) systemUnlock(); }
    if (v === "titles") { state.titles = Object.fromEntries(TITLES.map(([id]) => [id, today()])); state.title = state.title || TITLES[0][0]; save(); ui.tab = "profile"; ui.profSeg = "titles"; ui.tool = null; render(); toast("Tous les titres et toutes les auras sont dans ton profil."); }
    if (v === "pro") openPaywall();
    if (v === "notif") admNotif();
  },
};
async function admNotif() {
  const N = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications; if (!N) return;
  const p = await N.requestPermissions().catch(() => null);
  if (!p || p.display !== "granted") return toast("Autorise les notifications : Réglages, Soul Leveling, Notifications.");
  await N.schedule({ notifications: [{ id: 990001, title: "[SYSTÈME] Essai", body: "Les notifications marchent sur ce téléphone.", sound: "default", schedule: { at: new Date(Date.now() + 5000) } }] }).catch(() => {});
  toast("Verrouille ton téléphone : la notification arrive dans 5 secondes.");
}
function admDo(k, v) { const f = ADM[k]; if (f) f(v); }

if (ADMIN) {
  document.documentElement.classList.add("admin");
  const b = document.createElement("button");
  b.id = "admBtn"; b.type = "button"; b.textContent = "ADMIN";
  b.addEventListener("click", openAdmin);
  document.body.appendChild(b);
} else if (ADMIN_CFG.enabled) {
  let n = 0, last = 0;
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(".foot")) return;
    n = Date.now() - last < 1500 ? n + 1 : 1; last = Date.now();
    if (n < 7) return;
    n = 0;
    ask("Ouvrir le mode admin ? Tu joueras sur une partie d'essai. Ta vraie partie reste intacte.", "Ouvrir", () => admSwitch(true));
  });
}
