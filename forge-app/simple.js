// ---------- Démarrage en douceur ----------
// Inscription courte (6 écrans), puis les autres questions arrivent une par une sur l'accueil, 3 par jour,
// pour affiner le programme sans tout demander d'un coup. Héroïne et textes accordés pour les filles. Moins d'illustrations.
const CORE_STEPS = ["name", "gender", "age", "life", "focus", "time"];
// Jamais posées en question du jour : l'interface se change dans les réglages, la voie se choisit en ouvrant le Parcours.
const ASK_SKIP = ["theme", "path", "mindIssue", "duration", "coping", "mbtiKnow", "mbti", "mt0", "mt1", "mt2", "mt3"];
// Posées en premier : elles changent tout de suite les heures et les quêtes du jour.
const ASK_FIRST = ["wake", "faith", "faithOther", "faithGoal", "faithGoalOther", "prayerCity", "tone", "sports", "quit", "status"];
const ASK_PER_DAY = 3;
QUIZ.splice(1, 0, {
  id: "gender", type: "single", q: "Tu es…", sub: "Pour dessiner ton héros et accorder les textes.",
  options: [{ v: "woman", label: "Une fille" }, { v: "man", label: "Un garçon" }, { v: "neutral", label: "Je préfère ne pas le dire" }],
});

// Comptes créés avant cette mise à jour : l'inscription complète a déjà été faite.
if (state && !state.startMode) { state.startMode = "full"; save(); }
const shortStart = () => !!(state && state.startMode === "short");

const quizStepsFull = quizSteps;
quizSteps = function () { return quizStepsFull().filter((s) => CORE_STEPS.includes(s.id)); };

// Après l'analyse : directement le programme puis le pacte (les écrans d'explication restent dans le Profil et l'aide).
const SKIP_SCREENS = ["baseline", "summary", "archetype", "radar", "science", "howto"];
const renderSimple = window.render;
window.render = function (...a) {
  if (!state && SKIP_SCREENS.includes(ui.screen)) ui.screen = "reveal";
  const r = renderSimple.apply(this, a);
  // Les réponses pas encore données (frein, archétype…) ne laissent pas de ligne vide sur le programme.
  if (ui.screen === "reveal") document.querySelectorAll(".recap-row").forEach((row) => { if ((row.querySelector("b") || {}).textContent === "—") row.remove(); });
  return r;
};

const launchSimple = actions.launch;
actions.launch = (el) => {
  const a = ui.quiz.answers;
  a.theme = a.theme || "forge";
  a.wake = a.wake || "07:00";
  launchSimple(el);
  // On arrive directement sur l'accueil : la photo de départ reste proposée dans Outils, sans s'imposer au premier lancement.
  if (state) { state.startMode = "short"; state.asked = {}; state.askLog = {}; ui.tool = null; ui.tf = null; save(); render(); }
};

// ---------- Questions du Système ----------
function nextAsk() {
  const a = state.answers, asked = state.asked || {};
  // L'heure du réveil se règle déjà par « Pas réussi » (palier de 15 min) : on ne la redemande pas.
  const ok = (s) => !(s.id === "wake" && (a.wakeGoal || asked.wakeSet)) && !CORE_STEPS.includes(s.id) && !ASK_SKIP.includes(s.id) && !asked[s.id] && (!s.showIf || s.showIf(a));
  return ASK_FIRST.map((id) => QUIZ.find((s) => s.id === id)).find((s) => s && ok(s)) || QUIZ.find(ok);
}
const askedToday = () => ((state.askLog || {})[today()] || 0);
function askCard() {
  if (!shortStart() || state.askSnooze === today() || askedToday() >= ASK_PER_DAY) return "";
  const s = nextAsk();
  if (!s) return "";
  const a = state.answers, cur = ui.askTmp && ui.askTmp.id === s.id ? ui.askTmp.v : a[s.id];
  const opts = (s.options || []).filter((o) => !o.adult || !["u16", "16"].includes(a.age));
  let body = "";
  if (s.type === "single" || s.type === "choice-grid") {
    body = `<div class="ask-opts ${s.type === "choice-grid" ? "grid" : ""}">${opts.map((o) => `<button class="chip-s" data-action="askpick" data-v="${esc(o.v)}">${esc(o.label)}</button>`).join("")}</div>`;
  } else if (s.type === "multi") {
    const sel = all(cur);
    body = `<div class="ask-opts">${opts.map((o) => `<button class="chip-s ${sel.includes(o.v) ? "on" : ""}" data-action="asktoggle" data-v="${esc(o.v)}">${esc(o.label)}</button>`).join("")}</div>
      <button class="btn primary small" data-action="askmulti" ${sel.length || s.id === "quit" ? "" : "disabled"}>Valider</button>`;
  } else if (s.type === "slider") {
    body = `<input type="range" id="ask-range" min="${s.min}" max="${s.max}" value="${cur == null ? Math.round((s.min + s.max) / 2) : cur}"><div class="slider-labels"><span>${esc(s.left)}</span><span>${esc(s.right)}</span></div>
      <button class="btn primary small" data-action="askrange">Valider</button>`;
  } else {
    body = `<input class="text-in ask-in" id="ask-in" maxlength="60" autocomplete="off" placeholder="${esc(s.placeholder || "")}" value="${esc(cur || "")}">
      ${s.suggestions ? `<div class="ask-opts">${s.suggestions.slice(0, 4).map((t) => `<button class="chip-s" data-action="asksugg" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div>` : ""}
      <button class="btn primary small" data-action="asktext">Valider</button>`;
  }
  return `<section class="ask-card">
    <div class="ask-head"><small>QUESTION DU SYSTÈME · ${askedToday() + 1}/${ASK_PER_DAY}</small><button class="link" data-action="asklater">Plus tard</button></div>
    <h3>${esc(s.q)}</h3>${s.sub ? `<p>${esc(s.sub)}</p>` : ""}
    ${body}
    <em class="ask-why">Chaque réponse affine ton programme · +5 XP</em>
  </section>`;
}
// Une nouvelle réponse peut ajouter une quête qui manquait (sport choisi, habitude à quitter…). Rien n'est retiré.
function askRefresh(id) {
  const fresh = buildProgram(state.answers), have = new Set(state.quests.map((q) => q.id));
  if (id === "wake") { const w = state.quests.find((q) => q.id === "wake"), f = fresh.find((q) => q.id === "wake"); if (w && f) w.title = f.title; }
  const add = fresh.filter((q) => !have.has(q.id)).slice(0, 2).map((q) => ({ ...q, since: today() }));
  state.quests.push(...add);
  return add;
}
function askAnswer(s, v) {
  state.answers[s.id] = v;
  if (s.id === "wake") { delete state.answers.wakeGoal; if (typeof setWake === "function") setWake(v); }
  if (s.id === "tone") scheduleReminders(); // les rappels déjà prévus changent de ton tout de suite
  state.asked = state.asked || {}; state.asked[s.id] = 1;
  state.askLog = state.askLog || {}; state.askLog[today()] = askedToday() + 1;
  ui.askTmp = null;
  const added = askRefresh(s.id);
  state.archetype = archetypeFor(state.answers).name;
  save();
  vibrate(10);
  awardExtra("ask", 5, "MEN", ASK_PER_DAY);
  if (added.length) setTimeout(() => toast(`Nouvelle quête : ${added.map((q) => q.title).join(", ")}`), 1600);
  if (!nextAsk()) setTimeout(() => toast("Le Système te connaît maintenant. Ton programme est complet."), 1600);
  if (typeof syncWidget === "function") syncWidget();
  render();
}
const askStep = () => nextAsk();
actions.askpick = (el) => { const s = askStep(); const o = s && s.options.find((x) => String(x.v) === el.dataset.v); if (o) askAnswer(s, o.v); };
actions.asktoggle = (el) => {
  const s = askStep(); if (!s) return;
  let sel = all(ui.askTmp && ui.askTmp.id === s.id ? ui.askTmp.v : state.answers[s.id]);
  const o = s.options.find((x) => String(x.v) === el.dataset.v);
  if (sel.includes(o.v)) sel = sel.filter((x) => x !== o.v);
  else if (s.exclusive === o.v) sel = [o.v];
  else { sel = sel.filter((x) => x !== s.exclusive); if (s.max && sel.length >= s.max) return toast(`Maximum ${s.max} choix.`); sel.push(o.v); }
  ui.askTmp = { id: s.id, v: sel };
  render();
};
actions.askmulti = () => { const s = askStep(); if (s) askAnswer(s, all(ui.askTmp && ui.askTmp.id === s.id ? ui.askTmp.v : state.answers[s.id])); };
actions.askrange = () => { const s = askStep(), r = document.getElementById("ask-range"); if (s && r) askAnswer(s, Number(r.value)); };
actions.asksugg = (el) => { const i = document.getElementById("ask-in"); if (i) i.value = el.dataset.v; };
actions.asktext = () => { const s = askStep(), i = document.getElementById("ask-in"); if (s && i) askAnswer(s, i.value.trim()); };
actions.asklater = () => { state.askSnooze = today(); save(); toast("D'accord, on en reparle demain."); render(); };
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.id === "ask-in") { e.preventDefault(); actions.asktext(); } });

// La question du jour se place juste sous les missions.
const missionBoardSimple = missionBoard;
missionBoard = function (todo) { return missionBoardSimple(todo) + askCard(); };

// ---------- Fille, garçon : héros et accords ----------
const heroGender = () => (state ? state.answers.gender : ui.quiz.answers.gender) || "man";
// Mots courants écrits au masculin dans les textes adressés au joueur.
const FEM_WORDS = [[/\b(es|suis|être|sois|serai|seras|Es-tu) prêt\b/g, "$1 prête"], [/\bfier\/fière\b/g, "fière"], [/\ble même personnage\b/g, "la même personne"],
  [/\bde motivé\b/g, "de motivée"], [/\bde discipliné\b/g, "de disciplinée"], [/\bplus cultivé\b/g, "plus cultivée"], [/\bTu es devenu\b/g, "Tu es devenue"], [/\bt'a choisi\b/g, "t'a choisie"],
  [/\bTON CHASSEUR\b/g, "TA CHASSEUSE"], [/\b[Tt]on chasseur\b/g, "ta chasseuse"], [/\bdu chasseur\b/g, "de la chasseuse"]];
const MASC_WORDS = [[/\bfier\/fière\b/g, "fier"]];
const INCL = /([A-Za-zÀ-ÿ])\((e|ne|le|se|te|es)\)/g;
function genderText(t) {
  const g = heroGender();
  if (g === "neutral" || !/[(/]|prêt|motivé|discipliné|cultivé|devenu|même personnage|choisi|chasseur|CHASSEUR/.test(t)) return t;
  if (g === "woman") { t = t.replace(INCL, "$1$2"); FEM_WORDS.forEach(([r, w]) => (t = t.replace(r, w))); }
  else { t = t.replace(INCL, "$1"); MASC_WORDS.forEach(([r, w]) => (t = t.replace(r, w))); }
  return t;
}
// Rangs et formes du héros : version féminine posée avant chaque affichage, l'originale revient si le genre change.
const RANK_NAMES = { m: RANKS.map((r) => r.name), f: ["Éveillée", "Apprentie", "Combattante", "Vétérane", "Maître", "Légende"] };
const FORMS = { m: { ...HERO_FORMS }, f: { E: "La Dormeuse", D: "L'Apprentie", C: "La Combattante", B: "La Vétérane", A: "La Maître", S: "La Légende" } };
const LINES = { m: { ...HERO_LINES }, f: {
  E: "Elle vient de se réveiller. Tout reste à construire.", D: "Les poings bandés, elle a commencé à s'entraîner.", C: "Une armure légère, une écharpe au vent : elle ne recule plus.",
  B: "Le long manteau de la chasseuse. Son calme impressionne.", A: "Épaulières d'argent, aura visible. Les autres la suivent.", S: "Les runes brillent sur son manteau. Une légende vivante." } };
function genderTables() {
  const k = heroGender() === "woman" ? "f" : "m";
  RANKS.forEach((r, i) => (r.name = RANK_NAMES[k][i]));
  Object.assign(HERO_FORMS, FORMS[k]); Object.assign(HERO_LINES, LINES[k]);
}
const renderGender = window.render;
window.render = function (...a) { genderTables(); return renderGender.apply(this, a); };
const FEM_ART = /(assets\/art\/(?:hero-[edcbas]|char-hero))\.png/;
function genderNode(root) {
  const g = heroGender();
  if (g === "neutral") return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentNode && /^(TEXTAREA|SCRIPT|STYLE|INPUT)$/.test(n.parentNode.nodeName) ? 2 : 1) });
  for (let n; (n = walk.nextNode());) { const t = genderText(n.data); if (t !== n.data) n.data = t; }
  if (g !== "woman" || !root.querySelectorAll) return;
  root.querySelectorAll('img[src*="art/hero-"], img[src*="char-hero"]').forEach((i) => { const s = i.getAttribute("src"); if (FEM_ART.test(s)) i.setAttribute("src", s.replace(FEM_ART, "$1-f.png")); });
  root.querySelectorAll('[style*="char-hero.png"]').forEach((e) => e.setAttribute("style", e.getAttribute("style").replace("char-hero.png", "char-hero-f.png")));
}
new MutationObserver((list) => {
  for (const m of list) m.addedNodes.forEach((n) => (n.nodeType === 1 ? genderNode(n) : n.nodeType === 3 && n.parentNode && (n.data = genderText(n.data))));
}).observe(document.body, { childList: true, subtree: true });
genderNode(document.body);
// L'atelier du chasseur part du genre choisi à l'inscription.
const viewCreatorSimple = viewCreator;
viewCreator = function () { if (!ui.hero && state && state.answers.gender) ui.hero = { gender: state.answers.gender === "woman" ? "woman" : "man", skin: "s3", hair: state.answers.gender === "woman" ? "long" : "short", hairColor: "black", eyes: "dark", build: "athletic", beard: "none", glasses: "no", jewelry: "none", outfit: "hunter" }; return viewCreatorSimple(); };
actions.herogender = () => {
  const order = ["man", "woman", "neutral"];
  state.answers.gender = order[(order.indexOf(heroGender()) + 1) % 3];
  save(); render();
};
const settingsSimple = viewSettings;
viewSettings = function () {
  const label = { man: "Un garçon", woman: "Une fille", neutral: "Non précisé" }[heroGender()];
  return settingsSimple().replace('<h3 class="set-title">Son et rappels</h3>', `<div class="set-group">${setRow(ico("people"), "Ton héros", `${label} · touche pour changer`, chevron, 'data-action="herogender"')}</div><h3 class="set-title">Son et rappels</h3>`);
};

// ---------- Interface épurée ----------
// Plus de grande case de manga en tête des écrans ; les cartes gardent leur texte sans illustration.
mangaPanel = () => "";
mangaCard = function ({ kicker, title, text, link, linkAction }) {
  return `<article class="mcard plain"><div class="mcard-in">
    <small class="mc-kick">${kicker}</small><h3 class="mc-title">${title}</h3><p class="mc-text">${text}</p>
    ${link ? `<button class="mc-link" data-action="${linkAction || "how"}">${link} ›</button>` : ""}</div></article>`;
};
