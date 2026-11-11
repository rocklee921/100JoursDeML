// ---------- Découverte progressive : l'appli s'ouvre au fil de la première semaine ----------
// Jour 1 : l'essentiel (3 missions, boss du jour, mentor) et les outils de tes objectifs d'inscription.
// Puis un nouveau lieu presque chaque jour, annoncé par le Système. Les joueurs déjà installés gardent tout ouvert.
const FOCUS_TOOLS = { body: ["sport"], food: ["nutrition"], sleep: ["sleep"], mind: ["breath", "journal"], discipline: ["focus"], procrast: ["focus"], work: ["focus", "project"],
  learn: ["revision", "library"], culture: ["library", "games"], social: ["ego"], dare: ["project"], faith: ["faith"], money: ["project"] };
// Jour d'ouverture de chaque outil quand il ne sert pas un objectif d'inscription.
const TOOL_DAY = { focus: 2, breath: 2, journal: 2, sport: 3, nutrition: 3, sleep: 3, arena: 4, games: 4, path: 5, ego: 5, library: 6, revision: 6, project: 6, look: 6, faith: 6, report: 7, coach: 7, listen: 7, share: 7 };
// Fonctions de l'aventure : [jour, titre, explication]
const FEATURES = {
  rituals: [2, "Les rituels guidés", "Un matin et un soir pas à pas, avec chrono et écran verrouillé. 25 XP chacun."],
  weekboss: [3, "Le boss de la semaine", "Le Gardien de la Constance : 15 quêtes en 7 jours pour le vaincre."],
  arena: [4, "L'Arène", "Des jeux à plusieurs et en solo : Les Ombres, les échecs, Le Lien, le Tribunal."],
  path: [5, "Ta voie et sa carte de maîtrise", "Choisis Ombre ou Lumière et fais monter tes arts de F à S."],
  titles: [7, "Les titres et les auras", "Chaque vrai accomplissement te donne un titre, certains une aura pour ton héros."],
};
const progressive = () => !!(state && state.unlockMode === "progressive");
const discoDay = () => (state ? Math.min(dayNumber(), CHALLENGE_DAYS) : 1);
function toolDay(id) {
  if (!progressive()) return 1;
  const goal = (state.answers.focus || []).some((f) => (FOCUS_TOOLS[f] || []).includes(id));
  return goal ? 1 : TOOL_DAY[id] || 1;
}
const toolOpen = (id) => discoDay() >= toolDay(id);
const featureOpen = (k) => !progressive() || discoDay() >= FEATURES[k][0];

// Joueurs déjà installés avant cette mise à jour : tout reste ouvert. Les nouveaux passent en découverte progressive.
if (state && !state.unlockMode) { state.unlockMode = "all"; save(); }
const launchDisco = actions.launch;
actions.launch = (el) => { launchDisco(el); if (state) { state.unlockMode = "progressive"; state.unlockSeen = 1; save(); } };
actions.unlockall = () => { state.unlockMode = "all"; save(); toast("Tout est débloqué."); render(); };

// Les outils pas encore ouverts annoncent leur jour au lieu de s'ouvrir.
const toolDisco = actions.tool;
actions.tool = (el) => {
  const id = el.dataset.v;
  if (id && !toolOpen(id)) { vibrate([20, 30, 20]); return toast(`${(TOOLS.find((t) => t.id === id) || {}).name || "Ce lieu"} s'ouvre au jour ${toolDay(id)}.`); }
  toolDisco(el);
};
const programDisco = actions.program;
if (programDisco) actions.program = (el) => (el.dataset.v && !toolOpen(el.dataset.v) ? toast(`Ce lieu s'ouvre au jour ${toolDay(el.dataset.v)}.`) : programDisco(el));
const ritualDisco = ritualCard;
ritualCard = function () { return featureOpen("rituals") ? ritualDisco() : ""; };
const weekBossDisco = weekBossCard;
weekBossCard = function () { return featureOpen("weekboss") ? weekBossDisco() : ""; };
const titlesDisco = titlesCheck;
titlesCheck = function () { if (featureOpen("titles")) titlesDisco(); };

// Après chaque affichage : les outils fermés passent en gris avec leur jour d'ouverture.
const renderDisco = window.render;
window.render = function (...a) {
  const r = renderDisco.apply(this, a);
  if (progressive()) {
    document.querySelectorAll('.tools-grid [data-action="tool"], .kg-place[data-action="tool"]').forEach((b) => {
      const id = b.dataset.v; if (!id || toolOpen(id) || b.classList.contains("disco-lock")) return;
      b.classList.add("disco-lock"); b.insertAdjacentHTML("beforeend", `<span class="disco-pill">${ico("lock")} J${toolDay(id)}</span>`);
    });
    setTimeout(discoAnnounce, 700);
  }
  return r;
};
// Le Système annonce ce qui vient de s'ouvrir, une fois par jour.
function discoAnnounce() {
  if (!progressive() || ui.screen !== "app" || document.querySelector(".levelup") || (state.unlockSeen || 1) >= discoDay()) return;
  const from = (state.unlockSeen || 1) + 1, to = discoDay();
  const feats = Object.values(FEATURES).filter(([d]) => d >= from && d <= to);
  const tools = TOOLS.filter((t) => { const d = toolDay(t.id); return d >= from && d <= to; });
  state.unlockSeen = to; save();
  if (!feats.length && !tools.length) return;
  const lines = [...feats.map(([, n, t]) => `<b>${esc(n)}</b> · ${esc(t)}`), ...(tools.length ? [`<b>Nouveaux outils</b> · ${tools.map((t) => esc(t.name)).join(", ")}`] : [])];
  seReward("NOUVEAU LIEU DÉBLOQUÉ", to >= 7 ? "Tout le royaume est ouvert." : `Jour ${to} : le royaume s'agrandit.`, lines);
}
// Réglages : passer la découverte et tout ouvrir d'un coup.
const settingsDisco = viewSettings;
viewSettings = function () {
  const html = settingsDisco();
  if (!progressive() || discoDay() >= 7) return html;
  return html.replace('<h3 class="set-title">Aide</h3>', `<h3 class="set-title">Découverte</h3><div class="set-group">${setRow(ico("lock"), "Tout débloquer maintenant", "Les outils et l'Arène s'ouvrent normalement au fil de ta première semaine", chevron, 'data-action="unlockall"')}</div><h3 class="set-title">Aide</h3>`);
};
