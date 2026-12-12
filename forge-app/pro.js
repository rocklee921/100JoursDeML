// ---------- Soul Pro : l'offre payante, prête mais éteinte tant que l'abonnement n'est pas ouvert ----------
// Le défi des 100 jours, les quêtes, l'XP, les rangs, les boss, les rituels et les outils restent gratuits.
// Pro débloque les contenus avancés et ce qui coûte à chaque usage (IA). Jamais d'XP à vendre.
const PRO_CFG = {
  enabled: false,      // true : les verrous et l'achat s'activent (après l'ouverture de l'abonnement chez Apple)
  preview: false,      // true : l'écran d'offre est visible dans les réglages, pour le relire (jamais dans une version envoyée à Apple)
  products: { year: "com.molabs.soulleveling.pro.year", month: "com.molabs.soulleveling.pro.month" },
  prices: { year: "39,99 €", month: "5,99 €", yearPerMonth: "3,33 €", saving: "44 %" },
  free: { ego: 30, chessBoss: 3, lienChapters: 1, plateScans: 3, recipes: 8 },
  trialDays: 7,        // essai gratuit de l'abonnement annuel (offre de lancement à créer dans App Store Connect)
};
// Prix et essai lus chez Apple au démarrage (dans la devise du joueur) ; à défaut, les valeurs ci-dessus.
let proStore = {};
async function proLoad() {
  if (!PRO_CFG.enabled || !NATIVE) return;
  const r = await proNative("products", { ids: Object.values(PRO_CFG.products) });
  if (r && r.products) proStore = Object.fromEntries(r.products.map((p) => [p.id, p]));
}
const proPlanInfo = (plan) => {
  const p = proStore[PRO_CFG.products[plan]] || {};
  const trial = plan === "year" ? (p.id ? (p.eligible ? p.trialDays : 0) : PRO_CFG.trialDays) : 0;
  return { price: p.price || PRO_CFG.prices[plan], trial };
};
// Éteint : tout est ouvert, sauf si l'on simule la version gratuite depuis l'aperçu.
const isPro = () => !state || (PRO_CFG.enabled ? !!(state.pro && state.pro.active) : !PRO_CFG.preview || state.proPreview !== "free");
const PRO_PERKS = [
  ["mind", "Les 70 scénarios avancés de Comportement", "Les 30 premiers restent gratuits"],
  ["swords", "Les boss d'échecs B, A et S", "Et toutes les leçons du Système"],
  ["people", "Le Lien en entier", "Les 5 chapitres qui suivent La Rencontre"],
  ["chat", "Le coach IA", "Il connaît ta partie et t'aide à avancer"],
  ["camera", "Le scanner d'assiette", "Calories et macros d'une photo"],
  ["compass", "Le rapport complet", "Ce que tes données révèlent sur toi"],
  ["food", "Toutes les recettes du grimoire", "Et leurs étapes illustrées"],
];
const PRO_WHY = {
  ego: "Tu as joué les 30 premiers scénarios. La suite fait partie de Soul Pro.",
  chess: "Les boss B, A et S font partie de Soul Pro.",
  lien: "La suite de l'aventure du Lien fait partie de Soul Pro.",
  coach: "Le coach IA fait partie de Soul Pro.",
  plate: "Tu as utilisé tes 3 scans gratuits. Le scanner illimité fait partie de Soul Pro.",
  report: "Le rapport complet fait partie de Soul Pro.",
  recipe: "Cette recette fait partie de Soul Pro.",
  hero: "La création de ton chasseur par l'IA fait partie de Soul Pro.",
};

function openPaywall(why) {
  document.querySelectorAll(".paywall").forEach((e) => e.remove());
  const plan = ui.proPlan || "year", live = PRO_CFG.enabled, P = PRO_CFG.prices, Y = proPlanInfo("year"), M = proPlanInfo("month");
  const el = document.createElement("div");
  el.className = "paywall";
  el.innerHTML = `<div class="pw-sheet"><button class="pw-close" data-action="pwclose" aria-label="Fermer">✕</button>
    <div class="pw-hero"><div class="hc-aura"></div><img src="assets/art/hero-s.png" alt=""></div>
    <div class="pw-tag">SOUL PRO</div><h2>Va au bout de ton potentiel.</h2>
    ${why === "moment" ? `<p class="pw-why">${esc(proMomentText())}</p>` : why && PRO_WHY[why] ? `<p class="pw-why">${esc(PRO_WHY[why])}</p>` : ""}
    <ul class="pw-perks">${PRO_PERKS.map(([i, t, s]) => `<li>${ico(i)}<span><b>${t}</b><small>${s}</small></span></li>`).join("")}</ul>
    <p class="pw-free">${ico("check")} Ton défi des 100 jours, tes quêtes, ton XP, tes rangs, les boss et tous les outils de base restent gratuits.</p>
    <div class="pw-plans">
      <button class="pw-plan ${plan === "year" ? "on" : ""}" data-action="pwplan" data-v="year"><em>${Y.trial ? `${Y.trial} jours offerts` : `−${P.saving}`}</em><b>Annuel</b><span>${Y.price} / an</span><small>soit ${P.yearPerMonth} par mois</small></button>
      <button class="pw-plan ${plan === "month" ? "on" : ""}" data-action="pwplan" data-v="month"><b>Mensuel</b><span>${M.price} / mois</span><small>sans engagement</small></button>
    </div>
    <button class="btn primary pw-cta" data-action="pwbuy" ${live ? "" : "disabled"}>${!live ? "Bientôt disponible" : plan === "year" ? (Y.trial ? `Essayer ${Y.trial} jours gratuitement` : `S'abonner pour ${Y.price} par an`) : `S'abonner pour ${M.price} par mois`}</button>
    ${plan === "year" && Y.trial ? `<p class="pw-trial">${ico("check")} ${Y.trial} jours gratuits, puis ${Y.price} par an. Annulable à tout moment dans les réglages de ton compte Apple, sans frais pendant l'essai. On te prévient la veille de la fin.</p>` : ""}
    ${live ? "" : `<p class="pw-soon">Aperçu : l'abonnement ouvrira au lancement officiel. Rien n'est facturé aujourd'hui.</p>`}
    <button class="link pw-restore" data-action="pwrestore">Restaurer mes achats</button>
    <p class="pw-legal">${Y.trial ? `L'essai gratuit de ${Y.trial} jours se transforme en abonnement annuel à ${Y.price} s'il n'est pas annulé au moins 24 heures avant sa fin. ` : ""}L'abonnement se renouvelle automatiquement au même prix, sauf résiliation au moins 24 heures avant la fin de la période en cours. Le paiement est débité sur ton compte Apple. Tu gères ou résilies ton abonnement dans les réglages de ton compte Apple. <a href="privacy.html" target="_blank" rel="noopener">Confidentialité</a> · <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noopener">Conditions d'utilisation</a></p></div>`;
  // La fenêtre est hors de #app : ses boutons doivent être écoutés ici.
  el.addEventListener("click", (e) => {
    if (e.target === el) return el.remove();
    const b = e.target.closest("[data-action]");
    if (b && actions[b.dataset.action]) actions[b.dataset.action](b);
  });
  document.body.appendChild(el);
  play("system");
}
const proNative = (m, o = {}) => (NATIVE && window.Capacitor.nativePromise ? window.Capacitor.nativePromise("SoulStore", m, o).catch((e) => ({ error: String(e && e.message || e) })) : Promise.resolve({ error: "web" }));
async function proRefresh() {
  if (!PRO_CFG.enabled || !NATIVE) return;
  const r = await proNative("entitlements");
  if (!r || r.error) return;
  const ids = r.ids || [], active = ids.some((id) => Object.values(PRO_CFG.products).includes(id));
  const was = !!(state.pro && state.pro.active);
  state.pro = { active, ids, checked: new Date().toISOString() };
  save();
  if (was !== active) render();
}
actions.pwclose = () => document.querySelectorAll(".paywall").forEach((e) => e.remove());
actions.pwplan = (el) => {
  const top = (document.querySelector(".pw-sheet") || {}).scrollTop || 0;
  ui.proPlan = el.dataset.v; openPaywall();
  document.querySelector(".pw-sheet").scrollTop = top;
};
actions.pwbuy = async () => {
  if (!PRO_CFG.enabled) return toast("L'abonnement ouvrira au lancement officiel.");
  const r = await proNative("buy", { id: PRO_CFG.products[ui.proPlan || "year"] });
  if (r && r.ok) {
    // Essai gratuit : rappel la veille de la fin, comme promis sur l'écran d'offre.
    const Y = proPlanInfo("year"), N = typeof plugin === "function" && plugin("LocalNotifications");
    if ((ui.proPlan || "year") === "year" && Y.trial && N) {
      const at = new Date(Date.now() + (Y.trial - 1) * 86400000); at.setHours(19, 0, 0, 0);
      N.schedule({ notifications: [{ id: 399, title: "[SYSTÈME] Ton essai Soul Pro finit demain", body: `Sans action de ta part, l'abonnement annuel démarre à ${Y.price}. Tu peux l'annuler dans les réglages de ton compte Apple.`, schedule: { at, allowWhileIdle: true } }] }).catch(() => {});
    }
    await proRefresh(); actions.pwclose(); play("levelup"); toast("Bienvenue dans Soul Pro"); render();
  }
  else if (r && r.state === "cancelled") return;
  else toast("L'achat n'a pas abouti. Réessaie dans un instant.");
};
actions.pwrestore = async () => {
  if (!PRO_CFG.enabled) return toast("Aucun achat à restaurer pour le moment.");
  const r = await proNative("restore");
  await proRefresh();
  toast(isPro() ? "Soul Pro est actif sur cet appareil." : r && r.error ? "Restauration impossible pour le moment." : "Aucun abonnement actif trouvé.");
};
actions.proopen = () => openPaywall();
actions.propreview = () => { state.proPreview = state.proPreview === "free" ? "" : "free"; save(); render(); toast(state.proPreview === "free" ? "Aperçu : l'appli s'affiche comme en version gratuite" : "Aperçu : l'appli s'affiche comme avec Soul Pro"); };

// ---------- Les verrous : un geste vers un contenu Pro ouvre l'offre au lieu du contenu ----------
const proLocked = {
  chess: (b) => !isPro() && b >= PRO_CFG.free.chessBoss,
  lien: (id) => !isPro() && id > PRO_CFG.free.lienChapters,
  recipe: (k) => !isPro() && k >= PRO_CFG.free.recipes,
  ego: (id) => { if (isPro()) return false; const E = egoState(); return !E.done[id] && Object.keys(E.done).length >= PRO_CFG.free.ego; },
  plate: () => !isPro() && (state.plateScans || 0) >= PRO_CFG.free.plateScans,
};
const proWrap = (name, test, why) => { const f = actions[name]; actions[name] = (el) => (test(el) ? openPaywall(why) : f(el)); };
proWrap("chessboss", (el) => proLocked.chess(Number(el.dataset.v)), "chess");
proWrap("lienplay", (el) => proLocked.lien(Number(el.dataset.v)), "lien");
proWrap("egoplay", (el) => proLocked.ego(Number(el.dataset.v)), "ego");
proWrap("platescan", () => proLocked.plate(), "plate");
const recipeFlat = actions.recipe;
actions.recipe = (el) => (el.dataset.v !== "" && proLocked.recipe(Number(el.dataset.v)) ? openPaywall("recipe") : recipeFlat(el));
// Chaque scan qui a donné un résultat (gardé ou ignoré) compte dans les 3 essais gratuits.
for (const k of ["platekeep", "platedrop"]) { const f = actions[k]; if (f) actions[k] = (el) => { state.plateScans = (state.plateScans || 0) + 1; f(el); }; }

const proTeaser = (why, title, text) => `<div class="tool-view left"><section class="pro-teaser"><div class="pt-badge">SOUL PRO</div><b>${title}</b><p>${text}</p>
  <button class="btn primary" data-action="proopen">Découvrir Soul Pro</button></section></div>`;
const viewCoachFlat = viewCoach;
viewCoach = function () { return isPro() ? viewCoachFlat() : proTeaser("coach", "Le coach IA", "Il connaît tes quêtes, tes séances et ton humeur, et t'aide à décider de ta prochaine action. Il fait partie de Soul Pro."); };
const viewReportFlat = viewReport;
viewReport = function () { return isPro() ? viewReportFlat() : proTeaser("report", "Le rapport complet", "Tes meilleurs jours, la quête que tu évites, ce qui fait monter ou baisser ta régularité : calculé sur ton téléphone, à partir de tes vraies données. Il fait partie de Soul Pro."); };
const viewCreatorFlat = viewCreator;
viewCreator = function () { return isPro() ? viewCreatorFlat() : `<button class="back-link" data-action="creator" data-v="">${BACK} Profil</button>${proTeaser("hero", "Ton chasseur dessiné par l'IA", "Une illustration manga unique de toi, à partir de ta photo. Elle fait partie de Soul Pro.")}`; };

// Badge « PRO » sur ce qui est réservé, posé après chaque affichage.
const proRenderFlat = window.render;
window.render = function (...a) {
  const r = proRenderFlat.apply(this, a);
  if (!isPro()) {
    const mark = (sel, test) => document.querySelectorAll(sel).forEach((b) => { if (test(b) && !b.querySelector(".pro-pill")) { b.classList.add("pro-lock"); b.insertAdjacentHTML("beforeend", `<span class="pro-pill">PRO</span>`); } });
    const nth = (sel, test) => document.querySelectorAll(sel).forEach((b, i) => { if (test(i) && !b.querySelector(".pro-pill")) { b.classList.add("pro-lock"); b.insertAdjacentHTML("beforeend", `<span class="pro-pill">PRO</span>`); } });
    nth(".ch-ladder .ch-boss", (i) => proLocked.chess(i));
    nth(".li-path .li-node", (i) => proLocked.lien(i + 1));
    mark('.ch-end [data-action="chessboss"]', () => false);
    mark('.rcard[data-action="recipe"]', (b) => b.dataset.v !== "" && proLocked.recipe(Number(b.dataset.v)));
    mark('[data-action="egoplay"]', (b) => proLocked.ego(Number(b.dataset.v)));
  }
  return r;
};
// Réglages : une ligne pour l'offre, et en aperçu un interrupteur pour voir l'appli en version gratuite.
const viewSettingsFlat = viewSettings;
viewSettings = function () {
  if (!PRO_CFG.enabled && !PRO_CFG.preview) return viewSettingsFlat();
  const rows = `<h3 class="set-title">Soul Pro</h3><div class="set-group">
    ${setRow(ico("crown"), "Soul Pro", PRO_CFG.enabled ? (isPro() ? "Actif sur cet appareil" : `${PRO_CFG.prices.year} par an ou ${PRO_CFG.prices.month} par mois`) : "Aperçu de l'offre, pas encore en vente", chevron, 'data-action="proopen"')}
    ${PRO_CFG.enabled ? "" : setRow(ico("eye"), "Voir l'appli en version gratuite", "Aperçu des verrous, rien n'est bloqué pour de vrai", toggle(state.proPreview === "free"), 'data-action="propreview"')}</div>`;
  return viewSettingsFlat().replace('<h3 class="set-title">Aide</h3>', `${rows}<h3 class="set-title">Aide</h3>`);
};
// ---------- Le bon moment : l'offre arrive après une vraie victoire, jamais au premier jour ni en boucle ----------
// Au plus 3 fois, espacées d'au moins 7 jours, à partir du jour 3 : la veille validée ou le niveau 4 atteint.
function proMomentText() {
  const d = Math.min(dayNumber(), CHALLENGE_DAYS);
  return `Jour ${d}. Tu tiens ta parole, le Système l'a vu. Ta progression reste gratuite jusqu'au jour 100. Soul Pro t'ouvre le reste de l'aventure${proPlanInfo("year").trial ? `, avec ${proPlanInfo("year").trial} jours pour essayer sans payer` : ""}.`;
}
function proMoment() {
  if (!state || isPro() || !(PRO_CFG.enabled || ui.proMomentTest) || ui.screen !== "app" || ui.tool || ui.tab !== "quests") return;
  if (document.querySelector(".paywall, .levelup, .se-reward, .modal, .overlay")) return;
  const O = state.proOffer || { n: 0, last: "" }, d = today();
  if (O.n >= 3 || dayNumber() < 3 || (O.last && diffDays(O.last, d) < 7)) return;
  const win = dayValidated(addDays(d, -1)) || levelInfo(totalXp()).lvl >= 4;
  if (!win) return;
  state.proOffer = { n: O.n + 1, last: d }; save();
  openPaywall("moment");
}
const proMomentRender = window.render;
window.render = function (...a) { const r = proMomentRender.apply(this, a); setTimeout(proMoment, 2500); return r; };

setTimeout(proLoad, 1200);
setTimeout(proRefresh, 1500);
document.addEventListener("visibilitychange", () => { if (!document.hidden) proRefresh(); });
