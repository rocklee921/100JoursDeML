// SOUL LEVELING : le Cercle (couple, famille, frères et sœurs, amis) et les Guildes.
// Toutes les données passent par les fonctions sl_* de supabase/cercle.sql, qui vérifient les droits.
"use strict";

const rpc = (fn, args) => cloud.api.rpc(fn, args);
const social = () => cloud.social || { received: [], sent: [], guilds: [], kinds: {}, prefs: null };
const pluriel = (n, w) => `${n} ${w}${n > 1 ? "s" : ""}`;
const val = (root, id) => ((root.querySelector("#" + id) || {}).value || "").trim();
const formError = (el, e) => { const b = el.querySelector(".form-err"); const m = /schema cache|does not exist|function/i.test(e.message) ? "Service indisponible pour le moment. Réessaie plus tard." : authMsg(e.message); if (b) { b.textContent = m; b.hidden = false; } else toast(esc(m)); };
// Un envoi à la fois : les boutons de la fenêtre se bloquent pendant la requête.
async function sending(el, fn) {
  const bs = [...el.querySelectorAll("button")]; bs.forEach((b) => { b.disabled = true; });
  try { await fn(); } catch (e) { formError(el, e); } finally { bs.forEach((b) => { b.disabled = false; }); }
}
const ERR = `<p class="auth-err form-err" hidden></p>`;

// ---------- Chargement ----------
async function socialLoad() {
  if (!cloud.user || !cloud.profile || !cloud.api.rpc) return;
  const who = cloud.user.id;
  try {
    const s = await rpc("sl_social");
    if (!cloud.user || cloud.user.id !== who) return;
    cloud.social = { received: [], sent: [], guilds: [], kinds: {}, prefs: null, ...(s || {}) }; cloud.socialOff = false;
  } catch (e) { cloud.socialOff = true; console.warn("Cercle indisponible :", e.message); }
  cloud.socialAt = Date.now();
}
async function openGuildLoad() {
  if (!ui.guildOpen) return;
  const id = ui.guildOpen;
  try { const g = await rpc("sl_guild", { p_guild: id }); if (ui.guildOpen === id) cloud.guild = g; }
  catch (e) { ui.guildOpen = cloud.guild = null; toast(esc(authMsg(e.message))); }
}
const guildLoadBase = guildLoad;
guildLoad = async function () {
  await Promise.all([guildLoadBase(), socialLoad(), openGuildLoad()]);
  if (ui.screen === "app" && (ui.tab === "guild" || ui.tab === "quests")) render();
};
const afterLoginCercle = cloudAfterLogin;
cloudAfterLogin = async function (u) { cloud.social = cloud.guild = null; ui.guildOpen = null; await afterLoginCercle(u); if (cloud.profile) socialLoad().then(() => { if (ui.screen === "app") render(); }); };
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && cloud.user && Date.now() - (cloud.socialAt || 0) > 60000) socialLoad().then(() => { if (ui.screen === "app" && !document.querySelector(".modal") && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName)) render(); });
});
const logoutCercle = actions.logout;
actions.logout = async () => { cloud.social = cloud.guild = null; ui.guildOpen = null; await logoutCercle(); };

// ---------- Onglet Guilde : Cercle, Guildes, Classement ----------
const viewGuildBase = viewGuild;
viewGuild = function () {
  if (!cloud.enabled || !cloud.user || !cloud.profile) return viewGuildBase();
  if (ui.guildOpen) return viewGuildRoom();
  const t = ui.gtab || "circle", s = social(), dot = (n) => (n ? `<i class="g-dot">${n}</i>` : "");
  const tabs = [["circle", "Cercle", s.received.filter((w) => w.status === "pending").length + cloud.data.incoming.length], ["guilds", "Guildes", s.guilds.reduce((n, g) => n + g.asks, 0)], ["rank", "Classement", 0]];
  return `${hud()}<h1 class="page-title">${t === "circle" ? "Ton Cercle" : t === "guilds" ? "Guildes" : "Classement"}</h1>
    <div class="seg wide g-tabs">${tabs.map(([k, n, c]) => `<button class="${t === k ? "on" : ""}" data-action="gtab" data-v="${k}">${n}${dot(c)}</button>`).join("")}</div>
    ${t === "rank" ? guildBoard() : cloud.socialOff ? `${t === "circle" ? guildPeople() : ""}<p class="auth-err">Le Cercle est indisponible pour le moment. Réessaie plus tard.</p>` : t === "guilds" ? viewGuilds() : viewCircle()}
    ${t === "circle" ? guildFoot() : ""}`;
};
actions.gtab = (el) => { ui.gtab = el.dataset.v; render(); if (!cloud.social) guildLoad(); };

// ---------- Cercle ----------
const kindOf = (id) => social().kinds[id] || "ami";
const SENT = { pending: "attend sa réponse", active: "accepté", done: "réussi", declined: "pas cette fois", ended: "terminé" };
function viewCircle() {
  const s = social(), F = cloud.data.friends, wait = s.received.filter((w) => w.status === "pending");
  return `${guildPeople()}
    ${wait.map(wishCard).join("")}
    <h3 class="set-title">Tes proches</h3>
    ${F.length ? `<div class="ce-list">${F.map((p) => `<article class="ce-row"><div class="ce-top">${avatarDot(p, 42)}<div class="g-who"><b>${esc(p.display_name || p.username)}</b><button class="ce-kind" data-action="cekind" data-v="${esc(p.id)}">${KINDS[kindOf(p.id)][0]} ›</button></div>
        <button class="g-more" data-action="playermenu" data-v="${esc(p.id)}" aria-label="Signaler ou bloquer @${esc(p.username)}">⋯</button></div>
      <div class="ce-btns"><button class="btn ghost" data-action="cewish" data-v="${esc(p.id)}">${ico("light")} Souhait</button><button class="btn ghost" data-action="cegift" data-v="${esc(p.id)}">${ico("gem")} Goûts et cadeaux</button></div></article>`).join("")}</div>`
      : `<p class="sub">Ajoute ton ou ta partenaire, ta famille, tes frères et sœurs ou tes amis avec leur pseudo. Vous pourrez vous envoyer des souhaits et partager vos goûts.</p>`}
    ${s.sent.length ? `<h3 class="set-title">Tes souhaits envoyés</h3><div class="set-group">${s.sent.map((w) => `<div class="set-row"><span class="set-ico">${ico((WISHES[w.theme] || WISHES.autre).ico)}</span><span class="set-txt"><b>${esc((WISHES[w.theme] || WISHES.autre).n)}</b><small>Pour ${esc(w.name)} · ${SENT[w.status] || ""}${w.steps != null ? ` · ${w.steps}/7` : ""}</small></span>${w.status === "pending" ? `<button class="link" data-action="cecancel" data-v="${w.id}">Annuler</button>` : ""}</div>`).join("")}</div>` : ""}
    <h3 class="set-title">Toi</h3><div class="set-group">${setRow(ico("gem"), "Mes goûts et mes envies", tastesLine(), chevron, 'data-action="cetastes"')}</div>`;
}
function tastesLine() {
  const p = social().prefs;
  if (!p) return "Aide tes proches à te faire plaisir";
  return { none: "Visibles par toi seul", close: "Visibles par tes proches", friends: "Visibles par tous tes amis" }[p.share_tastes];
}
actions.cecancel = async (el) => { try { await rpc("sl_wish_answer", { p_id: Number(el.dataset.v), p_do: "cancel" }); toast("Souhait annulé."); } catch (e) { toast(esc(authMsg(e.message))); } guildLoad(); };

const friendOf = (id) => cloud.data.friends.find((p) => p.id === id);
const whoHead = (p) => `<div class="conf-who">${avatarDot(p, 44)}<div><b>${esc(p.display_name || p.username)}</b><small>@${esc(p.username)}</small></div></div>`;
actions.cekind = (b) => {
  const p = friendOf(b.dataset.v); if (!p) return;
  confSheet(`${whoHead(p)}<h2>Qui est-ce pour toi ?</h2><p class="sub">Toi seul vois ce choix. Couple, famille, frères et sœurs comptent comme tes proches.</p>
    <div class="miss-why">${Object.entries(KINDS).map(([k, [n]]) => `<button class="btn ghost ${kindOf(p.id) === k ? "on" : ""}" data-k="set" data-v="${k}">${n}</button>`).join("")}</div>${ERR}<button class="btn ghost" data-k="close">Fermer</button>`, {
    set: (x, el) => sending(el, async () => { await rpc("sl_kind", { p_member: p.id, p_kind: x.dataset.v }); el.remove(); await guildLoad(); }),
  });
};

// ---------- Envoyer un souhait ----------
actions.cewish = (b) => {
  const p = friendOf(b.dataset.v); if (!p) return;
  const kind = kindOf(p.id), name = esc(p.display_name || p.username);
  const list = Object.entries(WISHES).filter(([, w]) => !w.only || w.only === kind);
  let theme = "", touched = false;
  const pick = (el, k) => { theme = k; el.querySelectorAll("[data-k=theme]").forEach((x) => x.classList.toggle("on", x.dataset.v === k)); };
  const el = confSheet(`<div class="sys-tag">[SYSTÈME] SOUHAIT</div><h2>Qu'aimerais-tu vivre avec ${name} ?</h2>
    <p class="sub">Le Système lui transmet ton souhait, signé de ton nom. Si ${name} accepte, il le change en 7 petites quêtes bonus. Un refus est toujours permis.</p>
    <label class="art-note"><textarea id="ceNote" rows="2" maxlength="140" placeholder="Ex : j'aimerais qu'on mange ensemble sans téléphone"></textarea></label>
    <p class="sub small">Parle de ce que tu aimerais, pas d'un défaut. Facultatif, 140 caractères.</p>
    <h3 class="set-title">Le thème</h3><div class="ce-chips">${list.map(([k, w]) => `<button class="chip-s" data-k="theme" data-v="${k}">${w.n}</button>`).join("")}</div>
    ${ERR}<div class="ask-row"><button class="btn ghost" data-k="close">Annuler</button><button class="btn primary" data-k="send">Envoyer</button></div>`, {
    theme: (x) => { touched = true; pick(el, x.dataset.v); },
    send: () => {
      const note = val(el, "ceNote");
      if (!theme && note) pick(el, "autre");
      if (!theme) return formError(el, new Error("Choisis un thème."));
      sending(el, async () => { await rpc("sl_wish", { p_to: p.id, p_theme: theme, p_note: note }); el.remove(); vibrate(20); toast(`${ico("light")} Souhait transmis à ${name}`); if (typeof track === "function") track("wish_sent"); await guildLoad(); });
    },
  });
  el.querySelector("#ceNote").addEventListener("input", (e) => { const g = guessWish(e.target.value); if (!touched && g && list.some(([k]) => k === g)) pick(el, g); });
};

// ---------- Recevoir un souhait ----------
const wishOf = (id) => social().received.find((w) => w.id === Number(id));
const wishCard = (w) => `<button class="bilan-card" data-action="ceopen" data-v="${w.id}"><span><small>SOUHAIT REÇU</small><b>${esc(w.name)} t'a confié un souhait</b><em>Touche pour le lire. Tu es libre de refuser.</em></span>${ico("light")}</button>`;
function wishSheet(w) {
  const T = WISHES[w.theme] || WISHES.autre;
  confSheet(`<div class="sys-tag">[SYSTÈME] SOUHAIT REÇU</div><h2>${esc(w.name)} aimerait ${T.line}.</h2>
    ${w.note ? `<blockquote class="ce-note">« ${esc(w.note)} »</blockquote>` : ""}
    <p class="sub">Si tu acceptes, le Système te propose une petite quête bonus par jour, 7 fois. Par exemple :</p>
    <ul class="conf-list">${T.q.slice(0, 3).map((q) => `<li>${q}</li>`).join("")}</ul>
    <label class="ce-check"><input type="checkbox" id="ceShare"> <span>Montrer mon avancée à ${esc(w.name)} (0 à 7, rien d'autre)</span></label>
    <p class="sub small">Rien ne t'oblige : tu peux refuser, ou arrêter quand tu veux. ${esc(w.name)} verra seulement « pas cette fois » ou « terminé ».</p>
    ${ERR}<div class="ask-row"><button class="btn ghost" data-k="no">Pas cette fois</button><button class="btn primary" data-k="yes">J'accepte</button></div>
    <button class="link hq-side ce-report" data-k="report">Signaler ce message</button>`, {
    yes: (_b, el) => sending(el, async () => { await rpc("sl_wish_answer", { p_id: w.id, p_do: "accept", p_share: el.querySelector("#ceShare").checked }); el.remove(); play("levelup"); toast(`${ico("light")} Ta première quête bonus est dans Quêtes`); await guildLoad(); }),
    no: (_b, el) => sending(el, async () => { await rpc("sl_wish_answer", { p_id: w.id, p_do: "decline" }); el.remove(); toast("C'est noté, en douceur."); await guildLoad(); }),
    report: (_b, el) => sending(el, async () => { await rpc("sl_report", { p_wish: w.id, p_guild: null }); await rpc("sl_wish_answer", { p_id: w.id, p_do: "decline" }); el.remove(); toast("Message signalé et refusé. Tu peux aussi bloquer la personne avec ⋯."); await guildLoad(); }),
  });
}
actions.ceopen = (el) => { const w = wishOf(el.dataset.v); if (w) wishSheet(w); };

// ---------- Quêtes bonus sur l'accueil ----------
const wishQuest = (w) => (WISHES[w.theme] || WISHES.autre).q[Math.min(6, w.last_day === today() ? w.steps - 1 : w.steps)];
function circleQuests() {
  const L = cloud.user ? social().received : [], act = L.filter((w) => w.status === "active"), wait = L.filter((w) => w.status === "pending");
  const bd = cloud.user ? Object.entries(state.bdays || {}).filter(([, b]) => { const n = bdayIn(b.d); return n !== null && n <= 7; }) : [];
  if (!act.length && !wait.length && !bd.length) return "";
  return `<section class="ce-home">${wait.map(wishCard).join("")}${bd.map(([id, b]) => `<button class="bilan-card" data-action="cegift" data-v="${esc(id)}"><span><small>ANNIVERSAIRE</small><b>${esc(b.n)}</b><em>${bdayText(b.d)}. Voir les idées cadeaux.</em></span>${ico("gem")}</button>`).join("")}${act.length ? `<div class="hq-sec"><span>POUR TON CERCLE · BONUS</span></div>
    ${act.map((w) => { const ok = w.last_day === today(); return `<div class="hq-row ${ok ? "done" : ""}"><button class="hq-check" data-action="cestep" data-v="${w.id}" aria-label="Valider ${esc(wishQuest(w))}" ${ok ? "disabled" : ""}>${ok ? ico("check") : ""}</button>
      <button class="hq-title" data-action="cemenu" data-v="${w.id}">${wishQuest(w)}<small class="ce-for">Pour ${esc(w.name)} · ${w.steps}/7</small></button></div>`; }).join("")}` : ""}</section>`;
}
const viewQuestsCercle = viewQuests;
viewQuests = function () {
  const html = viewQuestsCercle(), c = circleQuests();
  if (!c || !html.includes('<div class="hq-sec">')) return html;
  // Juste avant « Ta journée » : après la mission du moment, jamais à sa place.
  return html.replace('<div class="hq-sec">', () => `${c}<div class="hq-sec">`);
};
actions.cestep = async (el) => {
  const w = wishOf(el.dataset.v); if (!w || w.last_day === today()) return;
  el.disabled = true;
  try {
    const n = await rpc("sl_wish_step", { p_id: w.id, p_day: today() });
    w.steps = n; w.last_day = today(); vibrate(20);
    awardExtra("wish", 15, "SOC", 2);
    if (n >= 7) { w.status = "done"; awardExtra("wish-done", 60, "SOC", 2); seReward("SOUHAIT ACCOMPLI", `Tu as fait ce pas pour ${w.name}.`, ["<b>7 quêtes sur 7</b> · +60 XP de Lien"]); }
    render();
  } catch (e) { toast(esc(authMsg(e.message))); guildLoad(); }
};
actions.cemenu = (b) => {
  const w = wishOf(b.dataset.v); if (!w) return;
  confSheet(`<div class="sys-tag">[SYSTÈME] POUR ${esc(w.name).toUpperCase()}</div><h2>${wishQuest(w)}</h2>${w.note ? `<blockquote class="ce-note">« ${esc(w.note)} »</blockquote>` : ""}
    <p class="sub">${w.steps} quête${w.steps > 1 ? "s" : ""} sur 7. À ton rythme : un jour manqué ne fait rien perdre.</p>
    <div class="set-group"><button class="set-row" data-k="share"><span class="set-txt"><b>Montrer mon avancée à ${esc(w.name)}</b></span>${toggle(w.share)}</button>
    <button class="set-row danger" data-k="stop"><span class="set-txt"><b>Arrêter ces quêtes</b><small>${esc(w.name)} verra seulement « terminé ».</small></span></button></div>${ERR}<button class="btn ghost" data-k="close">Fermer</button>`, {
    share: (_b, el) => sending(el, async () => { await rpc("sl_wish_answer", { p_id: w.id, p_do: "share", p_share: !w.share }); el.remove(); await guildLoad(); }),
    stop: (_b, el) => sending(el, async () => { await rpc("sl_wish_answer", { p_id: w.id, p_do: "stop" }); el.remove(); toast("Quêtes arrêtées."); await guildLoad(); }),
  });
};

// ---------- Goûts et cadeaux ----------
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const TASTE_TEXT = [["love", "J'aimerais recevoir", "Un livre de cuisine, une sortie au cinéma…", 300], ["treats", "Mes petits plaisirs", "Chocolat noir, thé, bougies…", 120], ["colors", "Mes couleurs et mon style", "Noir, vert, plutôt simple", 80], ["sizes", "Mes tailles", "Haut M, pointure 42", 60], ["avoid", "À éviter", "Parfum, bijoux, allergies…", 120]];
const seg = (id, list, cur) => `<div class="ce-chips" data-seg="${id}">${list.map(([k, n]) => `<button class="chip-s ${cur === k ? "on" : ""}" data-k="seg" data-v="${k}">${n}</button>`).join("")}</div>`;
const segVal = (el, id) => (el.querySelector(`[data-seg="${id}"] .on`) || { dataset: {} }).dataset.v;
const segPick = (b) => { b.parentElement.querySelectorAll(".chip-s").forEach((x) => x.classList.toggle("on", x === b)); };
actions.cetastes = () => {
  const p = social().prefs || { tastes: {}, share_tastes: "close", wishes_from: "friends" }, t = p.tastes || {}, [bd, bm] = (t.bday || "-").split("-");
  confSheet(`<div class="sys-tag">[SYSTÈME] TES GOÛTS</div><h2>Aide tes proches à te faire plaisir.</h2>
    <h3 class="set-title">Ce que j'aime</h3><div class="ce-chips">${Object.entries(HOBBIES).map(([k, [n]]) => `<button class="chip-s ${(t.hobbies || []).includes(k) ? "on" : ""}" data-k="hob" data-v="${k}">${n}</button>`).join("")}</div>
    ${TASTE_TEXT.map(([k, n, ph, max]) => `<label class="art-note"><span class="sub small">${n}</span><textarea id="ta-${k}" rows="${k === "love" ? 2 : 1}" maxlength="${max}" placeholder="${ph}">${esc(t[k] || "")}</textarea></label>`).join("")}
    <p class="sub small">Mon anniversaire (sans l'année)</p><div class="ce-two"><select id="ta-d" class="ce-in" aria-label="Jour"><option value="">Jour</option>${Array.from({ length: 31 }, (_, k) => `<option ${Number(bd) === k + 1 ? "selected" : ""}>${k + 1}</option>`).join("")}</select>
      <select id="ta-m" class="ce-in" aria-label="Mois"><option value="">Mois</option>${MONTHS.map((m, k) => `<option value="${k + 1}" ${Number(bm) === k + 1 ? "selected" : ""}>${m}</option>`).join("")}</select></div>
    <h3 class="set-title">Qui voit mes goûts ?</h3>${seg("share", [["none", "Moi seul"], ["close", "Mes proches"], ["friends", "Tous mes amis"]], p.share_tastes)}
    <h3 class="set-title">Qui peut m'envoyer un souhait ?</h3>${seg("wish", [["none", "Personne"], ["close", "Mes proches"], ["friends", "Tous mes amis"]], p.wishes_from)}
    <p class="sub small">Tes proches sont les amis que tu as notés en couple, famille, frère ou sœur. N'écris rien ici que tu veux garder pour toi.</p>
    ${ERR}<div class="ask-row"><button class="btn ghost" data-k="close">Annuler</button><button class="btn primary" data-k="save">Enregistrer</button></div>`, {
    hob: (b) => b.classList.toggle("on"), seg: segPick,
    save: (_b, el) => {
      const d = val(el, "ta-d"), m = val(el, "ta-m"), T = { hobbies: [...el.querySelectorAll("[data-k=hob].on")].map((b) => b.dataset.v) };
      for (const [k, , , max] of TASTE_TEXT) { const v = val(el, "ta-" + k).slice(0, max); if (v) T[k] = v; }
      if (d && m) T.bday = `${d}-${m}`;
      sending(el, async () => { await rpc("sl_prefs", { p_tastes: T, p_share: segVal(el, "share"), p_wishes: segVal(el, "wish") }); el.remove(); toast(`${ico("gem")} Goûts enregistrés`); await guildLoad(); });
    },
  });
};
// Jours avant le prochain anniversaire « jour-mois ».
function bdayIn(b) {
  const [d, m] = String(b || "").split("-").map(Number); if (!d || !m) return null;
  const t = parseYmd(today()); let x = new Date(t.getFullYear(), m - 1, d); if (x < t) x = new Date(t.getFullYear() + 1, m - 1, d);
  return Math.round((x - t) / 864e5);
}
const bdayText = (b) => { const n = bdayIn(b), [d, m] = b.split("-"); return `${d} ${MONTHS[m - 1]} · ${n === 0 ? "c'est aujourd'hui" : n === 1 ? "demain" : `dans ${n} jours`}`; };
function giftIdeas(t, max) {
  const L = [...(t.hobbies || []).flatMap((k) => (HOBBIES[k] ? HOBBIES[k][1] : [])), ...ANY_GIFTS];
  return L.filter(([, b]) => max === undefined || b === max).sort((a, b) => a[1] - b[1]);
}
const budget = (b) => (b ? (b === 100 ? "50 € et plus" : `moins de ${b} €`) : "gratuit");
actions.cegift = async (btn) => {
  if (!friendOf(btn.dataset.v)) await cloudRefresh(ui.board || "friends"); // depuis l'accueil, les amis ne sont pas encore chargés
  const p = friendOf(btn.dataset.v);
  if (!p) { if (cloud.status !== "error") { delete (state.bdays || {})[btn.dataset.v]; save(); render(); } return; }
  let t = null;
  try { t = await rpc("sl_tastes", { p_member: p.id }); } catch (e) { return toast(esc(authMsg(e.message))); }
  const name = p.display_name || p.username;
  state.bdays = state.bdays || {}; state.giftNotes = state.giftNotes || {};
  // Anniversaire retenu pour le rappel, oublié dès que l'ami ne partage plus ses goûts.
  if (t && bdayIn(t.bday) !== null) state.bdays[p.id] = { d: t.bday, n: name }; else delete state.bdays[p.id];
  save(); bdayRemind();
  const ideas = (max) => giftIdeas(t || {}, max).slice(0, 8).map(([n, b]) => `<li>${n} <small>${budget(b)}</small></li>`).join("");
  const el = confSheet(`${whoHead(p)}
    ${t ? `${t.bday ? `<div class="goal-pin">${ico("gem")}<span><small>ANNIVERSAIRE</small>${bdayText(t.bday)}</span></div>` : ""}
      ${(t.hobbies || []).length ? `<p class="ce-tags">${t.hobbies.filter((k) => HOBBIES[k]).map((k) => `<span class="pill-s up">${HOBBIES[k][0]}</span>`).join("")}</p>` : ""}
      ${TASTE_TEXT.filter(([k]) => t[k]).map(([k, n]) => `<p class="ce-taste"><small>${n.replace(/^(J'aimerais|Mes|À)/, (x) => ({ "J'aimerais": "Aimerait", Mes: "Ses" }[x] || x))}</small>${esc(t[k])}</p>`).join("")}`
      : `<p class="sub">${esc(name)} ne partage pas encore ses goûts avec toi. Voici des idées qui plaisent souvent.</p>`}
    <h3 class="set-title">Idées du Système</h3>${seg("budget", [["", "Toutes"], ["0", "Gratuit"], ["20", "- 20 €"], ["50", "- 50 €"], ["100", "50 € et +"]], "")}<ul class="conf-list" id="ceIdeas">${ideas()}</ul>
    <label class="art-note"><span class="sub small">Mes idées pour ${esc(name)} (toi seul les vois)</span><textarea id="ceGift" rows="2" maxlength="300" placeholder="Une idée entendue dans une conversation…">${esc(state.giftNotes[p.id] || "")}</textarea></label>
    <button class="btn primary" data-k="close">Fermer</button>`, { seg: (b) => { segPick(b); el.querySelector("#ceIdeas").innerHTML = ideas(b.dataset.v === "" ? undefined : Number(b.dataset.v)); } });
  el.querySelector("#ceGift").addEventListener("input", (e) => { const v = e.target.value.trim(); if (v) state.giftNotes[p.id] = v; else delete state.giftNotes[p.id]; save(); });
};
// Rappel sur le téléphone, 7 jours avant, si les rappels sont activés.
const BDAY_IDS = Array.from({ length: 10 }, (_, k) => 380 + k);
async function bdayRemind() {
  const N = plugin("LocalNotifications"); if (!N || !state) return;
  await N.cancel({ notifications: BDAY_IDS.map((id) => ({ id })) }).catch(() => {});
  if (!state.reminders || !state.reminders.on) return;
  const L = Object.values(state.bdays || {}).map((b) => [b, bdayIn(b.d)]).filter(([, n]) => n !== null && n >= 7).sort((a, b) => a[1] - b[1]).slice(0, 10);
  const notifications = L.map(([b, n], k) => { const at = parseYmd(addDays(today(), n - 7)); at.setHours(10, 0, 0, 0); return { id: BDAY_IDS[k], title: "[SYSTÈME] Anniversaire dans 7 jours", body: `Celui de ${b.n} approche. Le Système a des idées cadeaux.`, sound: "default", schedule: { at, allowWhileIdle: true } }; }).filter((x) => x.schedule.at > new Date());
  if (notifications.length) await N.schedule({ notifications }).catch(() => {});
}
const remindersCercle = scheduleReminders;
scheduleReminders = async function (...a) { const r = await remindersCercle.apply(this, a); await bdayRemind(); return r; };

// ---------- Liste des guildes ----------
const gIcon = (g, big = "") => `<span class="gu-ico ${big}">${ico(EMBLEMS.includes(g.emblem) ? g.emblem : "shield")}</span>`;
function viewGuilds() {
  const G = social().guilds;
  return `<p class="sub">Un petit groupe pour avancer ensemble : défis communs, rendez-vous et exploits de chacun.</p>
    ${G.map((g) => `<button class="gu-card" data-action="gopen" data-v="${esc(g.id)}" ${g.status === "pending" ? "disabled" : ""}>${gIcon(g)}<span class="set-txt"><b>${esc(g.name)}</b><small>${g.status === "pending" ? "Demande envoyée, en attente du chef" : `${g.open ? "Publique" : "Privée"} · ${pluriel(g.members, "membre")}${g.live ? ` · ${g.live} défi${g.live > 1 ? "s" : ""}` : ""}`}</small></span>${g.asks ? `<i class="g-dot">${g.asks}</i>` : ""}${g.status === "pending" ? "" : chevron}</button>${g.status === "pending" ? `<button class="link" data-action="gleave" data-v="${esc(g.id)}">Annuler ma demande</button>` : ""}`).join("")}
    <div class="ce-btns"><button class="btn primary" data-action="gedit">${ico("plus")} Créer</button><button class="btn ghost" data-action="gcode">${ico("lock")} J'ai un code</button></div>
    <button class="btn ghost" data-action="gfind">${ico("compass")} Trouver une guilde publique</button>`;
}
actions.gopen = async (el) => { ui.guildOpen = el.dataset.v; cloud.guild = null; render(); await openGuildLoad(); render(); };
actions.gback = () => { ui.guildOpen = cloud.guild = null; render(); guildLoad(); };
actions.gleave = async (el) => { try { await rpc("sl_guild_leave", { p_guild: el.dataset.v }); } catch (e) { toast(esc(authMsg(e.message))); } guildLoad(); };

// Créer ou modifier.
function guildForm(g) {
  const cur = g || { name: "", motto: "", emblem: "shield", open: false };
  confSheet(`<div class="sys-tag">[SYSTÈME] ${g ? "MODIFIER LA GUILDE" : "NOUVELLE GUILDE"}</div><h2>${g ? esc(g.name) : "Fonde ta guilde."}</h2>
    <label class="art-note"><span class="sub small">Nom</span><input class="ce-in" id="guName" maxlength="24" placeholder="Les Veilleurs" value="${esc(cur.name)}"></label>
    <label class="art-note"><span class="sub small">Devise (facultatif)</span><input class="ce-in" id="guMotto" maxlength="80" placeholder="Un pas chaque jour" value="${esc(cur.motto)}"></label>
    <h3 class="set-title">Emblème</h3><div class="ce-chips" data-seg="emblem">${EMBLEMS.map((k) => `<button class="gu-ico ${cur.emblem === k ? "on" : ""}" data-k="emb" data-v="${k}" aria-label="Emblème ${k}">${ico(k)}</button>`).join("")}</div>
    <h3 class="set-title">Qui peut entrer ?</h3>${seg("open", [["0", "Privée"], ["1", "Publique"]], cur.open ? "1" : "0")}
    <p class="sub small">Privée : il faut ton code, et tu acceptes chaque demande. Publique : tout joueur peut la trouver et entrer directement.</p>
    ${ERR}<div class="ask-row"><button class="btn ghost" data-k="close">Annuler</button><button class="btn primary" data-k="save">${g ? "Enregistrer" : "Créer"}</button></div>`, {
    seg: segPick, emb: (b) => b.parentElement.querySelectorAll(".gu-ico").forEach((x) => x.classList.toggle("on", x === b)),
    save: (_b, el) => sending(el, async () => {
      const id = await rpc("sl_guild_save", { p_id: g ? g.id : null, p_name: val(el, "guName"), p_motto: val(el, "guMotto"), p_emblem: segVal(el, "emblem"), p_open: segVal(el, "open") === "1" });
      el.remove(); if (!g) { ui.guildOpen = id; toast(`${ico("shield")} Guilde créée. Invite tes proches avec le code.`); if (typeof track === "function") track("guild_new"); }
      await guildLoad();
    }),
  });
}
actions.gedit = (el) => guildForm(el.dataset.v ? cloud.guild : null);
async function joinGuild(el, args) {
  const st = await rpc("sl_guild_join", { p_id: null, p_code: null, ...args });
  el.remove(); toast(st === "active" ? `${ico("shield")} Tu as rejoint la guilde` : "Demande envoyée au chef de guilde."); await guildLoad();
}
actions.gcode = () => confSheet(`<div class="sys-tag">[SYSTÈME] INVITATION</div><h2>Entre ton code.</h2><input class="ce-in ce-code" id="guCode" maxlength="8" autocapitalize="characters" autocomplete="off" placeholder="8 caractères" aria-label="Code de la guilde">
  ${ERR}<div class="ask-row"><button class="btn ghost" data-k="close">Annuler</button><button class="btn primary" data-k="go">Rejoindre</button></div>`, { go: (_b, el) => sending(el, () => joinGuild(el, { p_code: val(el, "guCode") })) });
actions.gfind = () => {
  const el = confSheet(`<div class="sys-tag">[SYSTÈME] GUILDES PUBLIQUES</div><h2>Trouve ta guilde.</h2><div class="g-add"><input class="ce-in" id="guQ" maxlength="24" placeholder="Nom de guilde" aria-label="Nom de guilde"><button class="btn small" data-k="go">Chercher</button></div>
    ${ERR}<div id="guRes"></div><p class="sub small">En entrant, ton pseudo et ton image sont visibles par les membres. Ton avancée reste cachée tant que tu ne l'actives pas.</p><button class="btn ghost" data-k="close">Fermer</button>`, {
    go: () => search(), join: (b) => sending(el, () => joinGuild(el, { p_id: b.dataset.v })),
    report: (b) => sending(el, async () => { await rpc("sl_report", { p_wish: null, p_guild: b.dataset.v }); toast("Guilde signalée. Merci."); }),
  });
  const search = () => sending(el, async () => {
    const L = (await rpc("sl_guild_find", { p_q: val(el, "guQ") })) || [];
    el.querySelector("#guRes").innerHTML = L.length ? L.map((g) => `<div class="gu-card">${gIcon(g)}<span class="set-txt"><b>${esc(g.name)}</b><small>${pluriel(g.members, "membre")}${g.motto ? ` · ${esc(g.motto)}` : ""}</small><button class="link" data-k="report" data-v="${esc(g.id)}">Signaler</button></span><button class="btn small" data-k="join" data-v="${esc(g.id)}">Entrer</button></div>`).join("") : `<p class="sub">Aucune guilde publique trouvée. Crée la tienne !</p>`;
  });
  search();
};

// ---------- Une guilde ----------
const memberOf = (id) => (cloud.guild ? cloud.guild.members.find((m) => m.id === id) : null);
const FEAT = { level: (v) => `a atteint le niveau ${v}`, rank: (v) => `passe au rang ${v}`, streak: (v) => `tient une série de ${v} jours`, challenge: (v) => `a réussi « ${esc(v)} »` };
const chStat = (c) => ([...CHALLENGES, ...MEETUPS].find((x) => x[0] === c.theme) || [0, 0, "SOC"])[2];
function challengeCard(c, g) {
  const me = c.steps.find((s) => s.member === cloud.user.id), over = new Date(c.ends_at) < new Date(), done = me && me.last_day === today(), start = new Date(c.starts_at);
  const can = g.role === "chief" || c.author === cloud.user.id, del = can ? `<button class="g-more" data-action="chdel" data-v="${c.id}" aria-label="Supprimer ce défi">✕</button>` : "";
  if (c.kind === "event") {
    const soon = start > new Date(), here = me && me.n > 0;
    return `<article class="ch-card"><div class="ce-top"><span class="set-txt"><small>RENDEZ-VOUS</small><b>${esc(c.title)}</b><small>${start.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à ${start.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</small></span>${del}</div>
      <p class="sub small">${c.steps.length ? `${soon ? "Viennent" : "Participants"} : ${c.steps.filter((s) => soon || s.n).map((s) => esc((memberOf(s.member) || {}).display_name || "Un membre")).join(", ") || "personne pour l'instant"}` : "Personne n'a encore répondu."}</p>
      ${over ? "" : here ? `<p class="ch-ok">${ico("check")} Tu y étais</p>` : `<button class="btn ${me && soon ? "ghost" : "primary"}" data-action="chstep" data-v="${c.id}">${soon ? (me ? "Je ne viens plus" : "Je viens") : "J'y étais"}</button>`}</article>`;
  }
  const n = c.kind === "together" ? Number(c.total) : me ? me.n : 0, full = n >= c.goal, left = Math.max(0, Math.ceil((new Date(c.ends_at) - new Date()) / 864e5));
  return `<article class="ch-card"><div class="ce-top"><span class="set-txt"><small>${c.kind === "together" ? "TOUS ENSEMBLE" : "CHACUN SON OBJECTIF"}</small><b>${esc(c.title)}</b><small>${over ? "Terminé" : `Encore ${pluriel(left, "jour")}`}</small></span>${del}</div>
    <div class="xpbar"><div style="width:${Math.min(100, (n / c.goal) * 100)}%"></div></div><div class="xpbar-label"><span>${c.kind === "together" ? "Total de la guilde" : "Toi"}</span><span>${n}/${c.goal}</span></div>
    ${c.steps.length ? `<p class="sub small">${c.steps.slice(0, 5).map((s) => `${esc((memberOf(s.member) || {}).display_name || "Un membre")} ${s.n}${c.kind === "each" ? `/${c.goal}` : ""}`).join(" · ")}</p>` : ""}
    ${full ? `<p class="ch-ok">${ico("trophy")} Objectif atteint</p>` : over ? "" : done ? `<p class="ch-ok">${ico("check")} Fait aujourd'hui</p>` : `<button class="btn primary" data-action="chstep" data-v="${c.id}">Fait aujourd'hui</button>`}</article>`;
}
function viewGuildRoom() {
  const g = cloud.guild, back = `<button class="back-link" data-action="gback">${BACK} Guildes</button>`;
  if (!g) return `${hud()}${back}<p class="sub">Chargement…</p>`;
  const chief = g.role === "chief";
  return `${hud()}${back}
    <header class="gu-head">${gIcon(g, "big")}<h1>${esc(g.name)}</h1>${g.motto ? `<p class="sub">${esc(g.motto)}</p>` : ""}<p class="sub small">${g.open ? "Guilde publique" : "Guilde privée"} · ${pluriel(g.members.length, "membre")}</p></header>
    <button class="gu-code" data-action="ginvite"><span><small>CODE D'INVITATION</small><b>${esc(g.code)}</b></span>${ico("copy")}</button>
    ${g.asks.length ? `<section class="card"><h3>Demandes d'entrée</h3>${g.asks.map((p) => `<div class="g-req">${avatarDot(p, 34)}<b>@${esc(p.username)}</b><button class="btn small" data-action="gmember" data-do="yes" data-v="${esc(p.id)}">Accepter</button><button class="icon-btn danger" data-action="gmember" data-do="no" data-v="${esc(p.id)}" aria-label="Refuser">✕</button></div>`).join("")}</section>` : ""}
    <div class="set-group">${setRow(ico("eye"), "Montrer mon avancée ici", g.share ? "Niveau, rang, XP, série et exploits visibles" : "Les membres voient seulement ton nom", toggle(g.share), 'data-action="gshare"')}</div>
    <h3 class="set-title">Défis et rendez-vous</h3>
    ${g.challenges.map((c) => challengeCard(c, g)).join("") || `<p class="sub">Aucun défi en cours. Lance le premier.</p>`}
    <button class="btn ghost" data-action="chnew">${ico("swords")} Lancer un défi ou un rendez-vous</button>
    <h3 class="set-title">Membres</h3>
    <section class="g-board">${g.members.map((m) => { const R = m.rank && (RANKS.find((x) => x.letter === m.rank) || RANKS[0]), me = m.id === cloud.user.id; return `<div class="g-row ${me ? "me" : ""}">${avatarDot(m)}<div class="g-who"><b>${esc(m.display_name || m.username)}${me ? " (toi)" : ""}</b><small>${m.role === "chief" ? "Chef · " : ""}${m.level ? `niv. ${m.level} · ${ico("bolt")} ${m.streak} j` : "avancée privée"}</small></div>${R ? `<span class="g-rank">${emblem(R, 30)}</span><em class="g-val">${(m.xp || 0).toLocaleString("fr-FR")} XP</em>` : ""}${me ? "" : `<button class="g-more" data-action="gmenu" data-v="${esc(m.id)}" aria-label="Options pour @${esc(m.username)}">⋯</button>`}</div>`; }).join("")}</section>
    ${g.feats.length ? `<h3 class="set-title">Exploits</h3><div class="set-group">${g.feats.map((f) => { const m = memberOf(f.member), mine = f.member === cloud.user.id; return `<div class="set-row"><span class="set-ico">${ico({ level: "rise", rank: "crown", streak: "bolt", challenge: "trophy" }[f.kind])}</span><span class="set-txt"><b>${esc(m ? m.display_name || m.username : "Un membre")}</b><small>${FEAT[f.kind](f.value)}</small></span>${mine ? (f.kudos ? `<span class="chip-s on">${pluriel(f.kudos, "respect")}</span>` : "") : `<button class="chip-s ${f.mine ? "on" : ""}" data-action="gkudo" data-v="${f.id}">Respect${f.kudos ? ` ${f.kudos}` : ""}</button>`}</div>`; }).join("")}</div>` : ""}
    <h3 class="set-title">La guilde</h3><div class="set-group">${chief ? setRow(ico("pen"), "Modifier la guilde", "Nom, devise, emblème, publique ou privée", chevron, 'data-action="gedit" data-v="1"') : setRow(ico("shield"), "Signaler cette guilde", "Nom, devise ou défi choquant", chevron, 'data-action="greport"')}
      <button class="set-row danger" data-action="gquit"><span class="set-txt"><b>Quitter la guilde</b>${chief && g.members.length > 1 ? "<small>Le plus ancien membre devient chef.</small>" : ""}</span></button>${chief ? `<button class="set-row danger" data-action="gdelete"><span class="set-txt"><b>Supprimer la guilde</b></span></button>` : ""}</div>`;
}
// Action simple sur la guilde ouverte, puis rafraîchissement.
async function guildDo(fn, args, msg) { try { await rpc(fn, args); if (msg) toast(msg); } catch (e) { toast(esc(authMsg(e.message))); } await Promise.all([openGuildLoad(), socialLoad()]); render(); }
actions.gshare = () => guildDo("sl_guild_share", { p_guild: cloud.guild.id, p_on: !cloud.guild.share }, cloud.guild.share ? "Ton avancée est cachée ici." : "Ton avancée est visible par cette guilde.");
actions.gkudo = (el) => { el.disabled = true; vibrate(12); return guildDo("sl_kudo", { p_feat: Number(el.dataset.v) }); };
actions.gmember = (el) => guildDo("sl_guild_member", { p_guild: cloud.guild.id, p_member: el.dataset.v, p_do: el.dataset.do });
actions.greport = () => guildDo("sl_report", { p_wish: null, p_guild: cloud.guild.id }, "Guilde signalée. Merci, on va vérifier.");
actions.gquit = () => ask("Quitter cette guilde ?", "Quitter", async () => { try { await rpc("sl_guild_leave", { p_guild: ui.guildOpen }); } catch (e) { return toast(esc(authMsg(e.message))); } actions.gback(); });
actions.gdelete = () => ask("Supprimer la guilde pour tous ses membres ? C'est définitif.", "Supprimer", async () => { try { await rpc("sl_guild_delete", { p_guild: ui.guildOpen }); } catch (e) { return toast(esc(authMsg(e.message))); } actions.gback(); });
actions.ginvite = async () => {
  const g = cloud.guild, text = `Rejoins ma guilde « ${g.name} » sur Soul Leveling. Code : ${g.code} (onglet Guilde, Guildes, « J'ai un code »).`;
  try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(text); toast("Invitation copiée"); } catch { toast(`Code : ${esc(g.code)}`); }
};
actions.gmenu = (b) => {
  const m = memberOf(b.dataset.v), g = cloud.guild; if (!m) return;
  if (g.role !== "chief") return playerMenu(m);
  confSheet(`${whoHead(m)}<div class="set-group"><button class="set-row" data-k="chief"><span class="set-txt"><b>Nommer chef</b><small>Tu redeviens simple membre.</small></span></button>
    <button class="set-row danger" data-k="kick"><span class="set-txt"><b>Exclure de la guilde</b><small>Ne pourra plus revenir.</small></span></button>
    <button class="set-row" data-k="menu"><span class="set-txt"><b>Signaler ou bloquer</b></span></button></div><button class="btn ghost" data-k="close">Fermer</button>`, {
    menu: (_b, el) => { el.remove(); playerMenu(m); },
    chief: (_b, el) => { el.remove(); ask(`Donner la guilde à @${esc(m.username)} ?`, "Nommer chef", () => guildDo("sl_guild_member", { p_guild: g.id, p_member: m.id, p_do: "chief" })); },
    kick: (_b, el) => { el.remove(); ask(`Exclure @${esc(m.username)} ?`, "Exclure", () => guildDo("sl_guild_member", { p_guild: g.id, p_member: m.id, p_do: "kick" })); },
  });
};

// ---------- Défis ----------
actions.chnew = () => {
  let kind = "together", theme = "sport";
  const chips = () => (kind === "event" ? MEETUPS : CHALLENGES).map(([k, n]) => `<button class="chip-s ${k === theme ? "on" : ""}" data-k="pick" data-v="${k}">${n}</button>`).join("");
  const soon = new Date(Date.now() + 864e5); soon.setMinutes(0, 0, 0); soon.setHours(18);
  const more = () => (kind === "event" ? `<label class="art-note"><span class="sub small">Quand ?</span><input class="ce-in" id="chAt" type="datetime-local" value="${ymd(soon)}T18:00"></label><p class="sub small">Vous vous retrouvez à la même heure, chacun chez soi ou ensemble. Évite d'écrire une adresse dans une guilde publique.</p>`
    : `<h3 class="set-title">Durée</h3>${seg("days", [["7", "7 jours"], ["14", "14 jours"], ["30", "30 jours"]], "7")}<h3 class="set-title">${kind === "together" ? "Objectif du groupe" : "Objectif de chacun"}</h3>${seg("goal", (kind === "together" ? [10, 25, 50, 100] : [3, 5, 7]).map((n) => [String(n), `${n} fois`]), kind === "together" ? "25" : "5")}<p class="sub small">Chaque membre compte une fois par jour.</p>`);
  const el = confSheet(`<div class="sys-tag">[SYSTÈME] NOUVEAU DÉFI</div><h2>Que fait la guilde ?</h2>${seg("kind", [["together", "Ensemble"], ["each", "Chacun"], ["event", "Rendez-vous"]], kind)}
    <h3 class="set-title">Idées du Système</h3><div class="ce-chips" id="chPick">${chips()}</div><label class="art-note"><span class="sub small">Titre</span><input class="ce-in" id="chTitle" maxlength="48" value="${CHALLENGES[0][1]}"></label><div id="chMore">${more()}</div>
    ${ERR}<div class="ask-row"><button class="btn ghost" data-k="close">Annuler</button><button class="btn primary" data-k="go">Lancer</button></div>`, {
    seg: (b) => {
      const id = b.parentElement.dataset.seg; segPick(b);
      if (id === "kind") { kind = b.dataset.v; const L = kind === "event" ? MEETUPS : CHALLENGES; theme = L[0][0]; el.querySelector("#chPick").innerHTML = chips(); el.querySelector("#chTitle").value = L[0][1]; el.querySelector("#chMore").innerHTML = more(); }
      // « Chacun » : l'objectif suit la durée (une fois par jour au plus).
      if (id === "days" && kind === "each") { const d = Number(b.dataset.v); el.querySelector('[data-seg="goal"]').outerHTML = seg("goal", [Math.round(d * 0.4), Math.round(d * 0.7), d].map((n) => [String(n), `${n} fois`]), String(Math.round(d * 0.7))); }
    },
    pick: (b) => { theme = b.dataset.v; segPick(b); el.querySelector("#chTitle").value = b.textContent; },
    go: () => {
      const at = val(el, "chAt"); if (kind === "event" && !at) return formError(el, new Error("Choisis une date et une heure."));
      sending(el, async () => {
        await rpc("sl_challenge", { p_guild: cloud.guild.id, p_kind: kind, p_theme: theme, p_title: val(el, "chTitle"), p_goal: Number(segVal(el, "goal")) || 1, p_start: at ? new Date(at).toISOString() : null, p_days: Number(segVal(el, "days")) || null });
        el.remove(); vibrate(20); toast(`${ico("swords")} C'est lancé !`); await openGuildLoad(); render();
      });
    },
  });
};
actions.chdel = (el) => ask("Supprimer ce défi pour toute la guilde ?", "Supprimer", () => guildDo("sl_challenge_delete", { p_id: Number(el.dataset.v) }));
actions.chstep = async (el) => {
  const c = cloud.guild.challenges.find((x) => x.id === Number(el.dataset.v)); if (!c) return;
  el.disabled = true;
  try {
    const n = await rpc("sl_challenge_step", { p_id: c.id, p_day: today() });
    vibrate(20); if (n > 0) awardExtra("guild-step", 15, chStat(c), 3);
  } catch (e) { toast(esc(authMsg(e.message))); }
  await openGuildLoad(); render();
};

// ---------- Exploits : envoyés aux guildes où l'avancée est visible. Jamais le nom d'une quête. ----------
const STREAK_FEATS = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];
async function postFeats() {
  if (!cloud.user || !cloud.api.rpc || !state) return;
  const L = levelInfo(totalXp()).lvl, now = { level: L, rank: rankFor(L).letter, streak: globalStreak() }, was = state.featSent;
  if (was && was.level === now.level && was.rank === now.rank && was.streak === now.streak) return;
  state.featSent = now; save();
  if (!was || !social().guilds.length) return; // premier passage : on ne publie pas le passé
  if (now.rank !== was.rank && now.level > was.level) await rpc("sl_feat", { p_kind: "rank", p_value: now.rank });
  else if (Math.floor(now.level / 5) > Math.floor(was.level / 5)) await rpc("sl_feat", { p_kind: "level", p_value: String(now.level) });
  if (now.streak > was.streak && STREAK_FEATS.includes(now.streak)) await rpc("sl_feat", { p_kind: "streak", p_value: String(now.streak) });
}
const cloudPushCercle = cloudPush;
cloudPush = async function () { await cloudPushCercle(); await postFeats().catch((e) => console.warn("Exploit non envoyé :", e.message)); };

// ---------- Pastille sur l'onglet ----------
const renderCercle = window.render;
window.render = function (...a) {
  const r = renderCercle.apply(this, a);
  if (ui.screen === "app" && cloud.user) {
    const n = social().received.filter((w) => w.status === "pending").length + cloud.data.incoming.length + social().guilds.reduce((x, g) => x + g.asks, 0), b = document.querySelector('.tabbar [data-v="guild"]');
    if (n && b && !b.querySelector(".g-dot")) b.insertAdjacentHTML("beforeend", `<i class="g-dot">${n}</i>`);
  }
  return r;
};
