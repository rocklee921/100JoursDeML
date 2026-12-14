// ---------- Découverte progressive : l'appli s'ouvre au fil des niveaux, comme un jeu ----------
// Niveau 1 : l'essentiel (missions, Ta journée, questions du Système, profil). Chaque niveau ouvre un lieu, annoncé par le Système.
// Les joueurs déjà installés gardent tout ouvert.
const FOCUS_TOOLS = { body: ["sport"], food: ["nutrition"], sleep: ["sleep"], mind: ["breath", "journal"], discipline: ["focus"], procrast: ["focus"], work: ["focus", "project"],
  learn: ["revision", "library"], culture: ["library", "games"], social: ["ego"], dare: ["project"], faith: ["faith"], money: ["project"] };
// Onglets du bas : [niveau, nom affiché dans l'annonce]
const TAB_LVL = { path: [2, "Parcours"], tools: [3, "Outils"], guild: [3, "Guilde"] };
// Niveau d'ouverture de chaque outil quand il ne sert pas un objectif d'inscription (ceux-là s'ouvrent avec l'onglet Outils).
const TOOL_LVL = { focus: 4, breath: 4, journal: 4, sport: 5, nutrition: 5, sleep: 5, arena: 6, games: 6, path: 6, ego: 7, library: 7, revision: 7, project: 7, faith: 7, look: 8, report: 8, coach: 8, listen: 8, share: 8 };
// Fonctions de l'aventure : [niveau, titre, explication]
const FEATURES = {
  boss: [2, "Le boss du jour", "Chaque mission accomplie lui retire des points de vie."],
  rituals: [2, "Les rituels guidés", "Un matin et un soir pas à pas, avec chrono et écran verrouillé. 25 XP chacun."],
  mentor: [3, "Ton mentor et les chapitres", "Ton histoire en chapitres, avec un conseil adapté chaque jour."],
  weekboss: [4, "Le boss de la semaine", "Le Gardien de la Constance : 15 quêtes en 7 jours pour le vaincre."],
  titles: [5, "Les titres et les auras", "Chaque vrai accomplissement te donne un titre, certains une aura pour ton héros."],
  events: [5, "Les épreuves de saison", "Un défi commun à tous les joueurs, avec un trophée à gagner."],
  arena: [6, "L'Arène", "Des jeux à plusieurs et en solo : Les Ombres, les échecs, Le Lien, le Tribunal."],
};
const LVL_ALL = 8;
const progressive = () => !!(state && state.unlockMode === "progressive");
const discoLevel = () => (state ? levelInfo(totalXp()).lvl : 1);
function toolLevel(id) {
  if (!progressive()) return 1;
  const goal = (state.answers.focus || []).some((f) => (FOCUS_TOOLS[f] || []).includes(id));
  return goal ? TAB_LVL.tools[0] : TOOL_LVL[id] || TAB_LVL.tools[0];
}
const toolOpen = (id) => discoLevel() >= toolLevel(id);
const featureOpen = (k) => !progressive() || discoLevel() >= FEATURES[k][0];
const tabOpen = (t) => !progressive() || !TAB_LVL[t] || (t === "guild" && cloud.user) || discoLevel() >= TAB_LVL[t][0];

// Joueurs déjà installés avant cette mise à jour : tout reste ouvert. Les nouveaux passent en découverte progressive.
if (state && !state.unlockMode) { state.unlockMode = "all"; save(); }
// Comptes créés avec l'ancienne découverte par jour : on repart sur les niveaux, en gardant ce qui est déjà annoncé.
if (state && state.unlockMode === "progressive" && !state.unlockByLevel) { state.unlockByLevel = 1; state.unlockSeen = discoLevel(); save(); }
const launchDisco = actions.launch;
actions.launch = (el) => { launchDisco(el); if (state) { state.unlockMode = "progressive"; state.unlockByLevel = 1; state.unlockSeen = 1; save(); render(); } };
actions.unlockall = () => { state.unlockMode = "all"; save(); toast("Tout est débloqué."); render(); };

// Les outils pas encore ouverts annoncent leur niveau au lieu de s'ouvrir.
const toolDisco = actions.tool;
actions.tool = (el) => {
  const id = el.dataset.v;
  if (id && !toolOpen(id)) { vibrate([20, 30, 20]); return toast(`${(TOOLS.find((t) => t.id === id) || {}).name || "Ce lieu"} s'ouvre au niveau ${toolLevel(id)}.`); }
  toolDisco(el);
};
const programDisco = actions.program;
if (programDisco) actions.program = (el) => (el.dataset.v && !toolOpen(el.dataset.v) ? toast(`Ce lieu s'ouvre au niveau ${toolLevel(el.dataset.v)}.`) : programDisco(el));
const tabDisco = actions.tab;
actions.tab = (el) => (tabOpen(el.dataset.v) ? tabDisco(el) : toast(`${TAB_LVL[el.dataset.v][1]} s'ouvre au niveau ${TAB_LVL[el.dataset.v][0]}.`));
const ritualDisco = ritualCard;
ritualCard = function () { return featureOpen("rituals") ? ritualDisco() : ""; };
const weekBossDisco = weekBossCard;
weekBossCard = function () { return featureOpen("weekboss") ? weekBossDisco() : ""; };
const titlesDisco = titlesCheck;
titlesCheck = function () { if (featureOpen("titles")) titlesDisco(); };
const bossDisco = chapterBossCard;
chapterBossCard = function () { return featureOpen("boss") ? bossDisco() : ""; };
const progressDisco = dayProgress;
dayProgress = function () { return featureOpen("boss") ? progressDisco() : ""; };
const mentorDisco = mentorCard;
mentorCard = function () { return featureOpen("mentor") ? mentorDisco() : ""; };
const chapterDisco = chapterCard;
chapterCard = function (...a) { return featureOpen("mentor") ? chapterDisco(...a) : ""; };
const eventDisco = eventCard;
eventCard = function () { return featureOpen("events") ? eventDisco() : ""; };

// Après chaque affichage : onglets fermés en gris, outils fermés avec leur niveau d'ouverture.
const renderDisco = window.render;
window.render = function (...a) {
  if (progressive() && ui.screen === "app" && !tabOpen(ui.tab)) ui.tab = "quests";
  const r = renderDisco.apply(this, a);
  if (progressive() && ui.screen === "app") {
    document.querySelectorAll(".tabbar [data-action=tab]").forEach((b) => { if (!tabOpen(b.dataset.v)) b.classList.add("disco-tab"); });
    document.querySelectorAll('.tools-grid [data-action="tool"], .kg-place[data-action="tool"]').forEach((b) => {
      const id = b.dataset.v; if (!id || toolOpen(id) || b.classList.contains("disco-lock")) return;
      b.classList.add("disco-lock"); b.insertAdjacentHTML("beforeend", `<span class="disco-pill">${ico("lock")} Niv. ${toolLevel(id)}</span>`);
    });
    const adv = document.querySelector(".home-adv");
    if (adv && !adv.children.length) { adv.remove(); const h = document.querySelector(".home-sec"); if (h) h.remove(); }
    setTimeout(discoAnnounce, 700);
  }
  return r;
};
// Le Système annonce ce qui vient de s'ouvrir, une fois par niveau.
function discoAnnounce() {
  if (!progressive() || ui.screen !== "app" || document.querySelector(".levelup, .se-reward") || (state.unlockSeen || 1) >= discoLevel()) return;
  const from = (state.unlockSeen || 1) + 1, to = discoLevel();
  const inRange = (l) => l >= from && l <= to;
  const tabs = Object.values(TAB_LVL).filter(([l]) => inRange(l));
  const feats = Object.values(FEATURES).filter(([l]) => inRange(l));
  const tools = TOOLS.filter((t) => toolLevel(t.id) > TAB_LVL.tools[0] && inRange(toolLevel(t.id)));
  state.unlockSeen = to; save();
  if (!tabs.length && !feats.length && !tools.length) return;
  const lines = [...tabs.map(([, n]) => `<b>Nouvel onglet</b> · ${esc(n)}`), ...feats.map(([, n, t]) => `<b>${esc(n)}</b> · ${esc(t)}`), ...(tools.length ? [`<b>Nouveaux outils</b> · ${tools.map((t) => esc(t.name)).join(", ")}`] : [])];
  seReward("NOUVEAU LIEU DÉBLOQUÉ", to >= LVL_ALL ? "Tout le royaume est ouvert." : `Niveau ${to} : le royaume s'agrandit.`, lines);
  render();
}
// Réglages : passer la découverte et tout ouvrir d'un coup.
const settingsDisco = viewSettings;
viewSettings = function () {
  const html = settingsDisco();
  if (!progressive() || discoLevel() >= LVL_ALL) return html;
  return html.replace('<h3 class="set-title">Aide</h3>', `<h3 class="set-title">Découverte</h3><div class="set-group">${setRow(ico("lock"), "Tout débloquer maintenant", "Les onglets, les outils et l'Arène s'ouvrent normalement en montant de niveau", chevron, 'data-action="unlockall"')}</div><h3 class="set-title">Aide</h3>`);
};
