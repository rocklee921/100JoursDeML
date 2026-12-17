// SOUL LEVELING : ce que l'App Store et le RGPD demandent.
// Accord avant tout envoi à l'IA, pratique religieuse gardée sur le téléphone sans accord,
// signaler et bloquer dans la Guilde, « J'ai déjà un compte » dès l'accueil, confidentialité lisible dans l'appli.

// Fenêtre posée hors de #app : elle écoute ses propres boutons ([data-k]) et se ferme sur le fond.
function confSheet(html, on = {}) {
  const el = document.createElement("div");
  el.className = "modal conf-modal";
  el.innerHTML = `<div class="sheet conf-sheet">${html}</div>`;
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (b && on[b.dataset.k]) return on[b.dataset.k](b, el);
    if (e.target === el || (b && b.dataset.k === "close")) { el.remove(); if (on.dismiss) on.dismiss(); }
  });
  document.body.appendChild(el);
  return el;
}

// ---------- Confidentialité : ouverte dans l'appli (dans l'iPhone, un nouvel onglet ne s'ouvre pas) ----------
function openPrivacy() {
  const el = document.createElement("div");
  el.className = "doc-view";
  el.innerHTML = `<header><b>Confidentialité</b><button aria-label="Fermer">✕</button></header><iframe src="privacy.html" title="Politique de confidentialité"></iframe>`;
  el.querySelector("button").addEventListener("click", () => el.remove());
  document.body.appendChild(el);
}
document.addEventListener("click", (e) => {
  const a = e.target.closest && e.target.closest('a[href="privacy.html"]');
  if (a) { e.preventDefault(); e.stopPropagation(); openPrivacy(); }
}, true);

// ---------- Accord avant l'IA : un seul, demandé au premier usage, retirable dans les réglages ----------
const aiOk = () => !!(state && state.aiOk);
const AI_TEXT = `<p class="sub">Le coach, l'Écoute, le scanner d'assiette et le dessin de ton chasseur utilisent <b>OpenAI</b>, une société américaine. Quand tu t'en sers, on lui envoie :</p>
  <ul class="conf-list"><li><b>Coach</b> : tes messages, ton prénom, ton âge, tes objectifs, ce que tu as à faire cette semaine, tes quêtes et tes statistiques.</li><li><b>Écoute</b> : seulement tes messages.</li><li><b>Assiette</b> : la photo du plat.</li><li><b>Chasseur</b> : tes choix de physique, et ton selfie si tu en ajoutes un.</li></ul>
  <p class="sub small">Tes réponses sur la religion et tes quêtes de foi ne sont pas ajoutées. Sans accord, rien ne part et tout le reste de l'appli marche. Tu peux changer d'avis dans les réglages. <a href="privacy.html">Confidentialité</a></p>`;
function aiAccept() { state.aiOk = new Date().toISOString(); save(); }
function askAi(then) {
  if (aiOk()) return then();
  confSheet(`<div class="sys-tag">[SYSTÈME] TON ACCORD</div><h2>Utiliser l'IA ?</h2>${AI_TEXT}
    <div class="ask-row"><button class="btn ghost" data-k="close">Non merci</button><button class="btn primary" data-k="yes">J'accepte</button></div>`,
  { yes: (_b, el) => { el.remove(); aiAccept(); render(); then(); } });
}
actions.aiaccept = () => { aiAccept(); render(); };
const aiCard = (tag, extra = "") => `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ${tag}</div><h2 class="big-title">Avant de commencer</h2>${extra}${AI_TEXT}
  <button class="btn primary" data-action="aiaccept">J'accepte</button></div>`;
const viewCoachConf = viewCoach;
viewCoach = function () { return cloud.user && !aiOk() ? aiCard("COACH IA") : viewCoachConf(); };
const viewListenConf = viewListen;
viewListen = function () {
  return cloud.user && !aiOk() ? aiCard("ÉCOUTE", `<div class="help-line"><b>Tu ne vas pas bien ?</b> Appelle le <a href="tel:3114">3114</a>, gratuit et disponible 24 h/24. En cas de danger immédiat : <a href="tel:112">112</a>.</div>`) : viewListenConf();
};
const scanConf = actions.platescan;
actions.platescan = (el) => (cloud.user ? askAi(() => scanConf(el)) : scanConf(el));
const hgenConf = actions.hgen;
// L'accord redessine l'écran : la case du selfie déjà cochée est remise avant de lancer le dessin.
actions.hgen = (el) => { const box = document.getElementById("h-consent"); ui.consent = !!(box && box.checked); return askAi(() => hgenConf(el)); };
// Dernier verrou : même un appel oublié ailleurs ne part pas sans accord.
if (cloud.api) for (const k of ["coach", "generateHero"]) {
  const f = cloud.api[k];
  if (f) cloud.api[k] = (...a) => (aiOk() ? f.apply(cloud.api, a) : Promise.reject(new Error("Donne d'abord ton accord pour utiliser l'IA.")));
}

// ---------- Foi : donnée sensible, jamais sauvegardée en ligne sans accord explicite ----------
const isFaithId = (id) => /^(f-|pr-)/.test(id);
// Textes libres du joueur (journée, semaine, mois, année) qui parlent de foi : gardés sur le téléphone, comme le reste.
const FAITH_TXT = /pri[eè]re|\bprier\b|mosqu|salat|[ée]glise|\bmesse\b|coran|bible|dhikr|invocation|\bfoi\b|ramadan|je[uû]ne[rs]?\b|allah|\bdieu\b|islam|musulman|chr[ée]tien|catho|\bjuif|juive|synagogue|\bfajr\b|dhuhr|\basr\b|maghrib|\bisha\b|hajj|omra|\bimam\b/i;
const noFaithItems = (L) => (L || []).filter((x) => !FAITH_TXT.test(x.t || ""));
const FAITH_KEYS = ["faith", "faithOther", "faithGoal", "faithGoalOther", "prayerCity"];
const hasFaithData = (s = state) => !!(s && (s.prayerCal || s.faith || s.quests.some((q) => q.stat === "FOI" || isFaithId(q.id)) || (s.answers.focus || []).includes("faith") || (s.answers.faith && s.answers.faith !== "skip")));
// Copie sans la foi : les réponses, les quêtes et la ville partent ; l'XP gagnée reste, sous un nom neutre.
function withoutFaith(src) {
  const ids = {};
  const neutral = (id) => (isFaithId(id) ? ids[id] || (ids[id] = "perso-" + (Object.keys(ids).length + 1)) : id);
  const walk = (v) => {
    if (typeof v === "string") return neutral(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [neutral(k), walk(x)]));
    return v;
  };
  const s = { ...src, quests: src.quests.filter((q) => q.stat !== "FOI" && !isFaithId(q.id)), answers: { ...src.answers } };
  for (const k of ["faith", "prayerCal", "prayerErr"]) delete s[k];
  for (const k of FAITH_KEYS) delete s.answers[k];
  if (Array.isArray(s.answers.focus)) s.answers.focus = s.answers.focus.filter((f) => f !== "faith");
  if (s.plan) s.plan = Object.fromEntries(Object.entries(s.plan).map(([d, P]) => [d, { ...P, items: noFaithItems(P.items) }]));
  if (s.orga) {
    s.orga = { ...s.orga };
    if (s.orga.week) s.orga.week = { ...s.orga.week, tasks: noFaithItems(s.orga.week.tasks) };
    for (const k of ["month", "year"]) if (s.orga[k] && FAITH_TXT.test(JSON.stringify(s.orga[k]))) delete s.orga[k];
  }
  if (s.asked) s.asked = Object.fromEntries(Object.entries(s.asked).filter(([k]) => !FAITH_KEYS.includes(k)));
  if (s.extra) s.extra = s.extra.map((e) => (/^(faith-|dhikr)/.test(e.kind) || e.stat === "FOI" ? { ...e, kind: "perso", stat: "DIS" } : e));
  s.log = Object.fromEntries(Object.entries(s.log || {}).map(([d, day]) => [d, Object.fromEntries(Object.entries(day).map(([id, x]) => [id, x && x.stat === "FOI" ? { ...x, stat: "DIS" } : x]))]));
  return walk(s);
}
const slimConf = slimState;
slimState = function () { const s = slimConf(); return state.faithCloud === true ? s : withoutFaith(s); };
actions.faithcloud = () => {
  state.faithCloud = state.faithCloud !== true; save(); render();
  toast(state.faithCloud ? "Ta foi est incluse dans ta sauvegarde en ligne." : "Ta foi reste sur ce téléphone.");
};
// Question posée une seule fois, quand un compte est connecté et qu'une pratique est renseignée.
function faithAsk() {
  if (!state || !cloud.user || cloud.hold || ui.screen !== "app" || state.faithCloud !== undefined || !hasFaithData()) return;
  if (document.querySelector(".modal, .paywall, .levelup, .se-reward, .overlay, .doc-view")) return;
  const answer = (v) => (_b, el) => { el.remove(); state.faithCloud = v; save(); render(); };
  confSheet(`<div class="sys-tag">[SYSTÈME] DONNÉE SENSIBLE</div><h2>Sauvegarder aussi ta foi en ligne ?</h2>
    <p class="sub">Ta religion, tes quêtes de foi, tes prières cochées et ta ville peuvent être ajoutées à ta sauvegarde, pour les retrouver sur un autre téléphone. Toi seul y as accès avec ton compte.</p>
    <p class="sub small">Si tu refuses, elles restent sur ce téléphone et tout marche pareil. Ce que tu écris toi-même, comme ton journal, est sauvegardé tel quel. Tu peux changer d'avis dans les réglages. <a href="privacy.html">Confidentialité</a></p>
    <div class="ask-row"><button class="btn ghost" data-k="no">Garder ici</button><button class="btn primary" data-k="yes">J'accepte</button></div>`, { yes: answer(true), no: answer(false) });
}
const renderConf = window.render;
window.render = function (...a) { const r = renderConf.apply(this, a); clearTimeout(ui.faithAskTimer); ui.faithAskTimer = setTimeout(faithAsk, 3000); return r; };

// ---------- Guilde : pseudos corrects, signaler, bloquer ----------
// Même liste que public.bad_name() dans supabase/conformite.sql, qui fait foi.
const BAD_PARTS = /connard|connasse|salope(?!tte)|encule|niquetam|niktam|niketam|filsdepute|bougnoul|bamboula|youpin|negresse|sousrace|hitler|pedophil|violeur|fuck|nigger|nigga|whore|bitch|faggot/;
const BAD_WORDS = ["nazi", "pute", "putain", "pd", "fdp", "ntm", "negro", "bite", "batard", "pedo", "isis", "daesh", "porn", "porno"];
function badName(name) {
  const t = String(name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/0/g, "o").replace(/[1!]/g, "i").replace(/3/g, "e").replace(/[4@]/g, "a").replace(/[5$]/g, "s");
  return BAD_PARTS.test(t.replace(/[^a-z]/g, "")) || t.split(/[^a-z]+/).some((w) => BAD_WORDS.includes(w));
}
const myStatsConf = myStats;
myStats = function () { const s = myStatsConf(); return badName(s.display_name) ? { ...s, display_name: (cloud.profile && cloud.profile.username) || "Chasseur" } : s; };

const REPORT_WHY = [["pseudo", "Pseudo ou prénom choquant"], ["avatar", "Image choquante"], ["harcelement", "Harcèlement"], ["autre", "Autre raison"]];
const playerById = (id) => [...cloud.data.friends, ...cloud.data.incoming, ...cloud.data.outgoing, ...cloud.data.board].find((p) => p.id === id);
const confError = (e) => toast(/relation|schema cache|does not exist/i.test(e.message) ? "Service indisponible pour le moment. Réessaie plus tard." : authMsg(e.message));
async function blockPlayer(p) {
  await cloud.api.block(cloud.user.id, p.id);
  const link = [...cloud.data.friends, ...cloud.data.incoming, ...cloud.data.outgoing].find((x) => x.id === p.id);
  if (link) await cloud.api.remove(link.link).catch(() => {}); // le serveur retire déjà le lien
  toast(`@${esc(p.username)} est bloqué.`);
  guildLoad();
}
function playerMenu(p) {
  const who = `<div class="conf-who">${avatarDot(p, 44)}<div><b>${esc(p.display_name || p.username)}</b><small>@${esc(p.username)}</small></div></div>`;
  const friend = cloud.data.friends.find((x) => x.id === p.id);
  const el = confSheet(`${who}<div class="set-group">
      <button class="set-row" data-k="report"><span class="set-txt"><b>Signaler</b><small>On vérifie son profil. Il ne saura pas que c'est toi.</small></span></button>
      <button class="set-row danger" data-k="block"><span class="set-txt"><b>Bloquer</b><small>Vous ne vous voyez plus dans la Guilde et il ne peut plus t'ajouter.</small></span></button>
      ${friend ? `<button class="set-row" data-k="unfriend"><span class="set-txt"><b>Retirer de mes amis</b></span></button>` : ""}</div>
      <button class="btn ghost" data-k="close">Fermer</button>`, {
    report: () => {
      el.querySelector(".sheet").innerHTML = `${who}<h2>Pourquoi ?</h2><div class="miss-why">${REPORT_WHY.map(([k, n]) => `<button class="btn ghost" data-k="why" data-v="${k}">${n}</button>`).join("")}</div><button class="btn ghost" data-k="close">Annuler</button>`;
    },
    why: async (b) => {
      el.querySelectorAll("button").forEach((x) => { x.disabled = true; });
      try {
        await cloud.api.report({ reporter: cloud.user.id, reported: p.id, reason: b.dataset.v, username: p.username, display_name: p.display_name || "", avatar: /^https:/.test(p.avatar || "") ? p.avatar : null });
        el.querySelector(".sheet").innerHTML = `<div class="sys-tag">[SYSTÈME] SIGNALEMENT REÇU</div><h2>Merci, on va vérifier.</h2><p class="sub">Tu peux aussi bloquer @${esc(p.username)} tout de suite.</p>
          <div class="ask-row"><button class="btn ghost" data-k="close">Non, c'est bon</button><button class="btn primary" data-k="block">Bloquer</button></div>`;
      } catch (e) { el.remove(); confError(e); }
    },
    block: async () => { el.remove(); try { await blockPlayer(p); } catch (e) { confError(e); } },
    unfriend: async () => { el.remove(); try { await cloud.api.remove(friend.link); toast("Retiré de tes amis."); guildLoad(); } catch (e) { confError(e); } },
  });
}
actions.playermenu = (el) => { const p = playerById(el.dataset.v); if (p) playerMenu(p); };
actions.blockedlist = async () => {
  let list;
  try { const ids = await cloud.api.blocked(cloud.user.id); list = await cloud.api.profiles(ids); } catch (e) { return confError(e); }
  const el = confSheet(`<div class="sys-tag">[SYSTÈME] JOUEURS BLOQUÉS</div>${list.length ? list.map((p) => `<div class="g-req">${avatarDot(p, 34)}<b>@${esc(p.username)}</b><button class="btn small" data-k="un" data-v="${esc(p.id)}">Débloquer</button></div>`).join("") : `<p class="sub">Tu n'as bloqué personne.</p>`}
    <button class="btn ghost" data-k="close">Fermer</button>`, {
    un: async (b) => { try { await cloud.api.unblock(cloud.user.id, b.dataset.v); el.remove(); toast("Joueur débloqué."); guildLoad(); } catch (e) { confError(e); } },
  });
};

// ---------- « J'ai déjà un compte » : se connecter avant l'inscription ----------
function viewLogin() {
  return `<section class="screen login"><button class="back-link" data-action="loginback">${BACK} Retour</button>
    <div class="sys-tag">[SYSTÈME] CONNEXION</div><h1 class="page-title">Reprends ta progression.</h1>
    <p class="sub">Connecte-toi avec ton compte Guilde : le Système récupère ta partie sauvegardée.</p>
    <form class="auth frame" id="auth-form">
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Mot de passe<input name="password" type="password" autocomplete="current-password" minlength="6" required></label>
      ${ui.authError ? `<p class="auth-err">${esc(ui.authError)}</p>` : ""}
      <button class="btn primary" type="submit" ${ui.authBusy ? "disabled" : ""}>${ui.authBusy ? "Un instant…" : "Me connecter"}</button>
    </form></section>`;
}
actions.loginopen = () => { ui.authMode = "login"; ui.authError = ui.authInfo = ""; ui.screen = "login"; render(); };
actions.loginback = () => { ui.authError = ""; ui.screen = "welcome"; render(); };

// ---------- Réglages ----------
actions.aitoggle = () => { if (aiOk()) { state.aiOk = null; save(); render(); toast("Accord retiré. Plus rien n'est envoyé à l'IA."); } else askAi(() => {}); };
const settingsConf = viewSettings;
viewSettings = function () {
  const rows = setRow(ico("chat"), "Utiliser l'IA", "Coach, Écoute, scanner d'assiette et chasseur, avec OpenAI", toggle(aiOk()), 'data-action="aitoggle"')
    + (cloud.user && hasFaithData() ? setRow(ico("light"), "Sauvegarder ma foi en ligne", "Religion, quêtes de foi, prières et ville", toggle(state.faithCloud === true), 'data-action="faithcloud"') : "")
    + (cloud.user ? setRow(ico("people"), "Joueurs bloqués", "Les voir et les débloquer", chevron, 'data-action="blockedlist"') : "");
  return settingsConf().replace('<a class="set-row" href="privacy.html"', `${rows}<a class="set-row" href="privacy.html"`);
};
