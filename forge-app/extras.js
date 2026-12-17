// SOUL LEVELING — outils complémentaires : écoute, sommeil, jeux, look, partage, visuels.
// Chargé après app.js et avant sound.js.
"use strict";

// ---------- Visuels et liens ----------
const WATCH_SITES = [["Netflix", "https://www.netflix.com/search?q="], ["Prime Video", "https://www.primevideo.com/search/ref=atv_sr_sug?phrase="], ["Disney+", "https://www.disneyplus.com/search?q="], ["Apple TV", "https://tv.apple.com/fr/search?term="]];
const BOOK_SHOPS = [["Fnac", "https://www.fnac.com/SearchResult/ResultList.aspx?Search="], ["Amazon", "https://www.amazon.fr/s?k="], ["Audible", "https://www.audible.fr/search?keywords="]];
const whereToFind = (sites, q, label) => `<div class="where"><small>${label}</small>${sites.map(([n, u]) => `<a href="${u}${encodeURIComponent(q)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>`;
const cover = (key, alt) => `<span class="cover"><i>${esc(alt[0])}</i>${COVERS[key] ? `<img loading="lazy" src="${COVERS[key]}" alt="" onerror="this.remove()">` : ""}</span>`;
// Le visuel généré s'affiche dès que le fichier existe. Sinon, on garde le bandeau illustré.
// Image d'illustration dans une ligne ; elle disparaît si le fichier n'existe pas.
const shot = (name) => name ? `<img class="shot" src="assets/art/${name}.jpg" alt="" loading="lazy" onerror="this.remove()">` : "";
// fallback : image de secours si celle demandée n'existe pas (sports sans bannière dédiée).
const visual = (name, icon, cls = "", fallback = "") => `<div class="visual ${cls}"><span>${ico(icon)}</span><img src="assets/art/${name}.jpg" alt="" loading="lazy" onerror="${fallback ? `if(!this.dataset.f){this.dataset.f=1;this.src='assets/art/${fallback}.jpg'}else this.remove()` : "this.remove()"}"></div>`;
const shuffled = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [x[i], x[j]] = [x[j], x[i]]; } return x; };

function pickerInput(capture) {
  const inp = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", hidden: true });
  if (capture) inp.setAttribute("capture", "environment");
  document.body.appendChild(inp);
  return inp;
}

// ---------- Avatar : le voir en grand avant de le changer ----------
// Une photo ne devient jamais l'avatar telle quelle : elle passe toujours par le dessin manga de l'IA.
const openCreator = () => actions.creator({ dataset: { v: "1" } });
actions.avatar = () => {
  if (!state.avatar) return openCreator();
  const box = document.createElement("div");
  box.className = "av-viewer";
  box.innerHTML = `<img src="${safeImg(state.avatar)}" alt="Mon avatar manga"><div class="av-viewer-btns"><button class="btn ghost" data-v="change">Nouveau chasseur</button><button class="btn primary" data-v="close">Fermer</button></div>`;
  box.addEventListener("click", (e) => {
    const v = e.target.closest("button")?.dataset.v;
    if (v === "change") openCreator();
    if (v || e.target === box) box.remove();
  });
  document.body.appendChild(box);
};

// ---------- Jauge pendant que l'IA dessine le chasseur ----------
const HERO_PHASES = ["Analyse de tes traits…", "Croquis au crayon…", "Encrage des contours…", "Pose des trames…", "Éveil de ton aura…", "Dernières retouches…"];
const HERO_SECONDS = 60;
function heroGauge() {
  const t = Math.max(0, (Date.now() - (ui.heroStart || Date.now())) / 1000);
  return `<div class="hero-gauge frame"><small>[SYSTÈME] CRÉATION DU CHASSEUR</small>
    <b id="hero-phase">${HERO_PHASES[Math.min(HERO_PHASES.length - 1, Math.floor(t / (HERO_SECONDS / HERO_PHASES.length)))]}</b>
    <div class="hg-track"><i style="animation-delay:-${t.toFixed(1)}s"></i></div><em>Ça prend environ une minute. Reste sur cet écran.</em></div>`;
}
setInterval(() => {
  const el = document.getElementById("hero-phase");
  if (!el || !ui.heroBusy) return;
  const t = (Date.now() - ui.heroStart) / 1000, next = HERO_PHASES[Math.min(HERO_PHASES.length - 1, Math.floor(t / (HERO_SECONDS / HERO_PHASES.length)))];
  if (el.textContent !== next) { el.textContent = next; play("type"); }
}, 500);

// ---------- Sport : séance guidée, repos chronométré, objectif de la semaine ----------
const SPORT_RANKS = [[0, "Recrue"], [5, "Combattant"], [15, "Guerrier"], [30, "Champion"], [60, "Titan"]];
const WEEK_GOAL = 3;
const weekKey = () => { const d = parseYmd(today()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); };
const sportState = () => (state.sport = state.sport || { n: 0, weeks: {}, hist: [] });
// « Squat 4×10 » donne 4 séries ; un exercice sans séries compte pour une seule.
const exSets = (e) => { const m = e.match(/(\d+)\s*[×x]\s*\d+/); return m ? Math.min(8, Number(m[1])) : 1; };
const exRest = (e) => (/\d+\s*s\b|gainage|mobilité|étirement|échauffement/i.test(e) ? 45 : 75);
// La séance de sport passe par le moteur commun (seance.js) : une étape par série, repos entre chaque.
function sportRunReset() {
  if (ui.se && ui.se.def.kind === "sport") seStop();
  if (ui.session == null) { ui.run = null; return; }
  const plan = (SPORT_PLANS[ui.sport] || SPORT_PLANS.other)[ui.session];
  ui.run = { start: Date.now(), sets: 0 };
  seanceBegin(sportDef(plan));
}
// Rappel de souffle selon le type de mouvement.
function breathCue(e) {
  if (/échauffement|marche|course|vélo|corde|cardio|retour au calme/i.test(e)) return "Respiration régulière, par le nez si tu peux.";
  if (/\d+\s*s\b|gainage|hollow|suspension|l-sit|planche|chaise/i.test(e)) return "Respire lentement et régulièrement. Ne bloque jamais ton souffle.";
  if (/traction|rowing|tirage|chin|australian|curl|face pull/i.test(e)) return "Expire en tirant, inspire en revenant.";
  return "Inspire en descendant, expire en poussant.";
}
const firstSentence = (t) => { const m = (t || "").match(/^[^.!?]+[.!?]/); return (m ? m[0] : t || "").trim().slice(0, 110); };
function sportDef(plan) {
  const [title, ex] = plan, steps = [];
  ex.forEach((e, j) => {
    const n = exSets(e), hold = e.match(/[×x]\s*(\d+)\s*s\b/), art = exArt(e), base = e.replace(/\s+\d+\s*[×x].*$/, "").replace(/\s+\d+\s*min.*$/, "");
    const lift = /barre|haltère|kettlebell|poulie|machine|disque|charge/i.test(exGear(e)) ? base.toLowerCase() : "";
    for (let k = 0; k < n; k++) steps.push({ t: e, grp: j, lift, short: n > 1 ? base : e, label: n > 1 ? `Série ${k + 1} sur ${n}` : "", s: exHow(e), cue: firstSentence(exHow(e)), br: breathCue(e), gear: exGear(e), img: art ? `assets/art/${art}.jpg` : "", sec: hold ? Number(hold[1]) : n === 1 && stepSeconds(e) >= 30 ? stepSeconds(e) : 0, rest: exRest(e) });
  });
  steps[steps.length - 1].rest = 0;
  return { kind: "sport", title, steps, doneLabel: "Séance terminée", quitLabel: "Arrêter la séance", note: "Douleur vive : on arrête. L'écran reste allumé pendant la séance.",
    onDone: (S) => {
      ui.run.sets = S.done;
      // Records : la meilleure charge de chaque exercice est gardée, un nouveau sommet est annoncé.
      state.liftBest = state.liftBest || {};
      const recs = [];
      for (const [, lift, kg] of S.log || []) if (kg > (state.liftBest[lift] || 0)) { if (state.liftBest[lift]) recs.push(`${lift} ${kgTxt(kg)}`); state.liftBest[lift] = kg; }
      sportFinish(plan);
      if (recs.length) setTimeout(() => toast(`Nouveau record : ${[...new Set(recs)].join(", ")}`), 1800);
    }, onQuit: () => { ui.session = null; ui.run = null; } };
}
function sportFinish(plan) {
  const R = ui.run, S = sportState(), wk = weekKey(), min = Math.max(1, Math.round((Date.now() - R.start) / 60000));
  const counted = awardExtra("sport-" + (ui.sport || "x"), 30, "FOR", 1), rk0 = [...SPORT_RANKS].reverse().find(([m]) => S.n >= m);
  if (counted) { S.n++; S.weeks[wk] = (S.weeks[wk] || 0) + 1; }
  S.hist = [{ d: today(), t: plan[0], min, sets: R.sets }, ...S.hist].slice(0, 20);
  for (const k of Object.keys(S.weeks).sort().slice(0, -8)) delete S.weeks[k];
  const week = S.weeks[wk] || 0, bonus = counted && week === WEEK_GOAL && awardExtra("sport-week", 50, "FOR", 1), rk1 = [...SPORT_RANKS].reverse().find(([m]) => S.n >= m);
  keepAwake(false); ui.session = null; ui.run = null; save(); render();
  vibrate([40, 60, 40, 60, 160]); play("levelup");
  const el = document.createElement("div");
  el.className = "levelup sportup";
  el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] SÉANCE TERMINÉE</div>
    <div class="lu-title">${esc(plan[0])}</div>
    <div class="stat-row su-stats"><span><b>${min}</b>minutes</span><span><b>${R.sets}</b>séries</span><span><b>${week}/${WEEK_GOAL}</b>cette semaine</span></div>
    ${rk1[1] !== rk0[1] ? `<div class="lu-rank">Nouveau rang : <b>${rk1[1]}</b></div>` : ""}
    ${bonus ? `<div class="ru-unlock">${ico("trophy")} Objectif de la semaine atteint : <b>+50 XP</b></div>` : counted ? "" : `<p class="sub small">Séance déjà comptée aujourd'hui pour ce sport.</p>`}
    <small>Touche pour continuer</small></div>`;
  el.addEventListener("click", () => { el.remove(); checkLevelUp(); });
  document.body.appendChild(el);
}
function sportHead() {
  const S = sportState(), week = S.weeks[weekKey()] || 0, rk = [...SPORT_RANKS].reverse().find(([m]) => S.n >= m), nx = SPORT_RANKS.find(([m]) => m > S.n);
  return `<section class="card sport-head"><div class="sh-top"><div><small>RANG DE COMBAT</small><b>${rk[1]}</b></div><div class="week-pips">${Array.from({ length: WEEK_GOAL }, (_, i) => `<i class="${i < week ? "on" : ""}"></i>`).join("")}<small>${week >= WEEK_GOAL ? "Semaine validée" : `${week}/${WEEK_GOAL} cette semaine`}</small></div></div>
    <i class="pg-bar"><em style="width:${nx ? Math.round(((S.n - rk[0]) / (nx[0] - rk[0])) * 100) : 100}%"></em></i>
    <small class="pr-next">${nx ? `${S.n}/${nx[0]} séances pour devenir ${nx[1]}` : "Rang maximal atteint"} · 3 séances dans la semaine : +50 XP</small>
    ${S.hist.length ? `<details class="art"><summary><b>Tes dernières séances</b></summary>${S.hist.slice(0, 6).map((h) => `<p><b>${h.d.slice(8)}/${h.d.slice(5, 7)}</b> ${esc(h.t)} · ${h.min} min · ${h.sets} séries</p>`).join("")}</details>` : ""}</section>`;
}
function sportSession(name, plan, banner) {
  if (!ui.se) sportRunReset();
  ui.se.def.banner = banner;
  return seanceView();
}

// ---------- Nutrition : carburant du jour, grimoire de recettes, mode cuisine ----------
const fuelOf = (d = today()) => (state.fuel || {})[d] || {};
const cookedN = (name) => (state.cooked || {})[name] || 0;
const cookedTotal = () => Object.values(state.cooked || {}).reduce((a, b) => a + b, 0);
const recipeStars = (n) => (n >= 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0);
const recipeRarity = (r) => (r.time <= 10 ? ["Commun", "#94a3b8"] : r.time <= 20 ? ["Rare", "#38bdf8"] : ["Épique", "#a78bfa"]);
// 5 recettes ouvertes au départ ; chaque nouvelle recette cuisinée en révèle une autre.
const recipesOpen = () => Math.min(RECIPES.length, 5 + Object.keys(state.cooked || {}).length);
const stars = (n) => `<span class="stars">${[0, 1, 2].map((i) => `<i class="${i < n ? "on" : ""}">★</i>`).join("")}</span>`;
actions.fuel = (el) => {
  const k = el.dataset.k, i = Number(el.dataset.v), d = today(), [, , , goal, buff] = FUEL.find((x) => x[0] === k);
  state.fuel = state.fuel || {};
  const f = (state.fuel[d] = state.fuel[d] || {}), was = f[k] || 0;
  f[k] = was === i + 1 ? i : i + 1;
  for (const key of Object.keys(state.fuel).sort().slice(0, -14)) delete state.fuel[key];
  vibrate(12); play("select");
  if (was < goal && f[k] >= goal && awardExtra("fuel-" + k, 10, "ENE", 1)) setTimeout(() => toast(`Bonus actif · ${buff}`), 1500);
  if (FUEL.every(([x, , , g]) => (f[x] || 0) >= g) && awardExtra("fuel-all", 20, "ENE", 1)) { play("levelup"); setTimeout(() => toast("Carburant plein · le héros est à 100 %"), 3000); }
  save(); render();
};
function fuelCard() {
  const f = fuelOf(), pct = Math.round((FUEL.reduce((s, [k, , , g]) => s + Math.min(f[k] || 0, g) / g, 0) / FUEL.length) * 100);
  const R = 34, C = 2 * Math.PI * R;
  return `<section class="card fuel"><div class="fuel-head"><svg class="dr-ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="${R}" class="bg"/><circle cx="40" cy="40" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/><text x="40" y="46">${pct}%</text></svg>
      <div><small>CARBURANT DU JOUR</small><b>${pct >= 100 ? "Réservoir plein." : pct >= 50 ? "Le héros tient la route." : "Le héros tourne à vide."}</b><em>Touche une case à chaque verre ou portion. Chaque jauge pleine active un bonus.</em></div></div>
    ${FUEL.map(([k, name, unit, goal, buff]) => { const n = f[k] || 0; return `<div class="fuel-row ${n >= goal ? "full" : ""}"><div><b>${name}</b><small>${n >= goal ? `${ico("check")} ${buff}` : `${n}/${goal} ${unit}`}</small></div>
      <div class="pips k-${k}">${Array.from({ length: goal }, (_, i) => `<button class="${i < n ? "on" : ""}" data-action="fuel" data-k="${k}" data-v="${i}" aria-label="${name} ${i + 1}"></button>`).join("")}</div></div>`; }).join("")}</section>`;
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const stepSeconds = (t) => { const m = t.match(/(\d+)(?:\s*à\s*\d+)?\s*(secondes?|minutes?|min\b|heures?)/i); return m ? Number(m[1]) * (/^s/i.test(m[2]) ? 1 : /^h/i.test(m[2]) ? 3600 : 60) : 0; };
// Les étapes de la recette passent par le moteur de séance, avec un minuteur dès qu'une durée est écrite.
function cookDef(r) {
  return { kind: "cook", title: r.name, doneLabel: "Plat terminé", quitLabel: "Quitter la cuisine",
    steps: r.steps.map((t, i) => { const sec = stepSeconds(t); return { t, img: `assets/art/step-${r.art}-${i}.jpg`, sec: sec >= 30 ? sec : 0, rest: 0 }; }),
    onDone: () => actions.cooked(), onQuit: () => { ui.cook = null; } };
}
actions.cookstart = () => { ui.cook = { step: -1, checks: {} }; keepAwake(true); render(); };
actions.cookcheck = (el) => { ui.cook.checks[el.dataset.v] = !ui.cook.checks[el.dataset.v]; vibrate(10); render(); };
actions.cookstep = () => { ui.cook.step = 0; seanceBegin(cookDef(RECIPES[ui.recipe])); play("select"); render(); window.scrollTo(0, 0); };
actions.cookquit = () => { if (ui.se) seStop(); ui.cook = null; keepAwake(false); render(); };
actions.cooked = () => {
  const r = RECIPES[ui.recipe]; if (!r) return;
  if ((state.cookedDay || {})[r.name] === today()) { toast("Déjà validée aujourd'hui. Bon appétit !"); return; }
  state.cooked = state.cooked || {}; state.cookedDay = state.cookedDay || {};
  const before = cookedN(r.name), openBefore = recipesOpen();
  state.cooked[r.name] = before + 1; state.cookedDay[r.name] = today();
  awardExtra("recipe", 20, "ENE", 2);
  ui.cook = null; keepAwake(false); save(); render();
  const s0 = recipeStars(before), s1 = recipeStars(before + 1), opened = recipesOpen() > openBefore ? RECIPES[recipesOpen() - 1].name : "";
  if (s1 > s0 || opened) {
    vibrate([40, 60, 40, 60, 120]); play("levelup");
    const el = document.createElement("div");
    el.className = "levelup dishup";
    el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] GRIMOIRE</div>
      <img class="du-img" src="assets/art/recipe-${r.art}.jpg" alt="">${stars(s1)}
      <div class="lu-title">${esc(r.name)}</div><div class="lu-rank">${s1 > s0 ? (before ? `Maîtrise ${s1}/3` : "Recette apprise") : "Plat réussi"}</div>
      ${opened ? `<div class="ru-unlock">${ico("lock")} Nouvelle recette révélée : <b>${esc(opened)}</b></div>` : ""}
      <small>Touche pour continuer</small></div>`;
    el.addEventListener("click", () => el.remove());
    document.body.appendChild(el);
  }
};
function cookView(r) {
  const C = ui.cook;
  if (C.step < 0) return `<div class="tool-view left cook"><button class="back-link" data-action="cookquit">${BACK} Quitter la cuisine</button>
    <div class="sys-tag">MISE EN PLACE</div><h2 class="big-title">Sors tout avant de commencer.</h2>
    <p class="sub small">Coche chaque ingrédient une fois posé devant toi. L'écran reste allumé pendant la recette.</p>
    <div class="checklist">${r.ing.map((x, i) => `<button class="chk ${C.checks[i] ? "on" : ""}" data-action="cookcheck" data-v="${i}"><span class="q-check">${CHECK}</span>${esc(x)}</button>`).join("")}</div>
    <button class="btn primary" data-action="cookstep" data-v="1">Commencer la recette</button></div>`;
  return ui.se ? seanceView() : "";
}
// Scan d'assiette : la photo part au serveur, qui renvoie une estimation des calories et des macros.
const scanInput = pickerInput(true);
actions.platescan = () => {
  if (!cloud.enabled || !cloud.user) { toast("Connecte-toi dans l'onglet Guilde pour scanner une assiette."); return; }
  scanInput.value = ""; scanInput.click();
};
scanInput.addEventListener("change", async () => {
  const file = scanInput.files && scanInput.files[0];
  if (!file || ui.scanBusy) return;
  ui.scanBusy = true; ui.scan = null; render();
  try {
    const [image, thumb] = [await shrinkSelfie(file), await shrinkPhoto(file)];
    const r = await cloud.api.coach({ mode: "assiette", image }), p = r.plate || {};
    if (!p.ok) toast("Je ne vois pas de nourriture sur cette photo. Réessaie de plus près.");
    else {
      const num = (x) => Math.max(0, Math.round(Number(x) || 0));
      ui.scan = { name: String(p.nom || "Plat").slice(0, 60), kcal: num(p.kcal), prot: num(p.proteines), carb: num(p.glucides), fat: num(p.lipides), conf: String(p.confiance || "moyenne"),
        tip: String(p.conseil || "").slice(0, 240), items: (Array.isArray(p.aliments) ? p.aliments : []).slice(0, 6).map((a) => ({ n: String(a.nom || "").slice(0, 40), q: String(a.quantite || "").slice(0, 20), k: num(a.kcal) })), photo: thumb };
      play("system");
    }
  } catch (e) { toast(esc((e && e.message) || "L'analyse n'a pas abouti. Réessaie.")); }
  ui.scanBusy = false; render();
});
actions.platekeep = () => {
  const P = ui.scan; if (!P) return;
  state.meals = [{ d: today(), name: P.name, kcal: P.kcal, prot: P.prot, carb: P.carb, fat: P.fat, photo: P.photo }, ...(state.meals || [])].slice(0, 30);
  awardExtra("plate", 10, "ENE", 3); ui.scan = null; save(); render();
};
actions.platedrop = () => { ui.scan = null; render(); };
actions.mealdel = (el) => { state.meals.splice(Number(el.dataset.v), 1); save(); render(); };
function scanCard() {
  const P = ui.scan, meals = (state.meals || []).map((m, i) => [m, i]).filter(([m]) => m.d === today()), sum = (k) => meals.reduce((n, [m]) => n + (m[k] || 0), 0);
  const macro = (label, g, kcalPerG, total) => `<div class="macro"><span><b>${g} g</b>${label}</span><i class="pg-bar"><em style="width:${total ? Math.round(((g * kcalPerG) / total) * 100) : 0}%"></em></i></div>`;
  return `<section class="card scan"><div class="scan-head"><div><small>SCANNER D'ASSIETTE</small><b>Photographie ton repas.</b><em>Le Système estime les calories, les protéines, les glucides et les lipides.</em></div></div>
    ${ui.scanBusy ? `<div class="scan-busy"><i></i>Analyse de la photo en cours…</div>`
      : P ? `<div class="scan-res"><img src="${P.photo}" alt=""><div><b>${esc(P.name)}</b><span class="scan-kcal">${P.kcal}<small> kcal</small></span></div></div>
      ${macro("protéines", P.prot, 4, P.kcal)}${macro("glucides", P.carb, 4, P.kcal)}${macro("lipides", P.fat, 9, P.kcal)}
      ${P.items.length ? `<ul class="scan-items">${P.items.map((a) => `<li><span>${esc(a.n)}${a.q ? ` · ${esc(a.q)}` : ""}</span><b>${a.k} kcal</b></li>`).join("")}</ul>` : ""}
      ${P.tip ? `<p class="scan-tip">${esc(P.tip)}</p>` : ""}
      <p class="sub small">Estimation à partir de la photo, fiabilité ${esc(P.conf)}. Ce n'est pas une pesée.</p>
      <div class="cook-nav"><button class="btn ghost" data-action="platedrop">Ignorer</button><button class="btn primary" data-action="platekeep">Ajouter à ma journée</button></div>`
      : `<button class="btn primary" data-action="platescan">${ico("eye")} Scanner une assiette</button>`}
    ${meals.length ? `<div class="scan-day"><small>AUJOURD'HUI · ${sum("kcal")} KCAL · ${sum("prot")} G DE PROTÉINES</small>${meals.map(([m, i]) => `<div><img src="${m.photo}" alt=""><span><b>${esc(m.name)}</b><em>${m.kcal} kcal · P ${m.prot} g · G ${m.carb} g · L ${m.fat} g</em></span><button data-action="mealdel" data-v="${i}" aria-label="Retirer">×</button></div>`).join("")}</div>` : ""}</section>`;
}
function viewNutrition() {
  const a = state.answers;
  const goal = a.goal_body === "lose" || a.goal_food === "sugar" ? "lose" : a.goal_body === "muscle" ? "muscle" : a.goal_food === "energy" ? "energy" : "default";
  if (ui.recipe != null) {
    const r = RECIPES[ui.recipe], n = cookedN(r.name), [rar, col] = recipeRarity(r), M = RECIPE_MACROS[r.name], doneToday = (state.cookedDay || {})[r.name] === today();
    if (ui.cook) return cookView(r);
    return `<div class="tool-view left"><button class="back-link" data-action="recipe" data-v="">${BACK} Grimoire</button>
      ${visual(`recipe-${r.art}`, r.emoji, "mono")}
      <div class="rc-meta" style="--rc:${col}"><span class="rc-rar">${rar}</span>${stars(recipeStars(n))}<small>${n ? `Cuisinée ${n} fois` : "Jamais cuisinée"}</small></div>
      <h2 class="big-title">${esc(r.name)}</h2>
      <div class="stat-row rc-stats"><span><b>${r.time}</b>minutes</span>${M ? `<span><b>${M[0]}</b>kcal environ</span><span><b>${M[1]} g</b>protéines</span>` : ""}</div>
      <section class="card"><h3>Ingrédients</h3><ul class="plain">${r.ing.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section>
      ${doneToday ? `<p class="art-done">${ico("check")} Cuisinée aujourd'hui. Bon appétit.</p><button class="btn primary" data-action="dishphoto">${ico("eye")} Ajouter la photo du plat (+10 XP)</button>`
        : `<button class="btn primary" data-action="cookstart">Lancer le mode cuisine</button>
      <p class="sub small">Une étape à la fois, en gros, avec les minuteurs déjà réglés. ${n < 5 ? `Encore ${(n >= 3 ? 5 : n >= 1 ? 3 : 1) - n} fois pour la prochaine étoile.` : "Recette maîtrisée."}</p>
      <details class="art"><summary><b>Voir toutes les étapes</b></summary><ol class="step-thumbs">${r.steps.map((x, i) => `<li><img src="assets/art/step-${r.art}-${i}.jpg" alt="" loading="lazy" onerror="this.remove()"><span><b>${i + 1}.</b> ${esc(x)}</span></li>`).join("")}</ol>
        <button class="btn ghost small" data-action="cooked">Je l'ai déjà cuisinée (+20 XP)</button></details>`}</div>`;
  }
  const tags = ["Tout", ...new Set(RECIPES.flatMap((r) => r.tags))], tag = ui.rtag || "Tout", open = recipesOpen(), total = cookedTotal();
  const rk = [...CHEF_RANKS].reverse().find(([m]) => total >= m), nx = CHEF_RANKS.find(([m]) => m > total), known = Object.keys(state.cooked || {}).length;
  const list = RECIPES.map((r, k) => [r, k]).filter(([r]) => tag === "Tout" || r.tags.includes(tag));
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] NUTRITION</div><h2 class="big-title">Ton carburant.</h2>
    ${fuelCard()}
    ${scanCard()}
    <section class="card chef"><div><small>RANG EN CUISINE</small><b>${rk[1]}</b><i class="pg-bar"><em style="width:${nx ? Math.round(((total - rk[0]) / (nx[0] - rk[0])) * 100) : 100}%"></em></i>
      <small class="pr-next">${nx ? `${total}/${nx[0]} plats cuisinés pour devenir ${nx[1]}` : "Rang maximal atteint"}</small></div>
      <div class="stat-row"><span><b>${known}/${RECIPES.length}</b>recettes apprises</span><span><b>${RECIPES.filter((r) => cookedN(r.name) >= 5).length}</b>maîtrisées</span><span><b>${total}</b>plats</span></div></section>
    <h3 class="j-past-title">Ton grimoire</h3>
    <p class="sub small">Chaque nouvelle recette cuisinée en révèle une autre. Refais-la pour gagner ses 3 étoiles.</p>
    <div class="sugg">${tags.map((t) => `<button class="chip-s ${t === tag ? "on" : ""}" data-action="rtag" data-v="${esc(t)}">${esc(t)}</button>`).join("")}</div>
    <div class="grimoire">${list.map(([r, k]) => { const [rar, col] = recipeRarity(r), n = cookedN(r.name);
      return k >= open ? `<div class="rcard locked"><div class="rc-img"><img src="assets/art/recipe-${r.art}.jpg" alt="" loading="lazy"><span>${ico("lock")}</span></div><b>Recette scellée</b><small>Cuisine ${k - open + 1} nouvelle${k - open ? "s" : ""} recette${k - open ? "s" : ""}</small></div>`
        : `<button class="rcard ${n ? "" : "new"}" data-action="recipe" data-v="${k}" style="--rc:${col}"><div class="rc-img"><img src="assets/art/recipe-${r.art}.jpg" alt="" loading="lazy"><em>${rar}</em></div>${stars(recipeStars(n))}<b>${esc(r.name)}</b><small>${r.time} min${RECIPE_MACROS[r.name] ? ` · ${RECIPE_MACROS[r.name][1]} g prot.` : ""}</small></button>`; }).join("")}</div>
    ${(state.dishes || []).length ? `<h3 class="j-past-title">Tes plats</h3><div class="dishes">${state.dishes.map((d) => `<figure><img src="${d.photo}" alt=""><figcaption>${esc(d.name)}</figcaption></figure>`).join("")}</div>` : ""}
    <section class="card"><h3>Tes 4 règles${goal !== "default" ? ` · objectif ${{ lose: "perte de poids", muscle: "prise de muscle", energy: "énergie" }[goal]}` : ""}</h3>
      <ol class="ideas">${NUTRI_TIPS[goal].map((x) => `<li>${esc(x)}</li>`).join("")}</ol></section>
    ${coachBtn("nutrition", "Demander un menu au coach")}
    <p class="sub small">Conseils généraux, pas un avis médical. En cas de problème de santé, parles-en à un médecin.</p></div>`;
}

// ---------- Photo du plat ----------
const dishInput = pickerInput(true);
actions.dishphoto = () => { dishInput.value = ""; dishInput.click(); };
dishInput.addEventListener("change", async () => {
  const file = dishInput.files && dishInput.files[0];
  const r = RECIPES[ui.recipe];
  if (!file || !r) return;
  try {
    const photo = await shrinkPhoto(file);
    state.dishes = [{ name: r.name, photo, date: today() }, ...(state.dishes || [])].slice(0, 12);
    save();
    if ((state.cookedDay || {})[r.name] !== today()) actions.cooked();
    if (!awardExtra("recipe-photo", 10, "ENE", 1)) toast("Photo ajoutée. L'XP est déjà comptée aujourd'hui.");
    ui.recipe = null;
    render();
  } catch { toast("Impossible de lire cette photo. Réessaie."); }
});

// ---------- Réglages ----------
const THEME_LOOK = { forge: ["#2563ff", "#38d6ff"], zen: ["#4c8f6a", "#c9e4b4"], samurai: ["#8b1e2b", "#f1e9d8"], matrix: ["#00e35f", "#0b2b12"] };
const setRow = (icon, label, sub, right, attrs) => `<button class="set-row" ${attrs}><span class="set-ico">${icon}</span><span class="set-txt"><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</span>${right}</button>`;
const toggle = (on) => `<i class="switch ${on ? "on" : ""}"></i>`;
const chevron = `<i class="chev">›</i>`;
// Lignes du programme : [clé, nom, heure, modifiable (clé de l'heure) ou non].
function planRows() {
  const R = state.reminders, off = R.off || {};
  const rows = [["wake", "Réveil", state.answers.wake || "07:00", "wake"], ["art", "Défi de ta Voie", R.art || "12:30", "art"], ["sport", "Séance", R.sport || "18:00", "sport"],
    ["evening", "Bilan du soir", R.evening || "20:30", "evening"], ["bed", `Coucher à ${bedTime().replace(":", "h")}`, shiftTime(bedTime(), -30), ""]];
  if (typeof prayerQuests === "function" && prayerQuests().length) rows.push(["prayer", "Prières", "à l'heure", ""]);
  return `<div class="plan-rows">${rows.map(([k, name, t, edit]) => `<div class="plan-row ${off[k] ? "off" : ""}"><button class="plan-tgl" data-action="plantoggle" data-v="${k}">${toggle(!off[k])}</button><b>${name}</b>
    ${edit ? `<input type="time" class="time-set" data-k="${edit}" value="${t}">` : `<span class="plan-auto">${t.replace(":", "h")}</span>`}</div>`).join("")}
    <p class="sub small">Ton coucher, ${bedTime().replace(":", "h")}, te laisse 8 heures de sommeil. Le rappel arrive 30 minutes avant, le temps de couper les écrans. ${R.realAlarm ? "Ton réveil est une vraie alarme : il sonne même en silencieux." : "Le réveil sonne 3 fois en 7 minutes. Pour une vraie alarme qui sonne en silencieux, autorise les alarmes dans Réglages, Soul Leveling (iOS 26 ou plus)."}</p>
    ${NATIVE && !R.realAlarm ? `<button class="btn ghost small" data-action="wakealarm">${ico("timer")} Mettre mon réveil sur l'iPhone</button>` : ""}</div>`;
}
actions.plantoggle = async (el) => {
  const R = state.reminders; R.off = R.off || {};
  R.off[el.dataset.v] = !R.off[el.dataset.v];
  save(); await scheduleReminders(); render();
};
$app.addEventListener("change", async (e) => {
  const el = e.target;
  if (!el.classList.contains("time-set") || !/^\d\d:\d\d$/.test(el.value)) return;
  if (el.dataset.k === "wake") state.answers.wake = el.value; else state.reminders[el.dataset.k] = el.value;
  save(); await scheduleReminders(); render();
  toast("Programme mis à jour");
});
// Guide d'ajout des widgets : iOS ne permet pas à une appli de les poser elle-même.
actions.widgethelp = () => { ui.widgetHelp = true; syncWidget(); render(); };
actions.widgetclose = () => { ui.widgetHelp = false; render(); };
function widgetHelp() {
  const steps = [
    ["Sur l'écran d'accueil, appuie longuement sur un espace vide, jusqu'à ce que les icônes bougent.", "Pas sur une icône : sur le fond, entre deux icônes."],
    ["Touche « Modifier » en haut à gauche, puis « Ajouter un widget ».", "Sur un iPhone plus ancien, c'est le bouton « + » en haut à gauche."],
    ["Dans la barre de recherche, tape « Soul ». Touche Soul Leveling.", "Si l'appli n'apparaît pas : ouvre-la une fois, ferme-la, puis réessaie. Au besoin, redémarre l'iPhone."],
    ["Fais glisser vers la gauche pour choisir la taille, puis « Ajouter le widget ».", "Ensuite, appui long sur le widget, « Modifier le widget » : tu choisis ce qu'il affiche (missions, boss du jour, série, mission secrète)."],
  ];
  return `<div class="modal" data-action="widgetclose"><div class="sheet wh-sheet" data-action="noop"><div class="sys-tag">[SYSTÈME] WIDGETS</div><h2 class="big-title">Ton Système sur l'écran d'accueil.</h2>
    <ol class="wh-steps">${steps.map(([a, b], i) => `<li><i>${i + 1}</i><div><b>${a}</b><small>${b}</small></div></li>`).join("")}</ol>
    <p class="sub small">Pour l'écran verrouillé : appui long sur l'écran verrouillé, « Personnaliser », puis touche la zone sous l'heure et choisis Soul Leveling.</p>
    <button class="btn primary" data-action="widgetclose">J'ai compris</button></div></div>`;
}
function viewSettings() {
  const rem = state.reminders && state.reminders.on, sound = typeof snd !== "undefined";
  return `<h3 class="set-title">Apparence</h3>
    <div class="theme-tiles">${Object.entries(THEMES).map(([k, n]) => `<button class="theme-tile ${(state.theme || "forge") === k ? "on" : ""}" data-action="theme" data-v="${k}" style="--t1:${THEME_LOOK[k][0]};--t2:${THEME_LOOK[k][1]}"><i></i><b>${n}</b></button>`).join("")}</div>
    <div class="set-group">${setRow(ico("eye"), "Réduire les animations", "Moins de mouvements, de flashs et de pulsations", toggle(state.calm), 'data-action="calm"')}</div>
    <h3 class="set-title">Son et rappels</h3>
    <div class="set-group">
      ${NATIVE ? setRow(ico("chart"), "Widgets de l'écran d'accueil", "Comment les ajouter, en 4 gestes", chevron, 'data-action="widgethelp"') : ""}
      ${NATIVE ? setRow(ico("lock"), "Quête du jour sur l'écran verrouillé", "Une grande bannière avec tes quêtes principales et secondaires, à cocher sans ouvrir l'appli", toggle(state.dayLive !== false), 'data-action="daylive"') : ""}
      ${NATIVE ? setRow(ico("eye"), "Montrer mes quêtes privées", "Foi, addictions, santé : sinon, les widgets et l'écran verrouillé affichent « Quête privée »", toggle(state.lockPrivate), 'data-action="lockprivate"') : ""}
      ${NATIVE ? setRow(ico("bolt"), "Programme du Système", "Réveil, séance, défi, coucher : le Système te prévient à l'heure", toggle(rem), 'data-action="reminders"') : ""}
      ${NATIVE && rem ? planRows() : ""}
      ${sound ? setRow(ico("wind"), "Musique d'ambiance", "Fond sonore selon ton interface", toggle(snd.prefs.music), 'data-action="sound" data-v="music"') + setRow(ico("bolt"), "Bruitages du Système", "Notifications, quêtes, montées de niveau", toggle(snd.prefs.sfx), 'data-action="sound" data-v="sfx"') : ""}
    </div>
    <h3 class="set-title">Aide</h3>
    <div class="set-group">
      ${setRow(ico("chat"), "Besoin de parler à quelqu'un ?", "Numéros d'écoute gratuits", chevron, 'data-action="help"')}
      ${setRow(ico("hourglass"), `Pourquoi ${CHALLENGE_DAYS} jours ?`, "Ce que dit la science", chevron, 'data-action="how"')}
    </div>
    <h3 class="set-title">Compte et données</h3>
    <div class="set-group">
      <a class="set-row" href="privacy.html" target="_blank" rel="noopener"><span class="set-ico">${ico("shield")}</span><span class="set-txt"><b>Politique de confidentialité</b></span>${chevron}</a>
      ${cloud.user ? setRow(ico("lock"), "Supprimer mon compte", "Efface ton compte et tes données du serveur", chevron, 'data-action="delaccount"').replace('class="set-row"', 'class="set-row danger"') : ""}
      ${setRow(ico("reset"), "Recommencer l'épreuve", "Repart du jour 1, toute la progression est effacée", chevron, 'data-action="reset"').replace('class="set-row"', 'class="set-row danger"')}
    </div>
    <p class="foot">${cloud.user ? "Ta progression est sauvegardée sur ton compte." : "Tes données restent sur ton appareil."}</p>`;
}

// ---------- Mes programmes : tout ce que tu suis, au même endroit ----------
actions.program = (el) => {
  ui.tab = "tools"; ui.tool = el.dataset.v;
  if (el.dataset.g) { ui.gameTab = el.dataset.g; ui.game = null; }
  ui.session = ui.recipe = null; ui.book = null;
  render();
};
function programsHub() {
  const ex = state.extra || [], count = (p) => ex.filter((e) => e.kind.startsWith(p)).length;
  const pl = (n, one, many) => `${n} ${n > 1 ? many : one}`;
  const books = new Set(ex.filter((e) => e.kind.startsWith("book-")).map((e) => e.kind)).size;
  const cards = state.cards || [], proj = state.projects && state.projects[0];
  const tiles = [
    ["books", "Lectures", `${books}/${BOOKS.length} livres`, books / BOOKS.length, "library"],
    ["mind", "Psychologie", pl(count("game-psycho"), "partie gagnée", "parties gagnées"), Math.min(1, count("game-psycho") / 10), "games", "psycho"],
    ["mic", "Éloquence", pl(count("game-speech"), "discours", "discours"), Math.min(1, count("game-speech") / 10), "games", "speech"],
    ["globe", "Culture", pl(count("game-culture") + count("game-mots"), "partie gagnée", "parties gagnées"), Math.min(1, (count("game-culture") + count("game-mots")) / 20), "games", "culture"],
    ["body", "Entraînement", pl(count("sport-"), "séance", "séances"), Math.min(1, count("sport-") / 30), "sport"],
    ["learn", "Révisions", `${cards.filter((c) => c.box >= 4).length}/${cards.length} cartes maîtrisées`, cards.length ? cards.filter((c) => c.box >= 4).length / cards.length : 0, "revision"],
    ["target", "Projet", proj ? `${proj.steps.filter((x) => x.done).length}/${proj.steps.length} étapes` : "À lancer", proj && proj.steps.length ? proj.steps.filter((x) => x.done).length / proj.steps.length : 0, "project"],
    ["chart", "Rapport", "Ce que tes données révèlent", null, "report"],
  ];
  return `<h3 class="set-title">Mes programmes</h3><div class="programs">${tiles.map(([e, n, sub, p, tool, g]) => `<button class="program" data-action="program" data-v="${tool}" ${g ? `data-g="${g}"` : ""}>
    <span class="pg-ico">${ico(e)}</span><b>${n}</b><small>${sub}</small>${p === null ? "" : `<i class="pg-bar"><em style="width:${Math.round(p * 100)}%"></em></i>`}</button>`).join("")}</div>`;
}

// ---------- Tableau de mission du jour ----------
const dailySecret = () => SECRET_MISSIONS[(dayNumber() * 7 + 3) % SECRET_MISSIONS.length];
const secretDone = () => (state.extra || []).some((e) => e.kind === "secret" && e.date === today());
function checkSecret() {
  if (!state || ui.screen !== "app" || secretDone()) return;
  const d = today(), m = dailySecret(), all = questsFor(d);
  const extras = (state.extra || []).filter((e) => e.date === d);
  const won = m.test({ validated: dayValidated(d), hour: new Date().getHours(), all: all.length > 0 && all.every((q) => doneOn(d).includes(q.id)), has: (k) => extras.some((e) => e.kind.startsWith(k)) });
  if (won && awardExtra("secret", 40, m.stat, 1)) { play("levelup"); toast(`◆ Mission secrète accomplie : ${esc(m.title)}`); setTimeout(render, 50); }
}
// ---------- Maîtrise des outils : rang, série et semaine, calculés depuis l'historique ----------
const kindMatch = (kinds, k) => kinds.some((x) => (x.endsWith("-") ? k.startsWith(x) : k === x));
function toolMastery(id) {
  const cfg = TOOL_MASTERY[id]; if (!cfg) return null;
  const days = [...new Set((state.extra || []).filter((e) => kindMatch(cfg[0], e.kind)).map((e) => e.date))].sort(), n = days.length;
  let lv = 0; while (lv + 1 < TOOL_STEPS.length && n >= TOOL_STEPS[lv + 1]) lv++;
  let streak = 0, d = days.includes(today()) ? today() : ymd(new Date(Date.now() - 864e5));
  while (days.includes(d)) { streak++; const x = parseYmd(d); x.setDate(x.getDate() - 1); d = ymd(x); }
  const week = Array.from({ length: 7 }, (_, i) => { const x = parseYmd(today()); x.setDate(x.getDate() - (6 - i)); return days.includes(ymd(x)); });
  return { n, lv, letter: TOOL_LETTERS[lv], title: cfg[1][lv], next: TOOL_STEPS[lv + 1] || 0, from: TOOL_STEPS[lv], streak, week };
}
function masteryStrip(id) {
  const M = toolMastery(id); if (!M || ui.om || ui.ob || ui.duo || (typeof net !== "undefined" && net.ch)) return ""; // pas de bandeau pendant une partie
  return `<div class="mastery" style="--rc:${ART_RANK_COLORS[M.letter]}"><span class="rank-badge sm">${M.letter}</span>
    <div><b>${M.title}</b><i class="pg-bar"><em style="width:${M.next ? Math.round(((M.n - M.from) / (M.next - M.from)) * 100) : 100}%"></em></i>
      <small>${M.next ? `${M.n}/${M.next} jours d'utilisation pour le rang ${TOOL_LETTERS[M.lv + 1]}` : "Rang maximal atteint"}</small></div>
    <div class="m-week"><span>${M.week.map((on) => `<i class="${on ? "on" : ""}"></i>`).join("")}</span><small>${M.streak ? `${ico("flame")} ${M.streak} j` : "7 jours"}</small></div></div>`;
}
// Montée de rang d'un outil : on compare avant et après chaque gain d'XP.
const awardExtraBase = awardExtra;
awardExtra = function (kind, xp, stat, cap = 3, meta = {}) {
  const id = Object.keys(TOOL_MASTERY).find((t) => kindMatch(TOOL_MASTERY[t][0], kind)), before = id ? toolMastery(id).lv : 0;
  const ok = awardExtraBase(kind, xp, stat, cap, meta);
  if (ok && id) {
    const M = toolMastery(id), tool = TOOLS.find((t) => t.id === id);
    if (M.lv > before) setTimeout(() => {
      vibrate([40, 60, 40, 60, 120]); play("levelup");
      const el = document.createElement("div");
      el.className = "levelup rankup"; el.style.setProperty("--rc", ART_RANK_COLORS[M.letter]);
      el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] MAÎTRISE · ${esc(tool ? tool.name.toUpperCase() : "")}</div>
        <img class="ru-img" src="assets/art/tool-${id}.jpg" alt="" onerror="this.remove()"><div class="ru-letter">${M.letter}</div>
        <div class="lu-title">${esc(M.title)}</div><div class="lu-rank">Nouveau rang dans <b>${esc(tool ? tool.name : "")}</b></div><small>Touche pour continuer</small></div>`;
      el.addEventListener("click", () => el.remove());
      document.body.appendChild(el);
    }, 900);
  }
  return ok;
};
// Défis du jour des outils : trois consignes tirées chaque jour, un coffre quand les trois sont faites.
function toolsDaily() {
  const day = dayNumber(), picks = [0, 1, 2].map((i) => TOOL_DAILY[(day * 5 + i * 4) % TOOL_DAILY.length]);
  const todayKinds = (state.extra || []).filter((e) => e.date === today()).map((e) => e.kind), done = picks.map(([k]) => todayKinds.some((x) => kindMatch([k], x)));
  const all = done.every(Boolean), got = lootDone("tools");
  return `<section class="card tdaily ${all ? "won" : ""}"><div class="td-head"><small>DÉFIS DU JOUR · ${done.filter(Boolean).length}/3</small><b>${all ? (got ? "Coffre ouvert. Reviens demain." : "Les trois défis sont faits.") : "Trois outils, un coffre."}</b></div>
    ${picks.map(([, label, tool], i) => `<button class="td-row ${done[i] ? "on" : ""}" data-action="tool" data-v="${tool}"><span class="q-check">${CHECK}</span><span>${label}</span><i class="chev">›</i></button>`).join("")}
    ${all && !got ? `<button class="btn primary loot-btn" data-action="loot" data-v="tools">${CHEST} Ouvrir le coffre des outils</button>` : ""}</section>`;
}

// ---------- Boss du jour : chaque quête validée lui retire un point de vie ----------
const bossIndex = (d = today()) => parseYmd(d).getDay();
function bossState(d = today()) {
  const P = typeof prioOf === "function" && prioOf(d), max = needed(d), hits = P ? P.filter((id) => doneOn(d).includes(id)).length : Math.min(max, doneOn(d).filter((id) => !id.startsWith("ev")).length), all = questsFor(d);
  return { max, hits, dead: hits >= max, perfect: all.length > 0 && all.every((q) => doneOn(d).includes(q.id)) };
}
const bossKills = (i) => Object.keys(state.log || {}).filter((d) => parseYmd(d).getDay() === i && dayValidated(d)).length;
const lootDone = (k) => (state.extra || []).some((e) => e.kind === "loot-" + k && e.date === today());
const CHEST = `<svg class="chest" viewBox="0 0 64 56" aria-hidden="true"><path class="lid" d="M6 26V18a12 12 0 0 1 12-12h28a12 12 0 0 1 12 12v8z"/><path class="box" d="M6 26h52v22a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z"/><path class="lock" d="M27 22h10v12H27z"/><path class="band" d="M18 6v46M46 6v46"/></svg>`;
const bossHp = (B) => `<div class="boss-hp">${Array.from({ length: B.max }, (_, i) => `<i class="${i < B.max - B.hits ? "on" : ""}"></i>`).join("")}</div>`;
function dayProgress() {
  const d = today(), i = bossIndex(d), [name, what, taunt, low, beaten] = BOSSES[i], B = bossState(d);
  const end = new Date(); end.setHours(24, 0, 0, 0);
  const min = Math.floor((end - Date.now()) / 60000), streakNow = globalStreak(), left = B.max - B.hits;
  const risk = !B.dead && streakNow > 0 && new Date().getHours() >= 18;
  const say = B.dead ? beaten : left <= Math.ceil(B.max / 3) ? low : taunt;
  const chests = B.dead ? `<div class="boss-loot">${lootDone("win") ? `<span class="loot-got">${ico("check")} Coffre ouvert</span>` : `<button class="btn primary loot-btn" data-action="loot" data-v="win">${CHEST} Ouvrir le coffre</button>`}
      ${B.perfect ? (lootDone("perfect") ? `<span class="loot-got">${ico("check")} Coffre légendaire ouvert</span>` : `<button class="btn loot-btn gold" data-action="loot" data-v="perfect">${CHEST} Coffre légendaire</button>`) : `<span class="loot-hint">${ico("lock")} Termine toutes les quêtes pour le coffre légendaire</span>`}</div>` : "";
  return `<section class="boss ${B.dead ? "dead" : ""}" id="boss">
    <div class="boss-art"><img src="assets/art/boss-${i}.jpg" alt=""><span class="boss-tag">BOSS DU JOUR</span>${B.dead ? `<span class="boss-ko">VAINCU</span>` : ""}</div>
    <div class="boss-info"><b>${esc(name)}</b><small>${esc(what)}</small>
      <div class="boss-hpline">${bossHp(B)}<em>${B.dead ? "0" : left} PV</em></div>
      <p class="boss-say">« ${esc(say)} »</p>
      <p class="boss-meta">${B.dead ? (B.perfect ? "Journée parfaite." : "Journée validée. Achève les quêtes restantes pour le coffre légendaire.") : `${typeof prioOf === "function" && prioOf(today()) ? "Chaque mission prioritaire lui retire 1 PV" : "Chaque quête validée lui retire 1 PV"} · fin du combat dans ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}`}</p>
      ${risk ? `<span class="dr-risk">${ico("flame")} Ta série de ${streakNow} jour${streakNow > 1 ? "s" : ""} tombe à minuit s'il survit</span>` : streakNow ? `<span class="dr-streak">${ico("flame")} Série de ${streakNow} jour${streakNow > 1 ? "s" : ""}</span>` : ""}
      ${chests}</div>
    <div class="bestiary"><small>BESTIAIRE</small>${BOSSES.map(([bn], k) => { const kills = bossKills(k); return `<button class="${kills ? "" : "unseen"} ${k === i ? "cur" : ""}" data-action="bestiary" data-v="${k}"><img src="assets/art/boss-${k}.jpg" alt="" loading="lazy">${kills ? `<i>${kills}</i>` : ""}</button>`; }).join("")}</div>
  </section>`;
}
actions.bestiary = (el) => { const k = Number(el.dataset.v), n = bossKills(k), day = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"][k]; toast(n ? `${esc(BOSSES[k][0])} · vaincu ${n} fois · revient chaque ${day}` : `Inconnu · apparaît le ${day}. Valide cette journée pour le vaincre.`); };
// Bandeau de coup porté, visible même si l'arène est hors de l'écran.
function bossHit(q) {
  // Une quête secondaire ne retire pas de point de vie : on n'annonce pas un coup qui n'a pas eu lieu.
  const P = typeof prioOf === "function" && prioOf(today());
  if (P && q && !P.includes(q.id)) return;
  const i = bossIndex(), B = bossState(), el = document.createElement("div");
  el.className = "boss-pop";
  el.innerHTML = `<img src="assets/art/boss-${i}.jpg" alt=""><div><b>${B.dead ? "COUP FATAL" : "TOUCHÉ"} · ${esc(BOSSES[i][0])}</b>${bossHp(B)}</div><em>-1 PV</em>`;
  document.body.appendChild(el);
  impactFrame();
  const arena = document.getElementById("boss"); if (arena) { arena.classList.remove("hit"); void arena.offsetWidth; arena.classList.add("hit"); }
  setTimeout(() => el.remove(), 1500);
}
function bossDown() {
  const i = bossIndex(), [name, , , , beaten] = BOSSES[i];
  vibrate([40, 60, 40, 60, 160]); play("levelup");
  const el = document.createElement("div");
  el.className = "levelup bossdown";
  el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] RÉCOMPENSE</div>
    <div class="bd-xp">+${DAY_BONUS} XP</div><div class="lu-title">BOSS VAINCU</div>
    <div class="bd-art"><img src="assets/art/boss-${i}.jpg" alt=""><span>VAINCU</span></div>
    <b class="bd-name">${esc(name)}</b><p class="sub">« ${esc(beaten)} »</p>${typeof nextTitleLine === "function" ? nextTitleLine() : ""}
    ${lootDone("win") ? `<button class="btn primary" data-k="end">Continuer</button>` : `<button class="btn primary loot-btn">${CHEST} Ouvrir le coffre</button>`}
    <div class="bd-more">${!toolOpen("share") ? "" : `<button class="link" data-k="share">Partager</button>`}<button class="link" data-k="end">Retour aux quêtes</button></div></div>`;
  el.addEventListener("click", (e) => {
    const open = e.target.closest(".loot-btn"), share = e.target.closest("[data-k=share]");
    el.remove();
    if (open) openLoot("win");
    if (share) { ui.tab = "tools"; ui.tool = "share"; render(); }
  });
  document.body.appendChild(el);
}
function openLoot(kind) {
  if (lootDone(kind)) return;
  const table = LOOT[kind], total = table.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total, xp = table[0][0];
  for (const [x, w] of table) { if ((r -= w) < 0) { xp = x; break; } }
  const keys = Object.keys(STATS), stat = keys[Math.floor(Math.random() * keys.length)], best = xp === table[table.length - 1][0];
  state.extra = state.extra || [];
  state.extra.push({ kind: "loot-" + kind, xp, stat, date: today() });
  save(); vibrate([30, 40, 90]); play("system");
  const el = document.createElement("div");
  el.className = `levelup lootup ${kind}`;
  el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] ${kind === "perfect" ? "BUTIN LÉGENDAIRE" : kind === "tools" ? "COFFRE DES OUTILS" : "BUTIN"}</div>
    <div class="chest-open">${CHEST}<span class="rays"></span></div>
    <div class="loot-xp">+${xp} XP</div><div class="lu-rank">${sIco(stat)} <b>${STATS[stat].label}</b></div>
    <p class="sub">${best ? "Le meilleur butin possible. Le Système s'incline." : kind === "perfect" ? "Récompense d'une journée sans faute." : "Le butin change à chaque coffre. Reviens demain."}</p>
    <small>Touche pour continuer</small></div>`;
  el.addEventListener("click", () => { el.remove(); render(); checkLevelUp(); });
  document.body.appendChild(el);
}
actions.loot = (el) => openLoot(el.dataset.v);
const mainMissionOf = (list) => [...list].sort((a, b) => b.xp - a.xp || String(a.id).localeCompare(String(b.id)))[0];
function missionBoard(todo) {
  const main = typeof prioOf === "function" && prioOf(today()) ? null : mainMissionOf(questsFor(today()));
  const mainTodo = todo.find((q) => q === main);
  const side = todo.filter((q) => q !== main);
  const m = dailySecret(), found = secretDone();
  return `${mainTodo ? `<h3 class="m-tag main">◆ MISSION PRINCIPALE · le Système compte sur toi</h3><div class="main-mission">${questCard(mainTodo)}</div>` : ""}
    ${side.length ? `<h3 class="m-tag">MISSIONS SECONDAIRES</h3>${side.map(questCard).join("")}` : ""}
    ${todo.length ? "" : `<div class="empty">${ico("trophy")}<br>Toutes les missions du jour sont terminées.<br>Reviens demain, guerrier.</div>`}
    <h3 class="m-tag secret">MISSION SECRÈTE</h3>
    <div class="secret-card ${found ? "found" : ""}"><b>${found ? esc(m.title) : "? ? ?"}</b><small>${found ? "Accomplie · +40 XP" : esc(m.hint)}</small>
      ${found ? "" : `<em>L'action à faire est cachée derrière cet indice. Fais-la dans l'appli et elle se révèle : +40 XP. Une nouvelle mission chaque jour.</em>`}</div>`;
}

// ---------- Widgets iPhone : l'état du jour est envoyé à chaque changement ----------
// Le pont natif n'expose pas registerPlugin (réservé au paquet @capacitor/core) : on passe par nativePromise.
const widgetBridge = NATIVE && window.Capacitor.nativePromise ? { update: (o) => window.Capacitor.nativePromise("WidgetBridge", "update", o) } : null;
let lastWidget = "";
// Foi, addictions, santé : jamais en clair sur l'écran verrouillé ou un widget, sauf si le joueur le demande.
const PRIVATE_TXT = /porno|alcool|tabac|fumer|cigarette|drogue|cannabis|th[ée]rap|\bpsy\b|m[ée]dicament|h[ôo]pital|m[ée]decin/i;
const isPrivateQ = (q) => q.stat === "FOI" || /^(f-|pr-|q-(?!games|junk))/.test(q.id) || PRIVATE_TXT.test(q.title) || (typeof FAITH_TXT !== "undefined" && FAITH_TXT.test(q.title));
actions.lockprivate = () => { state.lockPrivate = !state.lockPrivate; save(); lastWidget = ""; syncWidget(); render(); };
// Titre court pour l'écran verrouillé : on garde le cœur de la quête (« Manger une portion de protéines à chaque repas » devient « Manger une portion de protéines »).
function widgetTitle(t) {
  let s = String(t).replace(/\s*\(.*?\)/g, "").split(/\s*[:;]\s|\s(?:à chaque|chaque|pendant|avant de|avant|après|sans|pour|dès|dès que)\s/i)[0].trim();
  if (s.length > 32) { s = s.slice(0, 32); s = s.slice(0, s.lastIndexOf(" ") > 16 ? s.lastIndexOf(" ") : 32).replace(/\s+(de|des|du|la|le|les|à|a|au|et|en|un|une|avec|sur|ton|ta|tes|mon|ma|mes)$/i, ""); }
  return s || String(t).slice(0, 32);
}
function syncWidget() {
  if (!widgetBridge || !state) return;
  const d = today(), all = questsFor(d), done = doneOn(d), L = levelInfo(totalXp());
  // Avec les missions prioritaires : elles passent en tête du widget, la première devient la mission principale.
  const P = typeof prioOf === "function" && prioOf(d), order = P ? [...P.map((id) => all.find((q) => q.id === id)).filter(Boolean), ...all.filter((q) => !P.includes(q.id))] : all, main = P ? order[0] : mainMissionOf(all);
  const mission = (q) => ({ id: q.id, title: !state.lockPrivate && isPrivateQ(q) ? "Quête privée" : widgetTitle(q.title), xp: q.xp, done: done.includes(q.id), prio: !!(P && P.includes(q.id)) });
  const n = all.filter((q) => done.includes(q.id)).length, m = dailySecret(), found = secretDone();
  const json = JSON.stringify({
    ymd: d, day: Math.min(dayNumber(), CHALLENGE_DAYS), total: CHALLENGE_DAYS, pct: all.length ? Math.round((n / all.length) * 100) : 0,
    done: n, count: all.length, validated: dayValidated(d), main: main ? mission(main) : null,
    side: order.filter((q) => q !== main).slice(0, 6).map(mission), prioDone: P ? P.filter((id) => done.includes(id)).length : 0, prioCount: P ? P.length : 0,
    chapter: typeof CHAPTERS !== "undefined" ? CHAPTERS[chapterIndex()][3] : "", secret: { hint: m.hint, title: found ? m.title : "", found },
    boss: (() => { const B = bossState(d), b = BOSSES[bossIndex(d)], left = B.max - B.hits; return { name: b[0], hp: left, max: B.max, say: B.dead ? b[4] : left <= Math.ceil(B.max / 3) ? b[3] : b[2] }; })(),
    streak: globalStreak(), level: L.lvl, rank: rankFor(L.lvl).letter, xpToday: xpToday(),
  });
  const live = state.dayLive !== false;
  if (json + live === lastWidget) return;
  lastWidget = json + live;
  // live : grande bannière « Quête du jour » sur l'écran verrouillé, cochable sans ouvrir l'appli.
  widgetBridge.update({ json, live }).catch(() => {});
}

// ---------- Rapport : ce que seule l'appli peut savoir, calculé sur l'appareil ----------
const WEEKDAYS_FR = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const STAT_TOOL = { FOR: ["sport", "Sport"], MEN: ["breath", "Respiration"], ENE: ["sleep", "Sommeil"], SOC: ["games", "Jeux de l'esprit"], SAV: ["library", "Bibliothèque"], FOI: ["journal", "Journal"], COU: ["project", "Projet"], DIS: ["focus", "Focus"] };
function reportData() {
  const days = [];
  for (let k = 13; k >= 0; k--) { const d = addDays(today(), -k); if (d >= state.startDate) days.push(d); }
  const rate = (d) => Math.min(1, doneOn(d).filter((id) => !id.startsWith("ev")).length / needed(d));
  const week = Array.from({ length: 7 }, () => []);
  // Le jour en cours n'est pas terminé : il ne compte pas contre le joueur.
  const past = days.filter((d) => d !== today());
  past.forEach((d) => week[isoDay(d) - 1].push(rate(d)));
  const mean = (a) => (a.length ? a.reduce((n, x) => n + x, 0) / a.length : 0);
  const known = week.map((a, i) => [i, mean(a), a.length]).filter((x) => x[2]);
  const weak = known.length > 1 ? known.reduce((w, x) => (x[1] < w[1] ? x : w)) : null;
  const quests = state.quests.map((q) => {
    const due = past.filter((d) => !q.days || q.days.includes(isoDay(d)));
    return { q, due: due.length, done: due.filter((d) => state.log[d] && state.log[d][q.id]).length };
  }).filter((x) => x.due >= 3);
  const avoided = quests.length ? quests.reduce((w, x) => (x.done / x.due < w.done / w.due ? x : w)) : null;
  const xpBy = Object.fromEntries(AXES.map((k) => [k, 0]));
  days.forEach((d) => Object.values(state.log[d] || {}).forEach((q) => { if (q.stat in xpBy) xpBy[q.stat] += q.xp; }));
  (state.extra || []).filter((e) => days.includes(e.date) && e.stat in xpBy).forEach((e) => { xpBy[e.stat] += e.xp; });
  const gained = (d) => Object.values(state.log[d] || {}).reduce((n, q) => n + q.xp, 0) + (dayValidated(d) ? DAY_BONUS : 0) + (state.extra || []).filter((e) => e.date === d).reduce((n, e) => n + e.xp, 0);
  const perDay = mean(days.map(gained));
  const xp = totalXp(), L = levelInfo(xp).lvl, left = Math.max(0, CHALLENGE_DAYS - dayNumber());
  const next = RANKS.find((r) => r.min > L);
  let toRank = null;
  if (next && perDay > 0) for (let n = 1; n <= 400; n++) if (levelInfo(xp + perDay * n).lvl >= next.min) { toRank = n; break; }
  return { days, rate, overall: mean(past.map(rate)), validated: past.filter(dayValidated).length, past: past.length, weak, avoided, xpBy, lazy: AXES.reduce((w, k) => (xpBy[k] < xpBy[w] ? k : w), AXES[0]), perDay, atEnd: levelInfo(xp + perDay * left).lvl, next, toRank };
}
function playerSnapshot() {
  // La foi est une donnée sensible : ni l'attribut, ni les quêtes de foi ne partent vers l'IA.
  const r = reportData(), sc = profileScores(state.answers), d = today(), faith = (q) => q.stat === "FOI" || isFaithId(q.id);
  const all = questsFor(d).filter((q) => !faith(q)), done = doneOn(d), axes = AXES.filter((k) => k !== "FOI"), weak = weakestAxis(sc);
  return [`jour ${dayNumber()}/${CHALLENGE_DAYS}`, `série ${globalStreak()} jours`, `niveau ${levelInfo(totalXp()).lvl}`,
    `attributs ${axes.map((k) => `${k} ${sc[k]}`).join(" ")}`, weak !== "FOI" && `point faible ${STATS[weak].label}`,
    r.past && `quêtes tenues sur 14 jours ${Math.round(r.overall * 100)} %`, r.weak && `jour le plus faible ${WEEKDAYS_FR[r.weak[0]]}`,
    r.avoided && !faith(r.avoided.q) && `quête la plus évitée « ${r.avoided.q.title} » (${r.avoided.done}/${r.avoided.due})`, r.lazy !== "FOI" && `attribut le moins travaillé ${STATS[r.lazy].label}`,
    `reste à faire aujourd'hui : ${all.filter((q) => !done.includes(q.id)).map((q) => q.title).slice(0, 6).join(" ; ") || "rien"}`,
    state.answers.sleep && `sommeil ${state.answers.sleep} h`, state.projects && state.projects[0] && `projet « ${state.projects[0].name} »`];
}
function viewReport() {
  const r = reportData(), go = STAT_TOOL[r.lazy];
  if (r.past < 3) return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] RAPPORT</div><h2 class="big-title">Analyse en cours.</h2><p class="sub">Le Système t'observe encore. Ton premier rapport arrive après 3 jours complets : il te reste ${3 - r.past} jour${3 - r.past > 1 ? "s" : ""}.</p></div>`;
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] RAPPORT</div><h2 class="big-title">Ce que tes données révèlent.</h2>
    <div class="heat">${r.days.map((d) => `<i style="--a:${d === today() ? 0.12 : r.rate(d)}" title="${d}"></i>`).join("")}</div>
    <div class="stats-row"><div class="stat-box"><b>${Math.round(r.overall * 100)} %</b><small>quêtes tenues</small></div><div class="stat-box"><b>${r.validated}/${r.past}</b><small>jours validés</small></div><div class="stat-box"><b>${Math.round(r.perDay)}</b><small>XP par jour</small></div></div>
    <section class="card"><h3>À ce rythme</h3><p class="sub">Tu finiras les ${CHALLENGE_DAYS} jours au <b>niveau ${r.atEnd}</b>.${r.next && r.toRank ? ` Le rang ${r.next.letter} (${r.next.name}) arrive dans <b>${r.toRank} jours</b>.` : ""}</p></section>
    ${r.weak ? `<section class="card"><h3>Ton point de rupture</h3><p class="sub">Tu décroches surtout le <b>${WEEKDAYS_FR[r.weak[0]]}</b> : ${Math.round(r.weak[1] * 100)} % de tes quêtes tenues. Prévois ce jour-là une version plus courte de ta routine.</p></section>` : ""}
    ${r.avoided ? `<section class="card"><h3>La quête que tu évites</h3><p class="sub"><b>${esc(r.avoided.q.title)}</b> : faite ${r.avoided.done} fois sur ${r.avoided.due}. Soit elle est trop dure, soit elle ne compte pas pour toi.</p>${state.quests.length > 1 ? `<button class="btn ghost" data-action="del" data-id="${esc(r.avoided.q.id)}">La retirer</button>` : ""}</section>` : ""}
    <section class="card"><h3>XP gagnée par attribut</h3><div class="xp-bars">${AXES.map((k) => { const top = Math.max(1, ...Object.values(r.xpBy)); return `<div><span>${STATS[k].label}</span><i><b style="width:${(r.xpBy[k] / top) * 100}%;background:${STATS[k].color}"></b></i><em>${r.xpBy[k]}</em></div>`; }).join("")}</div>
      <p class="sub small">Tu délaisses ${STATS[r.lazy].label}.</p><button class="btn ghost" data-action="tool" data-v="${go[0]}">Aller à ${go[1]}</button></section>
    <button class="btn primary" data-action="tool" data-v="coach" data-mode="projet">Construire la suite avec le coach</button></div>`;
}

// ---------- Coach : ses conseils deviennent des éléments de ta partie ----------
const COACH_TAG = /\[\[(quete|etape|carte)\|([^\]]+)\]\]/g;
function coachBubble(m, i) {
  const html = (t) => esc(t).replace(/\n/g, "<br>");
  if (m.role !== "assistant") return `<div class="bubble ${m.role}">${html(m.content)}</div>`;
  const acts = [...m.content.matchAll(COACH_TAG)].slice(0, 3);
  const label = { quete: "Ajouter la quête", etape: "Ajouter l'étape", carte: "Créer la carte" };
  return `<div class="bubble assistant">${html(m.content.replace(COACH_TAG, "").trim())}</div>${acts.length ? `<div class="coach-acts">${acts.map(([, kind, body], k) => {
    const on = (m.added || []).includes(k);
    return `<button class="chip-s ${on ? "on" : ""}" data-action="coachadd" data-m="${i}" data-k="${k}" ${on ? "disabled" : ""}>${on ? "✓ Ajouté" : "+ " + label[kind]} · ${esc(body.split("|")[0])}</button>`;
  }).join("")}</div>` : ""}`;
}
actions.coachadd = (el) => {
  const m = ui.chat[ui.coachMode || "projet"][Number(el.dataset.m)], k = Number(el.dataset.k);
  const hit = [...m.content.matchAll(COACH_TAG)][k];
  if (!hit || (m.added || []).includes(k)) return;
  const [a, b] = hit[2].split("|").map((x) => x.trim());
  if (hit[1] === "quete") {
    const stat = STATS[b] ? b : weakestAxis(profileScores(state.answers));
    state.quests.push({ id: "c-" + Date.now().toString(36), title: a.slice(0, 60), sub: "Proposée par le coach", stat, xp: 20, custom: true, since: today() });
    toast("Quête ajoutée à ta journée");
  } else if (hit[1] === "etape") {
    state.projects = state.projects && state.projects.length ? state.projects : [{ name: state.answers.mainGoal || "Mon projet", goal: "", steps: [] }];
    state.projects[0].steps.push({ t: a.slice(0, 100), done: false });
    toast("Étape ajoutée à ton projet");
  } else {
    if (!b) return;
    state.cards = state.cards || [];
    state.cards.push({ q: a.slice(0, 200), a: b.slice(0, 300), box: 0, due: today() });
    toast("Carte ajoutée à tes révisions");
  }
  m.added = [...(m.added || []), k];
  save();
  render();
};

// ---------- Foi ----------
const faithKey = () => { const a = state.answers; return a.faith === "more" ? (a.faithOther === "other" ? "other" : "none") : a.faith; };
actions.faithset = (el) => { state.answers.faith = el.dataset.v; save(); render(); };
actions.faithdo = (el) => {
  const d = today(), k = Number(el.dataset.v);
  if (!state.faith || state.faith.date !== d) state.faith = { date: d, done: [], dhikr: 0, city: (state.faith && state.faith.city) || "" };
  state.faith.done = state.faith.done.includes(k) ? state.faith.done.filter((x) => x !== k) : [...state.faith.done, k];
  save();
  if (state.faith.done.includes(k)) awardExtra("faith-" + k, 8, "FOI", 1);
  render();
};
actions.dhikr = () => {
  const d = today();
  if (!state.faith || state.faith.date !== d) state.faith = { date: d, done: [], dhikr: 0, city: (state.faith && state.faith.city) || "" };
  state.faith.dhikr++;
  vibrate(10);
  const total = FAITH_PACKS.islam.dhikr.reduce((n, x) => n + x[2], 0);
  if (state.faith.dhikr === total) { play("system"); awardExtra("dhikr", 15, "FOI", 1); }
  if (state.faith.dhikr > total) state.faith.dhikr = 1;
  save();
  render();
};
let prayerCache = null;
async function loadPrayerTimes(city) {
  try {
    const [y, m, d] = today().split("-");
    let j = await (await fetch(`https://api.aladhan.com/v1/timingsByCity/${d}-${m}-${y}?city=${encodeURIComponent(city)}&country=France&method=12`)).json().catch(() => ({}));
    if (j.code !== 200) {
      // Secours : on cherche les coordonnées de la ville ailleurs, puis on demande les horaires par position.
      const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=fr`)).json();
      const pl = g.results && g.results[0];
      if (!pl) throw new Error();
      j = await (await fetch(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${pl.latitude}&longitude=${pl.longitude}&method=12`)).json();
    }
    if (j.code !== 200) throw new Error();
    prayerCache = { city, date: today(), t: j.data.timings };
  } catch { prayerCache = { city, date: today(), error: true }; }
  render();
}
function prayerBlock() {
  const city = (state.faith && state.faith.city) || "";
  if (!city) return `<form class="g-add" id="city-form"><label class="text-wrap">${ico("compass")}<input class="text-in" name="c" maxlength="40" placeholder="Ta ville, pour les horaires de prière" autocomplete="off" required></label><button class="btn small" type="submit">OK</button></form>`;
  if (!prayerCache || prayerCache.city !== city || prayerCache.date !== today()) { loadPrayerTimes(city); return `<p class="sub small">Chargement des horaires de ${esc(city)}…</p>`; }
  if (prayerCache.error) return `<p class="sub small">Horaires indisponibles pour « ${esc(city)} » (connexion ou ville introuvable). <button class="link" data-action="faithcity">Changer de ville</button></p>`;
  const now = new Date().toTimeString().slice(0, 5), names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  const next = names.find((n) => prayerCache.t[n] > now);
  return `<div class="prayer-times">${names.map((n) => `<div class="${n === next ? "next" : ""}"><small>${n}</small><b>${prayerCache.t[n]}</b></div>`).join("")}</div>
    <p class="sub small">${next ? `Prochaine prière : ${next} à ${prayerCache.t[next]}` : "Toutes les prières du jour sont passées."} · ${esc(city)} · méthode UOIF <button class="link" data-action="faithcity">Changer</button></p>`;
}
actions.faithcity = () => { state.faith.city = ""; save(); render(); };
function viewFaith() {
  const key = faithKey();
  if (!FAITH_PACKS[key]) return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] FOI</div><h2 class="big-title">Qu'est-ce qui te guide ?</h2>
    <p class="sub">Cet espace s'adapte à ta croyance. Tu pourras changer à tout moment.</p>
    <div class="options">${[["islam", "Islam"], ["christian", "Christianisme"], ["jewish", "Judaïsme"], ["none", "Sans religion : sens et valeurs"]].map(([v, l]) => `<button class="opt" data-action="faithset" data-v="${v}"><span>${l}</span></button>`).join("")}</div></div>`;
  const P = FAITH_PACKS[key], f = state.faith && state.faith.date === today() ? state.faith : { done: [], dhikr: 0 };
  let dhikrHtml = "";
  if (P.dhikr) {
    let n = f.dhikr || 0, step = P.dhikr.findIndex(([, , c]) => (n -= c) < 0);
    const total = P.dhikr.reduce((s, x) => s + x[2], 0);
    if (step < 0) step = P.dhikr.length - 1;
    const [ar, fr, c] = P.dhikr[step], before = P.dhikr.slice(0, step).reduce((s, x) => s + x[2], 0), cur = Math.min(c, (f.dhikr || 0) - before);
    dhikrHtml = `<section class="card"><h3>Dhikr après la prière</h3>
      <button class="dhikr-btn" data-action="dhikr"><small>${step + 1}/3</small><b>${ar}</b><em>${fr}</em><span>${(f.dhikr || 0) >= total ? "Terminé" : `${cur}/${c}`}</span></button>
      <p class="sub small">Appuie à chaque récitation. 33 + 33 + 34, puis +15 XP de Foi.</p></section>`;
  }
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ${STATS.FOI.label.toUpperCase()}</div><h2 class="big-title">${P.title}</h2>
    ${faithPlus()}
    ${P.prayerTimes ? `<section class="card"><h3>Horaires de prière</h3>${prayerBlock()}</section>` : ""}
    <section class="card"><h3>Aujourd'hui · ${f.done.length}/${P.daily.length}</h3><div class="checklist">${P.daily.map(([t, how], k) => `<button class="chk ${f.done.includes(k) ? "on" : ""}" data-action="faithdo" data-v="${k}"><span class="q-check">${CHECK}</span><span class="chk-body">${esc(t)}<small>${esc(how)}</small></span></button>`).join("")}</div></section>
    ${dhikrHtml}
    <section class="card"><h3>${key === "islam" ? "Invocations" : "À méditer"}</h3><div class="duas">${P.duas.map(([a, b, ref]) => `<div><p class="${b ? "tr" : ""}">${esc(a)}</p>${b ? `<p>${esc(b)}</p>` : ""}<small>${esc(ref)}</small></div>`).join("")}</div></section>
    <button class="link" data-action="faithset" data-v="">Changer de croyance</button></div>`;
}

// ---------- Ta voie : entraînement ----------
const artRank = (n) => [...ART_RANKS].reverse().find(([min]) => n >= min);
const artNextRank = (n) => ART_RANKS.find(([min]) => min > n);
const artRaw = (name) => ((state.arts || {})[name] || {}).n || 0;
const artExam = (name) => ((state.arts || {})[name] || {}).exam || 0;
// Les rangs D et B demandent de réussir une épreuve : sans elle, les défis comptent mais le rang reste bloqué.
const artCount = (name) => Math.min(artRaw(name), artExam(name) < 1 ? 2 : artExam(name) < 2 ? 9 : 99);
const artGate = (name) => (artRaw(name) > artCount(name) && ART_TRIALS[name] ? artExam(name) : -1);
const artTier = (n) => (n >= 10 ? 2 : n >= 3 ? 1 : 0);
const artDrillAt = (cur, [name, , guard], t) => (t && ART_DRILLS_UP[name] ? ART_DRILLS_UP[name][t - 1] : cur === "shadow" ? SHADOW_DRILLS[name] : guard);
const artDrill = (cur, art) => artDrillAt(cur, art, artTier(artCount(art[0])));
// Les 3 premiers arts sont ouverts ; chaque art monté au rang D en débloque un autre.
const artsOpen = (cur) => Math.min(ARTS[cur].length, 3 + ARTS[cur].filter(([n]) => artCount(n) >= 3).length);
// Le rang de la Voie est celui que la moitié de tes arts a atteint.
function pathRank(cur) {
  const ns = ARTS[cur].map(([n]) => artCount(n)).sort((x, y) => y - x), need = Math.ceil(ns.length / 2);
  const rank = artRank(ns[need - 1]), next = artNextRank(ns[need - 1]);
  return { rank, next, need, have: next ? ns.filter((n) => n >= next[0]).length : need };
}
// Défi du jour : l'art ouvert le moins travaillé récemment, fixé pour la journée.
function artToday(cur) {
  const arts = ARTS[cur], open = arts.slice(0, artsOpen(cur)), st = state.arts || {}, d = today();
  if (ui.artFocus && open.some(([n]) => n === ui.artFocus)) return ui.artFocus;
  const fixed = state.artDay && state.artDay.d === d && state.artDay.p === cur && state.artDay.n;
  if (fixed && open.some(([n]) => n === fixed)) return fixed;
  const pick = [...open].sort((x, y) => ((st[x[0]] || {}).last || "").localeCompare((st[y[0]] || {}).last || ""))[0][0];
  state.artDay = { d, p: cur, n: pick };
  return pick;
}
const curPath = () => state.answers.path || recommendedPath(state.answers) || "light";
// Écran plein de montée de rang, comme un passage de niveau.
function artRankUp(name, rank, unlocked) {
  vibrate([40, 60, 40, 60, 120]); play("system");
  const el = document.createElement("div");
  el.className = "levelup rankup";
  el.style.setProperty("--rc", ART_RANK_COLORS[rank[1]]);
  el.innerHTML = `<div class="speedlines"></div><div class="lu-inner frame"><div class="sys-tag">[SYSTÈME] MAÎTRISE</div>
    <img class="ru-img" src="assets/art/${artSlug(name)}.jpg" alt=""><div class="ru-letter">${rank[1]}</div>
    <div class="lu-title">${esc(name)}</div><div class="lu-rank">Nouveau rang : <b>${rank[2]}</b></div>
    ${unlocked ? `<div class="ru-unlock">${ico("lock")} Nouvel art débloqué : <b>${esc(unlocked)}</b></div>` : ""}
    <small>Touche pour continuer</small></div>`;
  el.addEventListener("click", () => el.remove());
  document.body.appendChild(el);
}
// Applique un changement de progression et fête le rang ou l'art gagné.
function artProgress(name, change) {
  const cur = curPath(), before = artRank(artCount(name)), openBefore = artsOpen(cur);
  change();
  const after = artRank(artCount(name)), opened = artsOpen(cur) > openBefore ? ARTS[cur][artsOpen(cur) - 1][0] : "";
  if (after[1] !== before[1]) setTimeout(() => artRankUp(name, after, opened), 700);
  else if (artGate(name) >= 0) setTimeout(() => toast(`Épreuve de rang ${artGate(name) ? "B" : "D"} disponible · ${esc(name)}`), 1600);
}
actions.noop = () => {};
actions.artopen = (el) => { ui.artOpen = el.dataset.v; ui.artTrial = null; play("select"); render(); };
actions.artclose = () => { ui.artOpen = null; ui.artTrial = null; render(); };
actions.artfocus = (el) => { ui.artFocus = el.dataset.v; ui.artNote = null; ui.artOpen = null; render(); const c = document.querySelector(".art-day"); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); };
actions.arttrial = (el) => {
  const name = el.dataset.v, k = artGate(name);
  if (k < 0) return;
  const [q, opts, why] = ART_TRIALS[name][k];
  ui.artTrial = { name, k, q, why, good: opts[0], opts: shuffled(opts), pick: null }; render();
};
actions.arttrialpick = (el) => {
  const T = ui.artTrial; if (!T || T.pick !== null) return;
  T.pick = el.dataset.v;
  state.arts = state.arts || {};
  const a = (state.arts[T.name] = state.arts[T.name] || { n: 0, last: "" });
  if (T.pick === T.good) artProgress(T.name, () => { a.exam = T.k + 1; awardExtra("trial", 30, curPath() === "shadow" ? "MEN" : "SOC", 3); });
  else { a.examDay = today(); play("error"); }
  save(); render();
};
actions.artdone = (el) => {
  const name = el.dataset.k, a = (state.arts || {})[name];
  if (a && a.last === today()) return;
  if (el.dataset.v === "skip") {
    state.arts = state.arts || {};
    (state.arts[name] = state.arts[name] || { n: 0, last: "" }).last = today();
    ui.artFocus = null; toast("Pas de souci. Le défi revient bientôt."); save(); render(); return;
  }
  ui.artNote = { name, v: el.dataset.v }; render();
  const t = document.getElementById("art-note"); if (t) t.focus();
};
actions.artsave = () => {
  const N = ui.artNote; if (!N) return;
  const cur = curPath(), d = today(), el = document.getElementById("art-note"), note = el ? el.value.trim().slice(0, 240) : "";
  state.arts = state.arts || {};
  const a = (state.arts[N.name] = state.arts[N.name] || { n: 0, last: "" });
  if (a.last === d) return;
  const tier = artTier(artCount(N.name));
  artProgress(N.name, () => {
    a.last = d; a.n++;
    a.log = [{ d, t: note, tier, hard: N.v === "hard" }, ...(a.log || [])].slice(0, 12);
  });
  const s = (state.artStreak = state.artStreak || { n: 0, last: "" });
  if (s.last !== d) { s.n = s.last === ymd(new Date(Date.now() - 864e5)) ? s.n + 1 : 1; s.last = d; }
  awardExtra("art", (N.v === "hard" ? 25 : 20) + tier * 10 + (note.length >= 15 ? 5 : 0), cur === "shadow" ? "MEN" : "SOC", 3);
  play("system"); ui.artNote = null; ui.artFocus = null; save(); render();
};
actions.artcancel = () => { ui.artNote = null; render(); };
actions.lucid = () => { ui.lucid = { items: shuffled(LUCID_CASES).slice(0, 5), i: 0, score: 0, pick: null }; render(); };
actions.lucidpick = (el) => {
  const L = ui.lucid;
  if (L.pick !== null) return;
  L.pick = el.dataset.v;
  if (L.pick === L.items[L.i][1]) { L.score++; play("select"); } else play("error");
  render();
};
actions.lucidnext = () => {
  const L = ui.lucid;
  L.i++; L.pick = null;
  if (L.i === L.items.length && L.score >= 4) awardExtra("lucid", 15, "MEN", 1);
  render();
};
actions.lucidend = () => { ui.lucid = null; render(); };
function lucidView() {
  const L = ui.lucid, guardOf = (n) => (ARTS.shadow.find(([x]) => x === n) || [])[2] || "";
  if (L.i >= L.items.length) return `<section class="card lucid"><h3>Test de lucidité · résultat</h3><p class="lucid-score">${L.score}/${L.items.length}</p>
    <p class="sub">${L.score >= 4 ? "Difficile de te manipuler. +15 XP de Mental." : "Relis les arts qui t'ont piégé, puis retente : il faut 4 bonnes réponses pour l'XP."}</p>
    <div class="ask-row"><button class="btn ghost" data-action="lucidend">Fermer</button><button class="btn primary" data-action="lucid">Rejouer</button></div></section>`;
  const [situation, answer] = L.items[L.i], opts = shuffled([answer, ...shuffled(ARTS.shadow.map(([n]) => n).filter((n) => n !== answer)).slice(0, 3)]);
  L.opts = L.pick === null ? opts : L.opts || opts;
  return `<section class="card lucid"><h3>Test de lucidité · ${L.i + 1}/${L.items.length}</h3><p class="lucid-q">${esc(situation)}</p><small class="game-count">Quelle technique est utilisée ?</small>
    <div class="options">${L.opts.map((o) => `<button class="opt ${L.pick === null ? "" : o === answer ? "right" : o === L.pick ? "wrong" : ""}" data-action="lucidpick" data-v="${esc(o)}"><span>${esc(o)}</span></button>`).join("")}</div>
    ${L.pick !== null ? `<p class="sub small"><b>Comment te protéger :</b> ${esc(guardOf(answer))}</p><button class="btn primary" data-action="lucidnext">${L.i + 1 === L.items.length ? "Voir mon score" : "Situation suivante"}</button>` : ""}</section>`;
}
// Fiche d'un art : s'ouvre en touchant son médaillon sur la carte.
function artSheet(cur, name) {
  const arts = ARTS[cur], i = arts.findIndex(([n]) => n === name), art = arts[i];
  if (!art) return "";
  const st = state.arts || {}, a = st[name] || {}, c = artCount(name), raw = artRaw(name), lv = artRank(c), nxt = artNextRank(c), tier = artTier(c), gate = artGate(name), log = a.log || [];
  const locked = i >= artsOpen(cur), T = ui.artTrial && ui.artTrial.name === name ? ui.artTrial : null;
  const head = `<div class="sk-hero ${locked ? "locked" : ""}" style="--rc:${ART_RANK_COLORS[lv[1]]}"><img src="assets/art/${artSlug(name)}.jpg" alt=""><span class="rank-badge">${locked ? ico("lock") : lv[1]}</span>
      <div><small>${locked ? "ART VERROUILLÉ" : lv[2].toUpperCase()}</small><b>${esc(name)}</b></div><button class="sk-x" data-action="artclose" aria-label="Fermer">×</button></div>`;
  let body;
  if (locked) body = `<p class="sub">Cet art est encore scellé. Monte n'importe quel art ouvert au <b>rang D</b> pour briser le sceau.</p><p class="sub small"><b>Aperçu :</b> ${esc(art[1])}</p>`;
  else if (T) body = `<div class="sk-trial"><small>ÉPREUVE DE RANG ${T.k ? "B" : "D"}</small><p class="lucid-q">${esc(T.q)}</p>
      <div class="options">${T.opts.map((o) => `<button class="opt ${T.pick === null ? "" : o === T.good ? "right" : o === T.pick ? "wrong" : ""}" data-action="arttrialpick" data-v="${esc(o)}"><span>${esc(o)}</span></button>`).join("")}</div>
      ${T.pick !== null ? `<p class="sub small"><b>${T.pick === T.good ? "Épreuve réussie." : "Épreuve manquée. Tu pourras la retenter demain."}</b> ${esc(T.why)}</p><button class="btn primary" data-action="artclose">Continuer</button>` : `<p class="sub small">Une seule tentative par jour. Choisis comme tu agirais vraiment.</p>`}</div>`;
  else body = `<div class="sk-prog"><i class="pg-bar"><em style="width:${nxt ? Math.min(100, Math.round((raw / nxt[0]) * 100)) : 100}%"></em></i><small>${nxt ? `${Math.min(raw, nxt[0])}/${nxt[0]} défis vers le rang ${nxt[1]}` : "Rang maximal"}</small></div>
      ${gate >= 0 ? (a.examDay === today() ? `<p class="sk-gate off">${ico("lock")} Épreuve manquée aujourd'hui. Nouvelle tentative demain.</p>` : `<button class="btn primary sk-gate" data-action="arttrial" data-v="${esc(name)}">Passer l'épreuve de rang ${gate ? "B" : "D"}</button>`) : ""}
      <div class="sk-tiers">${[0, 1, 2].map((t) => `<div class="sk-tier ${t < tier ? "done" : t === tier ? "cur" : "lock"}"><i>${t < tier ? ico("check") : t === tier ? t + 1 : ico("lock")}</i><span><small>PALIER ${t + 1}${t === tier ? " · EN COURS" : t > tier ? ` · RANG ${t === 1 ? "D" : "B"}` : " · MAÎTRISÉ"}</small>${t <= tier ? esc(artDrillAt(cur, art, t)) : "Défi secret. Monte en rang pour le révéler."}</span></div>`).join("")}</div>
      <p class="sub small"><b>Le principe :</b> ${esc(art[1])}</p>${cur === "shadow" ? `<p class="sub small"><b>Te protéger :</b> ${esc(art[2])}</p>` : ""}
      ${log.length ? `<div class="art-log"><small>TON CARNET DE TERRAIN</small>${log.slice(0, 6).map((l) => `<p><i>${l.d.slice(8)}/${l.d.slice(5, 7)}</i>${l.t ? esc(l.t) : "Défi réussi"}${l.hard ? " · dur" : ""}</p>`).join("")}</div>` : `<p class="sub small">Ton carnet est vide. Chaque défi validé y laisse une trace.</p>`}
      ${a.last === today() ? `<p class="art-done">${ico("check")} Déjà travaillé aujourd'hui.</p>` : `<button class="btn ${gate >= 0 ? "ghost" : "primary"}" data-action="artfocus" data-v="${esc(name)}">M'entraîner sur cet art</button>`}`;
  return `<div class="modal" data-action="artclose"><div class="sheet sk-sheet" data-action="noop">${head}${body}</div></div>`;
}
// Carte de maîtrise : un chemin de médaillons, comme une carte de niveaux.
// Carte de maîtrise en constellation : le rang de ta voie au centre, chaque art est un médaillon relié au suivant.
// Le chemin s'illumine au fur et à mesure que les sceaux se brisent ; tout tient sur un seul écran.
function artMap(cur, todayName) {
  const arts = ARTS[cur], open = artsOpen(cur), st = state.arts || {}, N = arts.length, P = pathRank(cur);
  const pos = (i) => { const a = (-90 + (i * 360) / N) * Math.PI / 180, r = N > 6 ? (i % 2 ? 29 : 37) : 35; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; };
  const chain = arts.map((_, i) => pos(i)), lit = (i) => i < open;
  const spokes = chain.map(([x, y], i) => `<line class="spoke ${lit(i) ? "on" : ""}" x1="50" y1="50" x2="${x}" y2="${y}"/>`).join("");
  const links = chain.slice(1).map(([x, y], k) => `<line class="link ${lit(k + 1) ? "on" : ""}" x1="${chain[k][0]}" y1="${chain[k][1]}" x2="${x}" y2="${y}"/>`).join("");
  const rings = [46, 34, 22].map((r) => `<circle cx="50" cy="50" r="${r}" class="orbit"/>`).join("") + Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<line class="ray" x1="${50 + 22 * Math.cos(a)}" y1="${50 + 22 * Math.sin(a)}" x2="${50 + 46 * Math.cos(a)}" y2="${50 + 46 * Math.sin(a)}"/>`; }).join("");
  const nodes = arts.map(([n], i) => {
    const c = artCount(n), raw = artRaw(n), lv = artRank(c), nxt = artNextRank(c), locked = i >= open, gate = !locked && artGate(n) >= 0;
    const p = nxt ? Math.min(100, Math.round((raw / nxt[0]) * 100)) : 100, done = st[n] && st[n].last === today(), [x, y] = chain[i];
    return `<button class="cs-node ${locked ? "locked" : ""} ${n === todayName && !done && !locked ? "today" : ""} ${gate ? "gate" : ""}" data-action="artopen" data-v="${esc(n)}" style="left:${x}%;top:${y}%;--rc:${ART_RANK_COLORS[lv[1]]};--p:${p}">
      <span class="cs-ring"><span class="cs-img"><img src="assets/art/${artSlug(n)}.jpg" alt="" loading="lazy"></span></span>
      <i class="cs-rank">${locked ? ico("lock") : lv[1]}</i>${gate ? `<em class="cs-flag">ÉPREUVE</em>` : n === todayName && !done && !locked ? `<em class="cs-flag">DÉFI</em>` : ""}
      <b>${esc(n)}</b></button>`;
  }).join("");
  return `<div class="constellation ${cur}" style="--rc:${ART_RANK_COLORS[P.rank[1]]}"><svg viewBox="0 0 100 100" aria-hidden="true">${rings}${spokes}${links}</svg>
    <div class="cs-core"><span class="cs-core-ring"></span><span class="cs-core-in">${ico(cur === "shadow" ? "blade" : "light")}<b>${P.rank[1]}</b></span></div>${nodes}</div>
    <div class="cs-legend"><span><i class="on"></i>Ouvert</span><span><i class="today"></i>Défi du jour</span><span><i></i>Scellé</span><span>${open}/${N} arts ouverts</span></div>`;
}
function pathTraining(cur) {
  const arts = ARTS[cur], st = state.arts || {}, open = artsOpen(cur), name = artToday(cur), art = arts.find(([n]) => n === name);
  const n = artCount(name), raw = artRaw(name), rk = artRank(n), nx = artNextRank(n), doneToday = st[name] && st[name].last === today(), tier = artTier(n);
  const P = pathRank(cur), streak = state.artStreak && diffDays(state.artStreak.last, today()) <= 1 ? state.artStreak.n : 0;
  const total = arts.reduce((s, [x]) => s + artRaw(x), 0), N = ui.artNote && ui.artNote.name === name ? ui.artNote : null;
  const left = nx ? Math.max(0, nx[0] - raw) : 0, goal = !nx ? "" : left ? `Encore ${left} défi${left > 1 ? "s" : ""} pour le rang ${nx[1]}.` : `Épreuve de rang ${nx[1]} à passer.`;
  return `<section class="card path-rank" style="--rc:${ART_RANK_COLORS[P.rank[1]]}"><span class="rank-badge">${P.rank[1]}</span><div><small>RANG DE TA VOIE</small><b>${P.rank[2]}</b>
      <i class="pg-bar"><em style="width:${P.next ? Math.round((P.have / P.need) * 100) : 100}%"></em></i>
      <small class="pr-next">${P.next ? `${P.have}/${P.need} arts au rang ${P.next[1]} pour passer ${P.next[2]}` : "Rang maximal atteint"}</small></div>
      <div class="stat-row"><span><b>${total}</b>défis réussis</span><span><b>${streak}</b>jours de suite</span><span><b>${open}/${arts.length}</b>arts ouverts</span></div></section>
    <section class="card art-day"><h3>${ui.artFocus === name ? "Entraînement choisi" : "Entraînement du jour"}</h3>
      <button class="art-head" data-action="artopen" data-v="${esc(name)}" style="--rc:${ART_RANK_COLORS[rk[1]]}"><img src="assets/art/${artSlug(name)}.jpg" alt=""><span><b class="art-name">${esc(name)}</b><small>Rang ${rk[1]} · ${rk[2]}</small></span><i class="chev">›</i></button>
      <div class="drill"><small>TON DÉFI · PALIER ${tier + 1}/3</small><p>${esc(artDrill(cur, art))}</p></div>
      ${doneToday ? `<p class="art-done">${ico("check")} Défi traité aujourd'hui. ${goal}</p>`
        : N ? `<label class="art-note"><small>CARNET DE TERRAIN</small><textarea id="art-note" maxlength="240" rows="3" placeholder="Qu'as-tu observé ? Une phrase suffit. Ex. : il a baissé les yeux au bout de 3 secondes."></textarea></label>
      <p class="sub small">Ta note reste dans ton carnet : c'est ta preuve de progression. +5 XP si tu écris.</p>
      <div class="art-btns"><button class="btn primary" data-action="artsave">Valider le défi</button><button class="link" data-action="artcancel">Annuler</button></div>`
        : `<p class="sub small">Fais-le dans la journée, puis reviens le valider. ${goal}</p>
      <div class="art-btns"><button class="btn primary" data-action="artdone" data-k="${esc(name)}" data-v="ok">Réussi</button><button class="btn ghost" data-action="artdone" data-k="${esc(name)}" data-v="hard">Réussi, mais dur</button><button class="link" data-action="artdone" data-k="${esc(name)}" data-v="skip">Pas fait aujourd'hui</button></div>`}
    </section>
    ${cur === "shadow" ? (ui.lucid ? lucidView() : `<button class="program lucid-cta" data-action="lucid"><span class="pg-ico">${ico("eye")}</span><b>Test de lucidité</b><small>5 situations réelles : repère la technique utilisée contre toi.</small></button>`) : ""}
    <h3 class="j-past-title">Ta carte de maîtrise</h3>
    <p class="sub small">Touche un médaillon pour ouvrir sa fiche. Chaque art monté au rang D brise le sceau du suivant et allume le chemin.</p>
    ${artMap(cur, name)}
    ${ui.artOpen ? artSheet(cur, ui.artOpen) : ""}`;
}

// ---------- Écoute ----------
const DISTRESS = /suicid|me tuer|en finir|plus envie de vivre|envie de mourir|me faire du mal|me scarif|disparaître pour toujours/i;
function viewListen() {
  ui.coachMode = "ecoute";
  const msgs = ((ui.chat = ui.chat || {}).ecoute = ui.chat.ecoute || []);
  const help = `<div class="help-line ${msgs.some((m) => m.role === "user" && DISTRESS.test(m.content)) ? "alert" : ""}"><b>Tu ne vas pas bien ?</b> Appelle le <a href="tel:3114">3114</a>, gratuit et disponible 24 h/24. En cas de danger immédiat : <a href="tel:112">112</a>.</div>`;
  if (!cloud.enabled || !cloud.user) return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ÉCOUTE</div><h2 class="big-title">Un espace pour parler.</h2>${help}
    ${mangaCard({ kicker: "Écoute", title: "Connecte-toi d'abord.", text: "Cet espace répond grâce à l'IA sur le serveur. Crée ton compte dans l'onglet Guilde.", seal: false })}</div>`;
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ÉCOUTE</div><h2 class="big-title">Un espace pour parler.</h2>${help}
    <div class="chat" id="chat">${msgs.length ? msgs.map((m) => `<div class="bubble ${m.role}">${esc(m.content).replace(/\n/g, "<br>")}</div>`).join("") : `<div class="bubble assistant">Je t'écoute, sans jugement. Qu'est-ce qui occupe ta tête en ce moment ?</div>`}
      ${ui.coachBusy ? `<div class="bubble assistant typing">En train d'écrire…</div>` : ""}</div>
    ${ui.coachError ? `<p class="auth-err">${esc(ui.coachError)}</p>` : ""}
    <form class="g-add" id="coach-form"><label class="text-wrap">${ico("pen")}<input class="text-in" name="m" maxlength="800" placeholder="Écris ce que tu ressens…" autocomplete="off" required></label><button class="btn small" type="submit" ${ui.coachBusy ? "disabled" : ""}>Envoyer</button></form>
    <p class="sub small">Une IA, pas un psychologue : elle ne pose pas de diagnostic et ne remplace pas un professionnel. Tes messages sont traités par OpenAI pour générer la réponse et ne sont pas enregistrés dans l'appli.</p></div>`;
}

// ---------- Sommeil ----------
const sleepRun = { kind: null, token: 0, stopAudio: null, end: 0 };
function noiseBed(type, level = 0.5) {
  if (!audioInit()) return () => {};
  const c = snd.ctx, len = c.sampleRate * 8, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "rain") d[i] = w * 0.5;
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = buf; s.loop = true;
  f.type = "lowpass"; f.frequency.value = type === "rain" ? 6500 : 900;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 3);
  s.connect(f).connect(g).connect(snd.master);
  let lfo = null;
  if (type === "waves") {
    lfo = c.createOscillator(); lfo.frequency.value = 0.1;
    const depth = c.createGain(); depth.gain.value = level * 0.7;
    lfo.connect(depth).connect(g.gain); lfo.start();
  }
  s.start();
  return () => {
    const e = c.currentTime;
    g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), e); g.gain.exponentialRampToValueAtTime(0.0001, e + 2);
    s.stop(e + 2.1);
    if (lfo) lfo.stop(e + 2.1);
  };
}
// Voix enregistrée (assets/voice) : jouée par le moteur audio, donc audible les yeux fermés.
const voiceCache = {};
async function sayClip(name, token) {
  if (!audioInit()) return;
  try {
    const c = snd.ctx;
    const buf = voiceCache[name] || (voiceCache[name] = await c.decodeAudioData(await (await fetch(`assets/voice/${name}.${name.startsWith("word") ? "m4a" : "mp3"}`)).arrayBuffer()));
    if (token !== sleepRun.token) return;
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; g.gain.value = 1.4;
    src.connect(g).connect(snd.master);
    sleepRun.voice = src;
    await new Promise((done) => { src.onended = done; src.start(); });
  } catch {}
}
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && navigator.wakeLock) wakeLock = await navigator.wakeLock.request("screen");
    if (!on && wakeLock) { wakeLock.release(); wakeLock = null; }
  } catch {}
}
function stopSleep() {
  if (!sleepRun.kind) return;
  sleepRun.kind = null;
  sleepRun.token++;
  try { if (sleepRun.voice) sleepRun.voice.stop(); } catch {}
  sleepRun.voice = null;
  if (sleepRun.stopAudio) sleepRun.stopAudio();
  sleepRun.stopAudio = null;
  keepAwake(false);
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sleepLine = (t) => { const el = document.getElementById("sl-line"); if (el) el.textContent = t; };
async function runHypnosis(token) {
  await pause(2500);
  for (let i = 0; i < SLEEP_SCRIPT.length; i++) {
    if (token !== sleepRun.token) return;
    sleepLine(SLEEP_SCRIPT[i]);
    await sayClip("sleep-" + i, token);
    await pause(4500);
  }
  if (token !== sleepRun.token) return;
  sleepLine("Dors bien.");
  await pause(10 * 60000);
  if (token === sleepRun.token) { stopSleep(); render(); }
}
async function runShuffle(token) {
  await pause(2500);
  for (const i of shuffled(SLEEP_WORDS.map((_, k) => k))) {
    if (token !== sleepRun.token) return;
    sleepLine(SLEEP_WORDS[i]);
    await sayClip("word-" + i, token);
    await pause(11000);
  }
  if (token === sleepRun.token) { stopSleep(); render(); }
}

// Le Souffle : un jeu qui se joue les yeux fermés. Le son monte, tu poses le pouce et tu inspires.
// Le son descend, tu relâches et tu expires. Quand tu ne réponds plus, le Système note que tu dors.
const breath = { down: false, moves: 0, good: 0, idle: 0, cycles: 0, start: 0 };
document.addEventListener("pointerdown", (e) => { if (sleepRun.kind === "breath" && e.target.closest("#breath-pad") && !e.target.closest("button")) { breath.down = true; breath.moves++; } });
["pointerup", "pointercancel"].forEach((ev) => document.addEventListener(ev, () => { if (breath.down) { breath.down = false; breath.moves++; } }));
function breathTone(up, dur) {
  const c = snd.ctx, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
  const [a, b] = up ? [146.8, 220] : [220, 146.8];
  [o, o2].forEach((x, k) => { x.type = "sine"; x.frequency.setValueAtTime(a * (k + 1), t); x.frequency.linearRampToValueAtTime(b * (k + 1), t + dur); });
  const o2g = c.createGain(); o2g.gain.value = 0.25;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); o2.connect(o2g).connect(g); g.connect(snd.master);
  [o, o2].forEach((x) => { x.start(t); x.stop(t + dur + 0.1); });
}
function breathShow(label, hint, grow, dur) {
  sleepLine(label);
  const h = document.getElementById("breath-hint"), m = document.querySelector("#breath-pad .moon"), n = document.getElementById("breath-count");
  if (h) h.textContent = hint;
  if (m) { m.style.transition = `transform ${dur}s ease-in-out, opacity ${dur}s`; m.style.transform = `scale(${grow ? 1.35 : 0.8})`; m.style.opacity = grow ? 1 : 0.55; }
  if (n) n.textContent = breath.good ? `${breath.good} respiration${breath.good > 1 ? "s" : ""} en rythme` : "";
}
function breathEnd(asleep) {
  const idleMs = asleep ? 3 * 12000 : 0, min = Math.max(1, Math.round((Date.now() - breath.start - idleMs) / 60000));
  if (breath.good >= 3) {
    state.sleepLog = [...(state.sleepLog || []), { d: today(), min, good: breath.good, asleep }].slice(-30);
    awardExtra("breath", 15, "ENE", 1);
    save();
  }
  stopSleep(); render();
}
async function runBreath(token) {
  Object.assign(breath, { down: false, moves: 0, good: 0, idle: 0, cycles: 0, start: Date.now() });
  await pause(1500);
  while (token === sleepRun.token) {
    const k = Math.min(breath.cycles / 30, 1), inh = 4 + k * 1.5, exh = 6 + k * 3, moves = breath.moves;
    breathShow("Inspire", "Pose ton pouce sur l'écran et garde-le", true, inh); breathTone(true, inh);
    await pause(inh * 650); const held = breath.down; await pause(inh * 350);
    if (token !== sleepRun.token) return;
    breathShow("Expire", "Relâche ton pouce", false, exh); breathTone(false, exh);
    await pause(exh * 650); const released = !breath.down; await pause(exh * 350);
    if (token !== sleepRun.token) return;
    breath.cycles++;
    if (held && released) breath.good++;
    breath.idle = breath.moves === moves ? breath.idle + 1 : 0;
    if (breath.idle >= 3 || Date.now() - breath.start > 45 * 60000) return breathEnd(breath.idle >= 3);
  }
}
const sleepBest = () => Math.min(...(state.sleepLog || []).filter((x) => x.asleep).map((x) => x.min));
actions.sleeptab = (el) => { ui.sleepTab = el.dataset.v; render(); };
actions.sleepmin = (el) => { ui.sleepMin = Number(el.dataset.v); render(); };
actions.sleepstart = (el) => {
  stopSleep();
  audioInit();
  const kind = el.dataset.v, token = ++sleepRun.token, guided = ["hypno", "shuffle", "breath"].includes(kind);
  sleepRun.kind = kind;
  if (guided) sleepRun.stopAudio = noiseBed("brown", kind === "breath" ? 0.12 : 0.18);
  else {
    sleepRun.stopAudio = noiseBed(kind, 0.55);
    setTimeout(() => { if (token === sleepRun.token) { stopSleep(); render(); } }, (ui.sleepMin || 30) * 60000);
  }
  keepAwake(true);
  awardExtra("sleep", 10, "ENE", 1);
  render();
  if (kind === "hypno") runHypnosis(token);
  if (kind === "shuffle") runShuffle(token);
  if (kind === "breath") runBreath(token);
};
actions.sleepstop = () => { if (sleepRun.kind === "breath") return breathEnd(false); stopSleep(); render(); };
function viewSleep() {
  if (sleepRun.kind === "breath") return `<div class="tool-view sleep-stage breath-stage" id="breath-pad"><div class="moon"></div><small>Le Souffle</small>
      <p id="sl-line">Prépare-toi…</p><p class="sub" id="breath-hint">Le son monte : pose le pouce et inspire. Le son descend : relâche et expire.</p><p class="sub small" id="breath-count"></p>
      <p class="sub small">Ferme les yeux et suis le son. Quand tu ne réponds plus, le jeu s'arrête tout seul et note ton temps.</p>
      <button class="link" data-action="sleepstop">Arrêter</button></div>`;
  if (sleepRun.kind) {
    const name = { hypno: "Hypnose", shuffle: "Mélange d'images" }[sleepRun.kind] || SLEEP_SOUNDS.find(([k]) => k === sleepRun.kind)[1];
    const guided = sleepRun.kind === "hypno" || sleepRun.kind === "shuffle";
    return `<div class="tool-view sleep-stage"><div class="moon"></div><small>${esc(name)}</small>
      <p id="sl-line">${guided ? "Ferme les yeux. La voix te guide." : "Ferme les yeux. Le son s'arrêtera tout seul."}</p>
      ${sleepRun.kind === "shuffle" ? `<p class="sub small">La voix dit un mot. Imagine-le en détail : sa couleur, sa forme, où il se trouve. Au mot suivant, change d'image. Ces images sans lien empêchent les pensées de tourner.</p>` : ""}
      <button class="btn ghost" data-action="sleepstop">Arrêter</button><p class="sub small">Garde l'appli ouverte, écran vers le bas ou luminosité au minimum.</p></div>`;
  }
  const tab = ui.sleepTab || "hypno", log = state.sleepLog || [], last = log[log.length - 1], best = sleepBest();
  const body = {
    hypno: `<section class="card"><h3>Hypnose du soir · 6 min</h3><p class="sub">Une voix calme te guide phrase par phrase : relâchement du corps, puis descente de dix marches. Lance-la, pose le téléphone et ferme les yeux tout de suite.</p></section><button class="btn primary" data-action="sleepstart" data-v="hypno">Commencer</button>`,
    shuffle: `${last ? `<section class="card sleep-score"><h3>Ta dernière partie</h3><div class="stat-row"><div><b>${last.asleep ? last.min + " min" : "Arrêtée"}</b><small>${last.asleep ? "pour t'endormir" : "à la main"}</small></div><div><b>${last.good}</b><small>respirations en rythme</small></div><div><b>${isFinite(best) ? best + " min" : "–"}</b><small>ton record</small></div></div></section>` : ""}
      <section class="card"><h3>Le Souffle</h3><p class="sub">Un jeu qui se joue les yeux fermés. Quand le son monte, pose ton pouce sur l'écran et inspire. Quand il descend, relâche et expire. Le rythme ralentit peu à peu, ton cœur suit.</p>
      <p class="sub small">Quand tu ne réponds plus, le Système comprend que tu dors : il coupe le son et note en combien de minutes tu t'es endormi. But du jeu : battre ton record. +15 XP d'Énergie.</p></section>
      <button class="btn primary" data-action="sleepstart" data-v="breath">Jouer</button>
      <section class="card"><h3>Mélange d'images</h3><p class="sub">La voix dit un mot toutes les 15 secondes. Tu l'imagines en détail, puis tu passes au suivant. Idéal quand les pensées tournent en boucle.</p></section>
      <button class="btn ghost" data-action="sleepstart" data-v="shuffle">Lancer la voix</button>`,
    sound: `<div class="seg wide">${[15, 30, 60].map((n) => `<button class="${(ui.sleepMin || 30) === n ? "on" : ""}" data-action="sleepmin" data-v="${n}">${n} min</button>`).join("")}</div>
      <div class="sessions">${SLEEP_SOUNDS.map(([k, n]) => `<button class="session" data-action="sleepstart" data-v="${k}"><b>${n}</b><small>S'arrête en douceur après ${ui.sleepMin || 30} minutes</small></button>`).join("")}</div>`,
  }[tab];
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] SOMMEIL</div><h2 class="big-title">Éteins la journée.</h2>
    ${sleepPlus()}
    <div class="seg wide">${[["hypno", "Hypnose"], ["shuffle", "Jeu"], ["sound", "Sons"]].map(([k, n]) => `<button class="${tab === k ? "on" : ""}" data-action="sleeptab" data-v="${k}">${n}</button>`).join("")}</div>${body}
    <p class="sub small">Une détente, pas un soin. Si tu dors mal depuis plusieurs semaines, parles-en à un médecin. Ne l'écoute pas en conduisant.</p></div>`;
}

// ---------- Jeux de l'esprit ----------
const GAME_TABS = [["culture", "Culture", "SAV"], ["mots", "Mots", "SAV"], ["psycho", "Psycho", "MEN"], ["speech", "Éloquence", "SOC"]];
function gameItems(cat) {
  if (cat !== "psycho") return shuffled(GAME_QUIZ[cat]).slice(0, 5).map(([q, o, a]) => ({ q, o, a: o[a] }));
  return shuffled(GAME_QUIZ.psycho).slice(0, 5).map(([q, a]) => ({ q, o: shuffled([BIASES[a], ...shuffled(BIASES.filter((b) => b !== BIASES[a])).slice(0, 3)]), a: BIASES[a] }));
}
let speechTimer = null;
function stopSpeech() { clearInterval(speechTimer); speechTimer = null; ui.speechOn = false; }
actions.gametab = (el) => { stopSpeech(); ui.gameTab = el.dataset.v; ui.game = null; ui.speechDone = false; render(); };
actions.gameback = () => { ui.game = null; render(); };
actions.gamestart = () => { const cat = ui.gameTab || "culture"; ui.game = { cat, items: gameItems(cat), i: 0, score: 0, pick: null }; render(); };
actions.gamepick = (el) => {
  const g = ui.game;
  if (g.pick !== null) return;
  g.pick = el.dataset.v;
  g.items[g.i].pick = g.pick;
  if (g.pick === g.items[g.i].a) { g.score++; play("select"); } else play("error");
  render();
};
actions.gamenext = () => {
  const g = ui.game;
  g.i++; g.pick = null;
  if (g.i === g.items.length && g.score >= 3) awardExtra("game-" + g.cat, 15, GAME_TABS.find(([k]) => k === g.cat)[2], 1);
  render();
};
actions.speechnew = () => { stopSpeech(); ui.speechDone = false; ui.speech = SPEECH_TOPICS[(Math.random() * SPEECH_TOPICS.length) | 0]; render(); };
actions.speechgo = () => {
  ui.speechOn = true; ui.speechEnd = Date.now() + 60000;
  play("system");
  render();
  speechTimer = setInterval(() => {
    const left = Math.max(0, Math.ceil((ui.speechEnd - Date.now()) / 1000));
    const el = document.getElementById("sp-left");
    if (el) el.textContent = left;
    if (!left) { stopSpeech(); ui.speechDone = true; play("levelup"); render(); }
  }, 250);
};
actions.speechdone = () => { awardExtra("game-speech", 15, "SOC", 1); ui.speechDone = false; ui.speech = null; render(); };
function viewGames() {
  const tab = ui.gameTab || "culture";
  const tabs = `<div class="seg wide game-tabs">${GAME_TABS.map(([k, n]) => `<button class="${tab === k ? "on" : ""}" data-action="gametab" data-v="${k}">${n}</button>`).join("")}</div>`;
  const head = `<div class="sys-tag">[SYSTÈME] JEUX DE L'ESPRIT</div>`;
  if (tab === "speech") {
    const topic = (ui.speech = ui.speech || SPEECH_TOPICS[(Math.random() * SPEECH_TOPICS.length) | 0]);
    return `<div class="tool-view left">${head}<h2 class="big-title">Une minute. Un sujet.</h2>${tabs}
      <div class="flash frame"><small>Ton sujet</small><p>${esc(topic)}</p></div>
      ${ui.speechOn ? `<div class="speech-count"><b id="sp-left">60</b><small>secondes. Parle à voix haute.</small></div>`
        : ui.speechDone ? `<button class="btn primary" data-action="speechdone">J'ai parlé une minute (+15 XP)</button>`
        : `<button class="btn primary" data-action="speechgo">Lancer le chrono</button><button class="btn ghost" data-action="speechnew">Autre sujet</button>`}
      <section class="card"><h3>5 règles d'éloquence</h3><ol class="ideas">${SPEECH_TIPS.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></section></div>`;
  }
  const g = ui.game;
  if (g && g.i < g.items.length) {
    const it = g.items[g.i];
    return `<div class="tool-view left">${head}<div class="xpbar"><div style="width:${(g.i / g.items.length) * 100}%"></div></div>
      <small class="game-count">Question ${g.i + 1}/${g.items.length} · ${g.score} bonne${g.score > 1 ? "s" : ""} réponse${g.score > 1 ? "s" : ""}</small>
      ${g.cat === "psycho" ? `<small class="game-count">Quel biais se cache ici ?</small>` : ""}<h2 class="j-prompt">${esc(it.q)}</h2>
      <div class="options">${it.o.map((o) => `<button class="opt ${g.pick === null ? "" : o === it.a ? "right" : o === g.pick ? "wrong" : ""}" data-action="gamepick" data-v="${esc(o)}"><span>${esc(o)}</span></button>`).join("")}</div>
      ${g.pick !== null ? `<button class="btn primary" data-action="gamenext">${g.i + 1 === g.items.length ? "Voir mon score" : "Suivante"}</button>` : ""}</div>`;
  }
  if (g) {
    const name = GAME_TABS.find(([k]) => k === g.cat)[1], won = g.score >= 3;
    return `<div class="tool-view left">${head}
      <div class="game-score ${won ? "won" : ""}"><small>${esc(name.toUpperCase())} · RÉSULTAT</small><b>${g.score} bonne${g.score > 1 ? "s" : ""} réponse${g.score > 1 ? "s" : ""} sur ${g.items.length}</b>
        <p>${won ? (g.score >= 4 ? "Esprit affûté. +15 XP gagnés (une fois par jour)." : "Bien joué. +15 XP gagnés (une fois par jour).") : `Il faut au moins 3 bonnes réponses pour gagner 15 XP. Il t'en manquait ${3 - g.score}.`}</p></div>
      <h3 class="j-past-title">Les réponses</h3>
      <div class="game-review">${g.items.map((it) => `<div class="${it.pick === it.a ? "ok" : "ko"}"><i>${it.pick === it.a ? CHECK : "✕"}</i><span><b>${esc(it.q)}</b>${it.pick === it.a ? `<small>${esc(it.a)}</small>` : `<small>Ta réponse : ${esc(it.pick || "aucune")}</small><small class="good">Bonne réponse : ${esc(it.a)}</small>`}</span></div>`).join("")}</div>
      <button class="btn primary" data-action="gamestart">Rejouer avec 5 nouvelles questions</button>
      <button class="btn ghost" data-action="gameback">Choisir un autre jeu</button></div>`;
  }
  const intro = { culture: ["Teste ta culture.", "5 questions d'histoire, de science, d'art et de géographie."], mots: ["Muscle ton vocabulaire.", "5 mots rares à maîtriser pour mieux t'exprimer."], psycho: ["Repère les biais.", "5 situations du quotidien : trouve le piège de ton cerveau."] }[tab];
  return `<div class="tool-view left">${head}<h2 class="big-title">${intro[0]}</h2>${tabs}<p class="sub">${intro[1]} 3 bonnes réponses : +15 XP, une fois par jour.</p><button class="btn primary" data-action="gamestart">Jouer</button></div>`;
}

// ---------- Look ----------
actions.lookdo = (el) => {
  const d = today();
  if (!state.look || state.look.date !== d) state.look = { date: d, done: [] };
  const k = Number(el.dataset.v);
  state.look.done = state.look.done.includes(k) ? state.look.done.filter((x) => x !== k) : [...state.look.done, k];
  save();
  if (state.look.done.length === LOOK_DAILY.length) awardExtra("look", 15, "SOC", 1);
  render();
};
function viewLook() {
  if (ui.se && ui.se.def.kind === "look") return seanceView();
  const done = state.look && state.look.date === today() ? state.look.done : [];
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] LOOK</div><h2 class="big-title">Soigne ton image.</h2>
    <p class="sub">5 gestes simples chaque jour pour une peau nette, une meilleure posture et une allure soignée. Coche-les au fil de la journée : les 5 faits rapportent 15 XP de Lien.</p>
    ${lookPlus()}
    <button class="btn primary guide-btn" data-action="lookguide">${ico("bolt")} Routine guidée · 9 étapes, 8 min</button>
    <section class="card"><h3>Routine du jour · ${done.length}/${LOOK_DAILY.length}</h3><div class="checklist">${LOOK_DAILY.map(([t, how], k) => `<button class="chk ${done.includes(k) ? "on" : ""}" data-action="lookdo" data-v="${k}"><span class="q-check">${CHECK}</span><span class="chk-body">${shot(`look-day-${k}`)}${esc(t)}<small>${esc(how)}</small></span></button>`).join("")}</div></section>
    <h3 class="j-past-title">Les conseils par thème</h3>
    <div class="arts">${LOOK_AREAS.map(([e, n, tips], k) => `<details class="art"><summary>${ico(e)} ${esc(n)}</summary>${shot(`look-area-${k}`)}<ul class="plain">${tips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`).join("")}</div>
    <p class="sub small">Le but : te sentir bien, pas ressembler à quelqu'un d'autre. Pas de régime extrême, de produit dopant ni de technique douloureuse pour changer ton visage. Si ton apparence te fait souffrir, parles-en à un médecin.</p></div>`;
}

// ---------- Carte à partager ----------
const shareInput = pickerInput(false);
let shareImage = null;
shareInput.addEventListener("change", () => {
  const f = shareInput.files && shareInput.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => { shareImage = img; ui.shareMode = "photo"; render(); };
  img.src = URL.createObjectURL(f);
});
actions.sharemode = (el) => { ui.shareMode = el.dataset.v; if (el.dataset.v === "photo" && !shareImage) { shareInput.value = ""; shareInput.click(); return; } render(); };
actions.sharefmt = (el) => { ui.shareFmt = el.dataset.v; render(); };
actions.sharepick = () => { shareInput.value = ""; shareInput.click(); };
function xpToday() {
  const d = today();
  let xp = Object.values(state.log[d] || {}).reduce((n, q) => n + q.xp, 0);
  if (dayValidated(d)) xp += DAY_BONUS;
  return xp + (state.extra || []).filter((e) => e.date === d).reduce((n, e) => n + e.xp, 0);
}
async function drawShare() {
  const prev = document.getElementById("share-img");
  if (!prev) return;
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const sq = ui.shareFmt === "sq", W = 1080, H = sq ? 1080 : 1920, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), mode = ui.shareMode || "dark";
  const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#5ee1ff";
  if (mode === "photo" && shareImage) {
    const k = Math.max(W / shareImage.width, H / shareImage.height), w = shareImage.width * k, h = shareImage.height * k;
    x.drawImage(shareImage, (W - w) / 2, (H - h) / 2, w, h);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0000"); g.addColorStop(0.3, "#00000059"); g.addColorStop(1, "#000000b8");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  } else if (mode === "dark") {
    const g = x.createRadialGradient(W / 2, H * 0.32, 80, W / 2, H * 0.4, H * 0.8);
    g.addColorStop(0, "#0d2b66"); g.addColorStop(0.55, "#050914"); g.addColorStop(1, "#000");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  const L = levelInfo(totalXp()), r = rankFor(L.lvl), mono = '"JetBrains Mono", ui-monospace, monospace', disp = '"Unbounded", system-ui, sans-serif';
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.shadowColor = "#000a"; x.shadowBlur = 18;
  [["XP AUJOURD'HUI", "+" + xpToday()], ["NIVEAU", String(L.lvl)], ["RANG", `${r.letter} · ${r.name}`], ["JOUR", `${Math.min(dayNumber(), CHALLENGE_DAYS)} / ${CHALLENGE_DAYS}`]].forEach(([k, v], i) => {
    const y = sq ? 290 + (i >> 1) * 290 : 470 + i * 270, px = sq ? W * (i % 2 ? 0.74 : 0.26) : W / 2, big = (v.length > 12 ? 74 : 112) * (sq ? 0.62 : 1);
    x.fillStyle = gold; x.font = `600 ${sq ? 25 : 38}px ${mono}`; x.fillText(k.split("").join(" "), px, y);
    x.fillStyle = "#fff"; x.font = `800 ${big}px ${disp}`; x.fillText(v, px, y + (sq ? 90 : 125), sq ? 480 : 1000);
  });
  x.save();
  x.translate(W / 2, sq ? 850 : 1640); x.strokeStyle = gold; x.lineWidth = 8; x.lineJoin = "round"; x.lineCap = "round";
  x.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; x[i ? "lineTo" : "moveTo"](Math.cos(a) * 62, Math.sin(a) * 62); }
  x.closePath(); x.stroke();
  [-8, 18].forEach((y) => { x.beginPath(); x.moveTo(-32, y + 14); x.lineTo(0, y - 12); x.lineTo(32, y + 14); x.stroke(); });
  x.restore();
  x.fillStyle = "#fff"; x.font = `800 44px ${disp}`; x.fillText("SOUL LEVELING", W / 2, sq ? 985 : 1775);
  drawShare.canvas = c;
  prev.src = c.toDataURL("image/png");
}
actions.shareexport = () => {
  const c = drawShare.canvas;
  if (!c) return;
  c.toBlob(async (blob) => {
    const file = new File([blob], "soul-leveling.png", { type: "image/png" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else toast("Appuie longuement sur l'image pour l'enregistrer.");
    } catch (err) { if (err.name !== "AbortError") toast("Appuie longuement sur l'image pour l'enregistrer."); }
  }, "image/png");
};
function viewShare() {
  const mode = ui.shareMode || "dark";
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] PARTAGER</div><h2 class="big-title">Montre ta progression.</h2>
    <div class="seg wide">${[["dark", "Fond"], ["photo", "Ma photo"], ["clear", "Transparent"]].map(([k, n]) => `<button class="${mode === k ? "on" : ""}" data-action="sharemode" data-v="${k}">${n}</button>`).join("")}</div>
    <div class="seg wide">${[["story", "Story 9:16"], ["sq", "Carré 1:1"]].map(([k, n]) => `<button class="${(ui.shareFmt || "story") === k ? "on" : ""}" data-action="sharefmt" data-v="${k}">${n}</button>`).join("")}</div>
    <div class="share-frame ${mode === "clear" ? "clear" : ""} ${ui.shareFmt === "sq" ? "sq" : ""}"><img id="share-img" alt="Carte de progression à partager"></div>
    ${mode === "photo" ? `<button class="btn ghost" data-action="sharepick">Changer de photo</button>` : ""}
    <button class="btn primary" data-action="shareexport">Partager ou enregistrer</button>
    <p class="sub small">« Transparent » crée un calque à poser sur ta propre photo dans ta story. La carte ne montre ni tes quêtes ni ton nom.</p></div>`;
}

// Arrête les sons quand on quitte l'outil et dessine la carte quand elle est affichée.
(function hookRender() {
  const base = window.render;
  window.render = function () {
    const r = base.apply(this, arguments);
    checkSecret();
    if (ui.screen === "app") syncWidget();
    if (sleepRun.kind && (ui.tool !== "sleep" || ui.tab !== "tools")) stopSleep();
    if (speechTimer && ui.tool !== "games") stopSpeech();
    if (ui.screen === "app" && ui.tab === "tools" && ui.tool === "share") drawShare();
    return r;
  };
})();

// Réduire les animations : en plus du réglage d'accessibilité d'iOS, déjà respecté automatiquement.
actions.daylive = () => { state.dayLive = state.dayLive === false; save(); syncWidget(); render(); };
// La bannière du jour s'éteint au bout de quelques heures : on la relance à chaque retour dans l'appli.
document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastWidget = ""; setTimeout(syncWidget, 1200); } });
actions.calm = () => { state.calm = !state.calm; save(); document.body.classList.toggle("calm", !!state.calm); render(); };
if (state && state.calm) document.body.classList.add("calm");
