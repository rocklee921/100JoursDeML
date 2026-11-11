// SOUL LEVELING — Arène : jeux à plusieurs sur un seul téléphone (Les Ombres, Duo).
// ---------- Les Ombres : jeu de déduction, de 5 à 10 joueurs ----------
const OM_ROLES = {
  ombre: ["Ombre", "Chaque nuit, tu choisis un Chasseur à faire disparaître. Le jour, fais-toi passer pour l'un d'eux.", "#f43f5e"],
  oracle: ["Oracle", "Chaque nuit, tu découvres si un joueur est une Ombre. Guide le groupe sans te faire repérer.", "#a78bfa"],
  gardien: ["Gardien", "Chaque nuit, tu protèges un joueur. S'il est visé, il survit. Jamais le même deux nuits de suite.", "#38bdf8"],
  chasseur: ["Chasseur", "Tu n'as pas de pouvoir, mais tu as ta voix. Observe, débats et vote pour démasquer les Ombres.", "#94a3b8"],
};
const omAlive = () => ui.om.players.filter((p) => p.alive);
const omPass = (name, label, action) => `<div class="om-pass"><small>PASSE LE TÉLÉPHONE À</small><b>${esc(name)}</b><p class="sub">Personne d'autre ne doit regarder l'écran.</p><button class="btn primary" data-action="${action}">${label}</button></div>`;
const omPick = (list, action, sel) => `<div class="om-grid">${list.map((p) => `<button class="${sel === p.id ? "on" : ""}" data-action="${action}" data-v="${p.id}">${esc(p.name)}</button>`).join("")}</div>`;
actions.omsetup = () => { const names = state.omNames || ["", "", "", "", ""]; ui.om = { phase: "setup", names: [...names] }; render(); };
actions.omcount = (el) => { omKeepNames(); const n = ui.om.names.length + Number(el.dataset.v); if (n >= 5 && n <= 10) ui.om.names = n > ui.om.names.length ? [...ui.om.names, ""] : ui.om.names.slice(0, n); render(); };
function omKeepNames() { ui.om.names = ui.om.names.map((x, i) => { const el = document.getElementById("om-n-" + i); return el ? el.value.trim().slice(0, 14) : x; }); }
actions.omstart = () => {
  omKeepNames();
  const names = ui.om.names.map((x, i) => x || `Joueur ${i + 1}`), n = names.length;
  state.omNames = ui.om.names; save();
  const roles = [...Array(n >= 10 ? 3 : n >= 7 ? 2 : 1).fill("ombre"), "oracle", ...(n >= 6 ? ["gardien"] : [])];
  while (roles.length < n) roles.push("chasseur");
  const deck = shuffled(roles);
  ui.om = { phase: "reveal", players: names.map((name, id) => ({ id, name, role: deck[id], alive: true })), i: 0, shown: false, day: 0, lastGuard: null };
  play("system"); render();
};
actions.omshow = () => { ui.om.shown = true; render(); };
actions.omnextreveal = () => { const O = ui.om; O.shown = false; O.i++; if (O.i >= O.players.length) omNight(); render(); };
function omNight() { const O = ui.om; O.phase = "night"; O.day++; O.order = omAlive().map((p) => p.id); O.i = 0; O.shown = false; O.votes = {}; O.guard = null; O.peek = null; O.sel = null; }
actions.omsel = (el) => { ui.om.sel = Number(el.dataset.v); render(); };
actions.omact = () => {
  const O = ui.om, me = O.players[O.order[O.i]];
  if (O.sel === null) return;
  if (me.role === "ombre") O.votes[me.id] = O.sel;
  if (me.role === "gardien") O.guard = O.sel;
  if (me.role === "oracle" && O.peek === null) { O.peek = O.sel; render(); return; }
  O.sel = null; O.peek = null; O.shown = false; O.i++;
  if (O.i >= O.order.length) omDawn();
  render();
};
function omDawn() {
  const O = ui.om, tally = {};
  Object.values(O.votes).forEach((v) => (tally[v] = (tally[v] || 0) + 1));
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0], victim = top === undefined ? null : Number(top);
  O.lastGuard = O.guard;
  O.dead = victim !== null && victim !== O.guard ? O.players[victim] : null;
  O.saved = victim !== null && victim === O.guard;
  if (O.dead) O.dead.alive = false;
  O.phase = omWinner() ? "end" : "dawn"; play(O.dead ? "error" : "system"); vibrate([60, 80, 160]);
  if (O.phase === "end") omReward();
}
function omWinner() { const a = omAlive(), o = a.filter((p) => p.role === "ombre").length; return o === 0 ? "chasseurs" : o >= a.length - o ? "ombres" : ""; }
function omReward() { awardExtra("arena-ombres", 20, "SOC", 1); }
actions.omday = () => { ui.om.phase = "day"; ui.om.timer = null; render(); };
let omTick = null;
actions.omtimer = () => {
  clearInterval(omTick); ui.om.timer = Date.now() + 180000;
  omTick = setInterval(() => { const n = document.getElementById("om-timer"); if (!ui.om || ui.om.phase !== "day") return clearInterval(omTick); const left = Math.max(0, Math.round((ui.om.timer - Date.now()) / 1000)); if (n) n.textContent = mmss(left); if (!left) { clearInterval(omTick); play("levelup"); vibrate([200, 100, 200]); } }, 500);
  render();
};
actions.omvote = () => { clearInterval(omTick); ui.om.phase = "vote"; ui.om.sel = null; render(); };
actions.omexile = (el) => {
  const O = ui.om, id = el.dataset.v === "none" ? null : O.sel;
  if (el.dataset.v !== "none" && id === null) return;
  O.exiled = id === null ? null : O.players[id];
  if (O.exiled) O.exiled.alive = false;
  O.phase = omWinner() ? "end" : "exile"; if (O.phase === "end") omReward();
  play("system"); render();
};
actions.omnight = () => { omNight(); render(); };
actions.omquit = () => { clearInterval(omTick); ui.om = null; render(); };
function omView() {
  const O = ui.om, quit = `<button class="back-link" data-action="omquit">${BACK} Quitter la partie</button>`, tag = (t) => `<div class="sys-tag">[LES OMBRES] ${t}</div>`;
  if (O.phase === "setup") return `<div class="tool-view left om">${quit}${tag("PRÉPARATION")}<h2 class="big-title">Qui joue ?</h2>
    <p class="sub">De 5 à 10 joueurs, un seul téléphone. Le Système distribue les rôles en secret.</p>
    <div class="om-names">${O.names.map((x, i) => `<input id="om-n-${i}" class="om-name" maxlength="14" placeholder="Joueur ${i + 1}" value="${esc(x)}" autocomplete="off">`).join("")}</div>
    <div class="ob-count"><button data-action="omcount" data-v="-1" ${O.names.length <= 5 ? "disabled" : ""}>−</button><div><b>${O.names.length}</b><small>joueurs</small></div><button data-action="omcount" data-v="1" ${O.names.length >= 10 ? "disabled" : ""}>+</button></div>
    <button class="btn primary" data-action="omstart">Distribuer les rôles</button></div>`;
  if (O.phase === "reveal") { const p = O.players[O.i], [rn, rd, col] = OM_ROLES[p.role], mates = O.players.filter((x) => x.role === "ombre" && x.id !== p.id).map((x) => x.name);
    return `<div class="tool-view left om">${quit}${tag(`RÔLES · ${O.i + 1}/${O.players.length}`)}
      ${O.shown ? `<div class="om-card" style="--rc:${col}"><img src="assets/art/om-${p.role}.jpg" alt="" onerror="this.remove()"><small>TON RÔLE</small><b>${rn}</b><p>${rd}</p>${p.role === "ombre" && mates.length ? `<em>Ton allié dans l'ombre : ${esc(mates.join(", "))}</em>` : ""}</div>
        <button class="btn primary" data-action="omnextreveal">J'ai compris, cacher mon rôle</button>` : omPass(p.name, "Voir mon rôle", "omshow")}</div>`; }
  if (O.phase === "night") { const me = O.players[O.order[O.i]], others = omAlive().filter((p) => p.id !== me.id);
    if (!O.shown) return `<div class="tool-view left om night">${quit}${tag(`NUIT ${O.day} · ${O.i + 1}/${O.order.length}`)}${omPass(me.name, `Je suis ${esc(me.name)}`, "omshow")}</div>`;
    let q, list = others, btn = "Valider", extra = "";
    if (me.role === "ombre") { q = "Qui les Ombres font-elles disparaître cette nuit ?"; list = others.filter((p) => p.role !== "ombre"); const picks = Object.entries(O.votes).filter(([k]) => Number(k) !== me.id).map(([k, v]) => `${O.players[k].name} vise ${O.players[v].name}`); extra = picks.length ? `<p class="sub small">${esc(picks.join(" · "))}</p>` : ""; }
    else if (me.role === "oracle") { q = "De qui veux-tu connaître la vraie nature ?"; if (O.peek !== null) return `<div class="tool-view left om night">${quit}${tag(`NUIT ${O.day}`)}<div class="om-card" style="--rc:${OM_ROLES.oracle[2]}"><small>VISION DE L'ORACLE</small><b>${esc(O.players[O.peek].name)}</b><p>${O.players[O.peek].role === "ombre" ? "C'est une Ombre." : "Ce n'est pas une Ombre."}</p></div><button class="btn primary" data-action="omact">Cacher et passer le téléphone</button></div>`; btn = "Voir sa nature"; }
    else if (me.role === "gardien") { q = "Qui protèges-tu cette nuit ?"; list = omAlive().filter((p) => p.id !== O.lastGuard); }
    else q = "Qui soupçonnes-tu le plus ? Ton choix reste secret et sert à garder ton rôle caché.";
    return `<div class="tool-view left om night">${quit}${tag(`NUIT ${O.day} · ${OM_ROLES[me.role][0].toUpperCase()}`)}<h2 class="j-prompt">${q}</h2>${extra}${omPick(list, "omsel", O.sel)}
      <button class="btn primary" data-action="omact" ${O.sel === null ? "disabled" : ""}>${btn}</button></div>`; }
  if (O.phase === "dawn") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day}`)}<h2 class="big-title">Le jour se lève.</h2>
    <div class="om-card" style="--rc:${O.dead ? "#f43f5e" : "#4ade80"}"><small>CETTE NUIT</small><b>${O.dead ? esc(O.dead.name) : "Personne"}</b><p>${O.dead ? `a été emporté par les Ombres. Son rôle : ${OM_ROLES[O.dead.role][0]}.` : O.saved ? "n'a disparu. Le Gardien a protégé la bonne personne." : "n'a disparu."}</p></div>
    <p class="sub">Il reste ${omAlive().length} joueurs. Lisez ce message à voix haute, puis débattez.</p><button class="btn primary" data-action="omday">Ouvrir le débat</button></div>`;
  if (O.phase === "day") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day} · DÉBAT`)}<h2 class="big-title">Qui ment ?</h2>
    <p class="sub">Chacun peut accuser, se défendre ou se taire. Les joueurs éliminés ne parlent plus.</p>
    <div class="om-alive">${O.players.map((p) => `<span class="${p.alive ? "" : "dead"}">${esc(p.name)}</span>`).join("")}</div>
    ${O.timer ? `<div class="cook-timer on"><b id="om-timer">3:00</b><small>de débat</small></div>` : `<button class="btn ghost" data-action="omtimer">Lancer 3 minutes de débat</button>`}
    <button class="btn primary" data-action="omvote">Passer au vote</button></div>`;
  if (O.phase === "vote") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day} · VOTE`)}<h2 class="j-prompt">Votez à main levée. Qui le groupe élimine-t-il ?</h2>${omPick(omAlive(), "omsel", O.sel)}
    <button class="btn primary" data-action="omexile" data-v="pick" ${O.sel === null ? "disabled" : ""}>Éliminer ce joueur</button><button class="btn ghost" data-action="omexile" data-v="none">Égalité : personne n'est éliminé</button></div>`;
  if (O.phase === "exile") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day}`)}<div class="om-card" style="--rc:${O.exiled ? OM_ROLES[O.exiled.role][2] : "#94a3b8"}"><small>LE GROUPE A DÉCIDÉ</small><b>${O.exiled ? esc(O.exiled.name) : "Personne"}</b><p>${O.exiled ? `est éliminé. Son rôle était : ${OM_ROLES[O.exiled.role][0]}.` : "n'est éliminé aujourd'hui."}</p></div>
    <button class="btn primary" data-action="omnight">La nuit tombe</button></div>`;
  const w = omWinner();
  return `<div class="tool-view left om">${tag("FIN DE PARTIE")}<h2 class="big-title">${w === "ombres" ? "Les Ombres ont gagné." : "Les Chasseurs ont gagné."}</h2>
    <p class="sub">${w === "ombres" ? "Elles sont désormais aussi nombreuses que les autres." : "Toutes les Ombres ont été démasquées."} +20 XP de Lien, une fois par jour.</p>
    <div class="om-roles">${O.players.map((p) => `<div class="${p.alive ? "" : "dead"}" style="--rc:${OM_ROLES[p.role][2]}"><b>${esc(p.name)}</b><small>${OM_ROLES[p.role][0]}</small></div>`).join("")}</div>
    <button class="btn primary" data-action="omsetup">Rejouer</button><button class="btn ghost" data-action="omquit">Retour à l'Arène</button></div>`;
}

// ---------- Duo : le jeu des couples ----------
const DUO_LEVELS = [[0, "Étincelle"], [3, "Complices"], [8, "Connexion"], [15, "Harmonie"], [30, "Alliance"]];
const duoState = () => (state.duo = state.duo || { games: 0, sync: 0, total: 0, missions: {} });
const duoNames = () => (state.duoNames && state.duoNames[0] ? state.duoNames : ["Toi", "Ta moitié"]);
actions.duonames = () => { const a = document.getElementById("duo-a"), b = document.getElementById("duo-b"); state.duoNames = [a.value.trim().slice(0, 14) || "Toi", b.value.trim().slice(0, 14) || "Ta moitié"]; save(); toast("Prénoms enregistrés"); render(); };
actions.duostart = (el) => {
  const mode = el.dataset.v;
  const src = { q: [DUO_QUESTIONS, 8], d: [DUO_DILEMMAS, 5], s: [DUO_SYNC, 8], m: [DUO_MEMORIES, 5] }[mode];
  ui.duo = { mode, list: shuffled(src[0]).slice(0, src[1]), i: 0, step: 0, a: null, b: null, score: 0 };
  play("system"); render();
};
actions.duogo = () => { ui.duo.step++; render(); };
actions.duopick = (el) => {
  const D = ui.duo, v = Number(el.dataset.v);
  if (D.step === 1) { D.a = v; D.step = 2; } else if (D.step === 3) { D.b = v; D.step = 4; if (D.a === D.b) { D.score++; play("levelup"); } else play("select"); }
  vibrate(15); render();
};
actions.duomem = (el) => { const D = ui.duo; if (el.dataset.v === "1") { D.score++; play("levelup"); } else play("select"); vibrate(15); actions.duonext(); };
actions.duonext = () => {
  const D = ui.duo; D.i++; D.step = 0; D.a = D.b = null;
  if (D.i >= D.list.length) { const S = duoState(); S.games++; S.sync += D.score; S.total += D.list.length; awardExtra("arena-duo", 20, "SOC", 1); save(); D.step = 9; }
  render();
};
actions.duoquit = () => { ui.duo = null; render(); };
actions.duomission = () => { const S = duoState(), wk = weekKey(); if (S.missions[wk]) return; S.missions[wk] = today(); awardExtra("arena-mission", 25, "SOC", 1); play("levelup"); save(); render(); };
function duoView() {
  const D = ui.duo, [A, B] = duoNames(), quit = `<button class="back-link" data-action="duoquit">${BACK} Quitter</button>`, isQ = D.mode === "q", isS = D.mode === "s", isM = D.mode === "m";
  const NAME = { q: "CONNEXION", d: "DILEMMES", s: "SYNCHRONISATION", m: "SOUVENIRS" }[D.mode];
  if (D.step === 9) { const pct = Math.round((D.score / D.list.length) * 100);
    return `<div class="tool-view left duo">${quit}<div class="sys-tag">[DUO] RÉSULTAT</div><div class="game-score won"><small>${NAME}</small><b>${D.score}/${D.list.length} ${isQ ? "réponses devinées" : isS ? "fois synchronisés" : isM ? "souvenirs communs" : "choix alignés"}</b>
      <p>${isS ? "Penser pareil sans se parler, ça se travaille aussi. Rejouez dans quelques jours pour voir si vous progressez." : isM ? "Les souvenirs racontés différemment sont les plus précieux : ils montrent ce que chacun a retenu." : isQ ? (pct >= 75 ? "Vous vous connaissez vraiment bien." : pct >= 40 ? "Belle base. Chaque erreur est une découverte." : "Vous venez d'apprendre beaucoup l'un sur l'autre.") : "Être d'accord n'est pas le but. Le but est de comprendre pourquoi l'autre choisit autrement."} +20 XP de Lien, une fois par jour.</p></div>
      <button class="btn primary" data-action="duostart" data-v="${D.mode}">Rejouer</button><button class="btn ghost" data-action="duoquit">Retour à Duo</button></div>`; }
  if (isM) {
    const it = D.list[D.i];
    return `<div class="tool-view left duo">${quit}<div class="xpbar"><div style="width:${(D.i / D.list.length) * 100}%"></div></div><div class="sys-tag">[DUO] SOUVENIRS · ${D.i + 1}/${D.list.length}</div>
      <h2 class="j-prompt">${esc(it)}</h2><p class="sub">Chacun raconte sa version, sans être interrompu. Puis comparez : vous souvenez-vous de la même chose ?</p>
      <div class="cook-nav"><button class="btn ghost" data-action="duomem" data-v="0">Pas pareil, on en parle</button><button class="btn primary" data-action="duomem" data-v="1">Même souvenir</button></div></div>`;
  }
  const it = D.list[D.i], who = D.i % 2 === 0 ? [A, B] : [B, A], opts = isQ || isS ? it[1] : [it[1], it[2]], q = isQ ? it[0] : it[0];
  const head = `${quit}<div class="xpbar"><div style="width:${(D.i / D.list.length) * 100}%"></div></div><div class="sys-tag">[DUO] ${NAME} · ${D.i + 1}/${D.list.length}</div>${isS ? `<p class="sub small">Sans vous parler : choisissez la même réponse que l'autre.</p>` : ""}`;
  const choose = (title) => `<h2 class="j-prompt">${esc(q)}</h2><small class="game-count">${title}</small><div class="options">${opts.map((o, i) => `<button class="opt" data-action="duopick" data-v="${i}"><span>${esc(o)}</span></button>`).join("")}</div>`;
  let body;
  if (D.step === 0) body = omPass(who[0], "C'est moi", "duogo");
  else if (D.step === 1) body = choose(isQ ? `${esc(who[0]).toUpperCase()}, RÉPONDS POUR TOI. C'EST SECRET.` : `${esc(who[0]).toUpperCase()}, TON CHOIX. C'EST SECRET.`);
  else if (D.step === 2) body = omPass(who[1], "C'est moi", "duogo");
  else if (D.step === 3) body = choose(isQ ? `${esc(who[1]).toUpperCase()}, QU'A RÉPONDU ${esc(who[0]).toUpperCase()} ?` : `${esc(who[1]).toUpperCase()}, TON CHOIX. C'EST SECRET.`);
  else { const same = D.a === D.b;
    body = `<h2 class="j-prompt">${esc(q)}</h2><div class="duo-reveal ${same ? "same" : ""}"><div><small>${esc(who[0])}${isQ ? " a répondu" : " choisit"}</small><b>${esc(opts[D.a])}</b></div><div><small>${esc(who[1])}${isQ ? " pensait" : " choisit"}</small><b>${esc(opts[D.b])}</b></div></div>
      <p class="duo-verdict">${isS ? (same ? "Synchronisés." : "Pas cette fois. Qu'est-ce qui t'a fait choisir ça ?") : isQ ? (same ? "Deviné. Vous êtes connectés." : `Raté. ${esc(who[0])}, explique ta réponse en une phrase.`) : same ? "Alignés. Dites-vous pourquoi." : "Deux visions. Aucune n'est mauvaise."}</p>
      ${isQ || isS ? "" : `<section class="card"><small class="game-count">À VOUS DEUX</small><p>${esc(it[3])}</p></section>`}
      <button class="btn primary" data-action="duonext">${D.i + 1 === D.list.length ? "Voir le résultat" : "Suite"}</button>`; }
  return `<div class="tool-view left duo">${head}${body}</div>`;
}
function duoHome() {
  const S = duoState(), [A, B] = duoNames(), lv = [...DUO_LEVELS].reverse().find(([m]) => S.games >= m), nx = DUO_LEVELS.find(([m]) => m > S.games), wk = weekKey();
  const widx = Math.floor(parseYmd(wk).getTime() / 6048e5) % DUO_MISSIONS.length, [mt, md] = DUO_MISSIONS[widx], doneM = !!S.missions[wk];
  return `<div class="tool-view left duo"><button class="back-link" data-action="arena" data-v="">${BACK} Arène</button><div class="sys-tag">[DUO] LE JEU DES COUPLES</div><h2 class="big-title">${esc(A)} et ${esc(B)}.</h2>
    <section class="card chef"><div><small>NIVEAU DU COUPLE</small><b>${lv[1]}</b><i class="pg-bar"><em style="width:${nx ? Math.round(((S.games - lv[0]) / (nx[0] - lv[0])) * 100) : 100}%"></em></i>
      <small class="pr-next">${nx ? `${S.games}/${nx[0]} parties pour devenir ${nx[1]}` : "Niveau maximal"}</small></div>
      <div class="stat-row"><span><b>${S.games}</b>parties</span><span><b>${S.total ? Math.round((S.sync / S.total) * 100) : 0} %</b>d'accord</span><span><b>${Object.keys(S.missions).length}</b>missions</span></div></section>
    <button class="program" data-action="duostart" data-v="q"><span class="pg-ico">${ico("people")}</span><b>Connexion</b><small>L'un répond pour lui, l'autre devine. 8 questions.</small></button>
    <button class="program" data-action="duostart" data-v="d"><span class="pg-ico">${ico("compass")}</span><b>Dilemmes</b><small>Chacun choisit en secret, puis vous comparez. 5 situations.</small></button>
    <button class="program" data-action="duostart" data-v="s"><span class="pg-ico">${ico("bolt")}</span><b>Synchronisation</b><small>Sans vous parler, choisissez la même réponse. 8 manches.</small></button>
    <button class="program" data-action="duostart" data-v="m"><span class="pg-ico">${ico("light")}</span><b>Souvenirs</b><small>Racontez chacun votre version d'un moment partagé. 5 souvenirs.</small></button>
    <section class="card ego-act"><small>MISSION DE LA SEMAINE · ${esc(mt).toUpperCase()}</small><p>${esc(md)}</p>${doneM ? `<p class="art-done">${ico("check")} Mission accomplie cette semaine.</p>` : `<button class="btn ghost" data-action="duomission">Mission accomplie (+25 XP)</button>`}</section>
    <details class="art"><summary><b>Vos prénoms</b></summary><div class="om-names"><input id="duo-a" class="om-name" maxlength="14" value="${esc(A)}"><input id="duo-b" class="om-name" maxlength="14" value="${esc(B)}"></div><button class="btn ghost small" data-action="duonames">Enregistrer</button></details>
    <p class="sub small">Un jeu pour se parler, pas pour se juger. Si un sujet fait mal, mettez-le de côté et reprenez-le plus tard, au calme.</p></div>`;
}

// ---------- Arène : accueil ----------
actions.arena = (el) => { ui.arena = el.dataset.v || null; ui.om = null; ui.duo = null; ui.ob = null; net.err = ""; render(); window.scrollTo(0, 0); };
function viewArena() {
  if (ui.ob) return obView();
  if (net.ch || ui.arena === "net") return netView();
  if (ui.om) return omView();
  if (ui.duo) return duoView();
  if (ui.arena === "duo") return duoHome();
  if (ui.arena === "ombres") return `<div class="tool-view left om"><button class="back-link" data-action="arena" data-v="">${BACK} Arène</button>
    <figure class="ego-panel"><img src="assets/art/game-ombres.jpg" alt="" onerror="this.remove()"><figcaption><small>5 À 10 JOUEURS · UN SEUL TÉLÉPHONE</small><b>Les Ombres</b></figcaption></figure>
    <p class="sub">Des Ombres se cachent parmi les Chasseurs. La nuit, elles font disparaître un joueur. Le jour, tout le monde débat et vote pour les démasquer. Mentir, convaincre, déduire.</p>
    <div class="om-roles intro">${Object.values(OM_ROLES).map(([n, d, c]) => `<div style="--rc:${c}"><b>${n}</b><small>${d}</small></div>`).join("")}</div>
    <button class="btn primary" data-action="obsetup">Jouer seul contre des bots</button>
    <button class="btn ghost" data-action="omsetup">Jouer à plusieurs sur un seul téléphone</button>
    <button class="btn ghost" data-action="arena" data-v="net">Jouer en ligne, chacun sur son téléphone</button></div>`;
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ARÈNE</div><h2 class="big-title">Joue avec les tiens.</h2>
    <p class="sub">Des jeux de stratégie et de lien, à jouer ensemble sur un seul téléphone.</p>
    <button class="arena-card" data-action="arena" data-v="ombres"><img src="assets/art/game-ombres.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>DÉDUCTION · 5 À 10 JOUEURS</small><b>Les Ombres</b><em>Qui ment autour de la table ?</em></div></button>
    <button class="arena-card" data-action="arena" data-v="duo"><img src="assets/art/game-duo.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>COUPLE · 2 JOUEURS</small><b>Duo</b><em>Mieux se connaître, mieux décider à deux.</em></div></button>
    <button class="arena-card" data-action="program" data-v="games"><img src="assets/art/tool-games.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>SOLO</small><b>Jeux de l'esprit</b><em>Culture, mots, psychologie, éloquence.</em></div></button></div>`;
}

// ---------- Les Ombres en ligne : chacun sur son téléphone, l'hôte arbitre ----------
// Un salon est un canal temps réel. L'hôte garde la vérité de la partie et diffuse l'état ; les autres envoient leurs actions.
const net = { ch: null, code: "", me: null, host: false, lobby: [], s: null, role: null, mates: [], picks: [], peek: null, chat: [], sent: false, sel: null, g: null, err: "" };
const netId = () => Math.random().toString(36).slice(2, 10);
const netSend = (p) => net.ch && net.ch.send({ type: "broadcast", event: "m", payload: p });
function netLeave() { if (net.ch) { if (net.host) netSend({ t: "bye" }); cloud.client.removeChannel(net.ch); } Object.assign(net, { ch: null, code: "", host: false, lobby: [], s: null, role: null, mates: [], picks: [], peek: null, chat: [], sent: false, sel: null, g: null }); }
function netJoin(code, name, host) {
  if (!cloud.client) { net.err = "Le mode en ligne n'est pas disponible sur cet appareil."; return render(); }
  netLeave();
  Object.assign(net, { code, host, me: { id: netId(), name }, err: "", joining: true });
  const ch = (net.ch = cloud.client.channel("ombres-" + code, { config: { broadcast: { self: false }, presence: { key: net.me.id } } }));
  ch.on("presence", { event: "sync" }, () => {
    net.lobby = Object.values(ch.presenceState()).map((a) => a[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    if (net.host && net.g) netBroadcast();
    if (!net.host && !net.s && net.lobby.length && !net.lobby.some((p) => p.host) && !net.joining) net.err = "Aucun salon ouvert avec ce code.";
    render();
  });
  ch.on("broadcast", { event: "m" }, ({ payload }) => netOn(payload));
  ch.subscribe(async (st) => {
    if (st === "SUBSCRIBED") { await ch.track({ id: net.me.id, name, host, at: Date.now() }); setTimeout(() => { net.joining = false; if (!net.host && !net.lobby.some((p) => p.host)) net.err = "Aucun salon ouvert avec ce code. Vérifie le code avec l'hôte."; render(); }, 2500); }
    else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") { net.err = "Connexion au salon impossible. Vérifie ton réseau."; net.joining = false; render(); }
  });
  render();
}
// Hôte : état public envoyé à tous. Les rôles ne partent que pour les joueurs éliminés ou en fin de partie.
function netPublic() {
  const G = net.g, end = G.phase === "end", alive = G.players.filter((p) => p.alive), box = G.phase === "night" ? G.acts : G.phase === "vote" ? G.votes : {};
  return { phase: G.phase, day: G.day, winner: G.winner || "", info: G.info || {}, done: alive.filter((p) => box[p.id] !== undefined).length, total: alive.length,
    players: G.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, role: end || !p.alive ? p.role : "" })) };
}
function netBroadcast() { net.s = netPublic(); netSend({ t: "state", s: net.s }); render(); }
function netWinner() { const a = net.g.players.filter((p) => p.alive), o = a.filter((p) => p.role === "ombre").length; return o === 0 ? "chasseurs" : o >= a.length - o ? "ombres" : ""; }
function netHostStart() {
  const ps = net.lobby.slice(0, 10), n = ps.length, roles = [...Array(n >= 10 ? 3 : n >= 7 ? 2 : 1).fill("ombre"), "oracle", ...(n >= 6 ? ["gardien"] : [])];
  while (roles.length < n) roles.push("chasseur");
  const deck = shuffled(roles);
  net.g = { players: ps.map((p, i) => ({ id: p.id, name: p.name, role: deck[i], alive: true })), day: 0, phase: "roles", acts: {}, votes: {}, lastGuard: null, info: {} };
  for (const p of net.g.players) { const m = { t: "role", to: p.id, role: p.role, mates: p.role === "ombre" ? net.g.players.filter((x) => x.role === "ombre" && x.id !== p.id).map((x) => x.name) : [] }; p.id === net.me.id ? netOn(m) : netSend(m); }
  netBroadcast();
}
function netHostNight() { const G = net.g; G.phase = "night"; G.day++; G.acts = {}; G.info = {}; netBroadcast(); }
function netHostAct(from, target) {
  const G = net.g, me = G.players.find((p) => p.id === from);
  if (!me || !me.alive) return;
  if (G.phase === "night" && G.acts[from] === undefined) {
    G.acts[from] = target;
    if (me.role === "oracle") { const t = G.players.find((p) => p.id === target), m = { t: "peek", to: from, name: t.name, ombre: t.role === "ombre" }; from === net.me.id ? netOn(m) : netSend(m); }
    if (me.role === "ombre") { const om = G.players.filter((p) => p.role === "ombre"), list = om.filter((p) => G.acts[p.id] !== undefined).map((p) => `${p.name} vise ${G.players.find((x) => x.id === G.acts[p.id]).name}`), m = { t: "picks", to: om.map((p) => p.id), list }; netOn(m); netSend(m); }
    if (G.players.filter((p) => p.alive).every((p) => G.acts[p.id] !== undefined)) return netHostDawn();
  } else if (G.phase === "vote" && G.votes[from] === undefined) {
    G.votes[from] = target;
    if (G.players.filter((p) => p.alive).every((p) => G.votes[p.id] !== undefined)) return netHostExile();
  }
  netBroadcast();
}
function netHostDawn() {
  const G = net.g, tally = {};
  G.players.filter((p) => p.alive && p.role === "ombre").forEach((p) => { const v = G.acts[p.id]; if (v !== undefined) tally[v] = (tally[v] || 0) + 1; });
  const g = G.players.find((p) => p.alive && p.role === "gardien"), guard = g ? G.acts[g.id] : undefined, victim = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
  G.lastGuard = guard;
  const dead = victim !== undefined && victim !== guard ? G.players.find((p) => p.id === victim) : null;
  if (dead) dead.alive = false;
  G.info = { dead: dead ? dead.name : "", deadRole: dead ? dead.role : "", saved: victim !== undefined && victim === guard };
  G.winner = netWinner(); G.phase = G.winner ? "end" : "dawn"; if (G.winner) awardExtra("arena-ombres", 20, "SOC", 1); netBroadcast();
}
function netHostExile() {
  const G = net.g, tally = {};
  Object.values(G.votes).forEach((v) => { if (v) tally[v] = (tally[v] || 0) + 1; });
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a]), tie = top.length > 1 && tally[top[0]] === tally[top[1]], out = top.length && !tie ? G.players.find((p) => p.id === top[0]) : null;
  if (out) out.alive = false;
  G.info = { exiled: out ? out.name : "", exiledRole: out ? out.role : "", votes: Object.entries(G.votes).map(([a, b]) => [G.players.find((p) => p.id === a).name, b ? G.players.find((p) => p.id === b).name : "personne"]) };
  G.votes = {}; G.winner = netWinner(); G.phase = G.winner ? "end" : "exile"; if (G.winner) awardExtra("arena-ombres", 20, "SOC", 1); netBroadcast();
}
function netOn(m) {
  if (m.t === "state" && !net.host) { const was = net.s && net.s.phase; net.s = m.s; if (was !== m.s.phase) { net.sent = false; net.sel = null; if (m.s.phase === "night") { net.peek = null; net.picks = []; } if (m.s.phase === "end") awardExtra("arena-ombres", 20, "SOC", 1); play("system"); vibrate(30); } }
  else if (m.t === "role" && m.to === net.me.id) { net.role = m.role; net.mates = m.mates; }
  else if (m.t === "peek" && m.to === net.me.id) net.peek = m;
  else if (m.t === "picks" && m.to.includes(net.me.id)) net.picks = m.list;
  else if (m.t === "chat") { net.chat = [...net.chat, m].slice(-40); setTimeout(() => { const c = document.querySelector(".net-chat"); if (c) c.scrollTop = c.scrollHeight; }, 30); }
  else if (m.t === "bye" && !net.host) { netLeave(); net.err = "L'hôte a fermé le salon."; }
  else if (net.host && (m.t === "act" || m.t === "vote")) return netHostAct(m.from, m.target);
  render();
}
actions.netcreate = () => { const n = (document.getElementById("net-name").value.trim() || "Hôte").slice(0, 14); state.netName = n; save(); netJoin(Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[(Math.random() * 23) | 0]).join(""), n, true); };
actions.netjoin = () => { const n = (document.getElementById("net-name").value.trim() || "Joueur").slice(0, 14), c = document.getElementById("net-code").value.trim().toUpperCase(); if (c.length !== 5) { net.err = "Le code du salon fait 5 lettres."; return render(); } state.netName = n; save(); netJoin(c, n, false); };
actions.netquit = () => { netLeave(); net.err = ""; ui.arena = "ombres"; render(); };
actions.netstart = () => { if (net.host && net.lobby.length >= 4) netHostStart(); };
actions.netnext = () => { if (!net.host) return; const G = net.g; if (G.phase === "roles" || G.phase === "exile") netHostNight(); else if (G.phase === "dawn") { G.phase = "day"; netBroadcast(); } else if (G.phase === "day") { G.phase = "vote"; G.votes = {}; netBroadcast(); } else if (G.phase === "night") netHostDawn(); else if (G.phase === "vote") netHostExile(); };
actions.netsel = (el) => { net.sel = el.dataset.v; render(); };
actions.netact = () => {
  if (net.sel === null || net.sent) return;
  net.sent = true; const m = { t: net.s.phase === "vote" ? "vote" : "act", from: net.me.id, target: net.sel === "none" ? "" : net.sel };
  net.host ? netHostAct(m.from, m.target) : netSend(m); if (!net.host) render();
};
actions.netchat = () => { const i = document.getElementById("net-msg"), t = i && i.value.trim().slice(0, 200); if (!t) return; const m = { t: "chat", name: net.me.name, text: t }; netSend(m); netOn(m); const j = document.getElementById("net-msg"); if (j) j.focus(); };
actions.netreplay = () => { if (net.host) { net.g = null; net.s = null; net.role = null; netSend({ t: "state", s: { phase: "lobby", players: [] } }); render(); } };
function netView() {
  const quit = `<button class="back-link" data-action="netquit">${BACK} Quitter le salon</button>`, tag = (t) => `<div class="sys-tag">[LES OMBRES · EN LIGNE] ${t}</div>`, S = net.s && net.s.phase !== "lobby" ? net.s : null;
  if (!net.ch) return `<div class="tool-view left om"><button class="back-link" data-action="arena" data-v="ombres">${BACK} Les Ombres</button>${tag("SALON")}<h2 class="big-title">Jouer à distance.</h2>
    <p class="sub">Chacun sur son téléphone, de 4 à 10 joueurs. L'un crée le salon et donne le code aux autres. Pour débattre, utilisez la discussion du jeu ou un appel de groupe.</p>
    ${net.err ? `<p class="net-err">${esc(net.err)}</p>` : ""}
    <input id="net-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || "")}" autocomplete="off">
    <button class="btn primary" data-action="netcreate">Créer un salon</button>
    <div class="net-join"><input id="net-code" class="om-name" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="btn ghost" data-action="netjoin">Rejoindre</button></div></div>`;
  if (!S) return `<div class="tool-view left om">${quit}${tag("SALON")}<div class="om-pass"><small>CODE DU SALON</small><b class="net-code">${net.code}</b><p class="sub">${net.host ? "Donne ce code aux autres joueurs." : net.err ? esc(net.err) : "En attente de l'hôte."}</p></div>
    <div class="om-alive">${net.lobby.map((p) => `<span>${esc(p.name)}${p.host ? " · hôte" : ""}</span>`).join("") || "<span>Connexion…</span>"}</div>
    ${net.host ? `<button class="btn primary" data-action="netstart" ${net.lobby.length < 4 ? "disabled" : ""}>${net.lobby.length < 4 ? `Encore ${4 - net.lobby.length} joueur${4 - net.lobby.length > 1 ? "s" : ""} pour lancer` : `Lancer la partie à ${Math.min(10, net.lobby.length)}`}</button>` : ""}</div>`;
  const me = S.players.find((p) => p.id === net.me.id), alive = S.players.filter((p) => p.alive), dead = !me || !me.alive, [rn, rd, col] = OM_ROLES[net.role || "chasseur"];
  const roster = `<div class="om-alive">${S.players.map((p) => `<span class="${p.alive ? "" : "dead"}">${esc(p.name)}${p.role ? ` · ${OM_ROLES[p.role][0]}` : ""}</span>`).join("")}</div>`;
  const hostBtn = (label) => (net.host ? `<button class="btn primary" data-action="netnext">${label}</button>` : `<p class="sub small">L'hôte fait avancer la partie.</p>`);
  const wait = `<p class="net-wait">${S.done}/${S.total} joueurs ont choisi</p>${net.host ? `<button class="link" data-action="netnext">Forcer la suite sans attendre</button>` : ""}`;
  const pick = (list, q, btn, none) => `<h2 class="j-prompt">${q}</h2><div class="om-grid">${list.map((p) => `<button class="${net.sel === p.id ? "on" : ""}" data-action="netsel" data-v="${p.id}">${esc(p.name)}</button>`).join("")}${none ? `<button class="${net.sel === "none" ? "on" : ""}" data-action="netsel" data-v="none">Personne</button>` : ""}</div><button class="btn primary" data-action="netact" ${net.sel === null ? "disabled" : ""}>${btn}</button>`;
  const mine = `<div class="net-me" style="--rc:${col}"><small>TON RÔLE</small><b>${rn}</b></div>`;
  let body;
  if (S.phase === "roles") body = `<div class="om-card" style="--rc:${col}"><img src="assets/art/om-${net.role}.jpg" alt="" onerror="this.remove()"><small>TON RÔLE · GARDE-LE SECRET</small><b>${rn}</b><p>${rd}</p>${net.mates.length ? `<em>Ton allié dans l'ombre : ${esc(net.mates.join(", "))}</em>` : ""}</div>${hostBtn("Tout le monde a lu : la nuit tombe")}`;
  else if (S.phase === "night") {
    const others = alive.filter((p) => p.id !== net.me.id);
    body = dead ? `<p class="sub">Tu es éliminé. Tu observes en silence.</p>${wait}` : net.sent ? `${net.peek ? `<div class="om-card" style="--rc:${OM_ROLES.oracle[2]}"><small>VISION DE L'ORACLE</small><b>${esc(net.peek.name)}</b><p>${net.peek.ombre ? "C'est une Ombre." : "Ce n'est pas une Ombre."}</p></div>` : `<p class="sub">Ton choix est enregistré.</p>`}${net.picks.length ? `<p class="sub small">${esc(net.picks.join(" · "))}</p>` : ""}${wait}`
      : net.role === "ombre" ? `${net.picks.length ? `<p class="sub small">${esc(net.picks.join(" · "))}</p>` : ""}${pick(others.filter((p) => !net.mates.includes(p.name)), "Qui les Ombres font-elles disparaître cette nuit ?", "Valider")}`
      : net.role === "oracle" ? pick(others, "De qui veux-tu connaître la vraie nature ?", "Voir sa nature")
      : net.role === "gardien" ? pick(alive, "Qui protèges-tu cette nuit ?", "Protéger")
      : pick(others, "Qui soupçonnes-tu le plus ? Ton choix reste secret.", "Valider");
    body = mine + body;
  } else if (S.phase === "dawn") body = `<div class="om-card" style="--rc:${S.info.dead ? "#f43f5e" : "#4ade80"}"><small>CETTE NUIT</small><b>${S.info.dead ? esc(S.info.dead) : "Personne"}</b><p>${S.info.dead ? `a été emporté par les Ombres. Son rôle : ${OM_ROLES[S.info.deadRole][0]}.` : S.info.saved ? "n'a disparu. Le Gardien a protégé la bonne personne." : "n'a disparu."}</p></div>${roster}${hostBtn("Ouvrir le débat")}`;
  else if (S.phase === "day") body = `${mine}${roster}<div class="net-chat">${net.chat.map((c) => `<p><b>${esc(c.name)}</b> ${esc(c.text)}</p>`).join("") || `<p class="sub small">Accusez, défendez-vous, bluffez. Les messages s'affichent ici.</p>`}</div>
      ${dead ? `<p class="sub small">Les joueurs éliminés ne parlent plus.</p>` : `<div class="net-join"><input id="net-msg" class="om-name" maxlength="200" placeholder="Ton message" autocomplete="off"><button class="btn ghost" data-action="netchat">Envoyer</button></div>`}${hostBtn("Passer au vote")}`;
  else if (S.phase === "vote") body = dead ? `<p class="sub">Tu es éliminé. Tu ne votes plus.</p>${wait}` : net.sent ? `<p class="sub">Ton vote est enregistré.</p>${wait}` : pick(alive.filter((p) => p.id !== net.me.id), "Qui veux-tu éliminer ?", "Voter", true);
  else if (S.phase === "exile") body = `<div class="om-card" style="--rc:${S.info.exiled ? OM_ROLES[S.info.exiledRole][2] : "#94a3b8"}"><small>LE GROUPE A DÉCIDÉ</small><b>${S.info.exiled ? esc(S.info.exiled) : "Personne"}</b><p>${S.info.exiled ? `est éliminé. Son rôle était : ${OM_ROLES[S.info.exiledRole][0]}.` : "n'est éliminé : égalité des voix."}</p></div>
      <div class="net-votes">${(S.info.votes || []).map(([a, b]) => `<p><b>${esc(a)}</b> a voté ${esc(b)}</p>`).join("")}</div>${hostBtn("La nuit tombe")}`;
  else body = `<h2 class="big-title">${S.winner === "ombres" ? "Les Ombres ont gagné." : "Les Chasseurs ont gagné."}</h2><p class="sub">+20 XP de Lien, une fois par jour.</p>
      <div class="om-roles">${S.players.map((p) => `<div class="${p.alive ? "" : "dead"}" style="--rc:${OM_ROLES[p.role || "chasseur"][2]}"><b>${esc(p.name)}</b><small>${OM_ROLES[p.role || "chasseur"][0]}</small></div>`).join("")}</div>${net.host ? `<button class="btn primary" data-action="netreplay">Nouvelle partie avec le même salon</button>` : ""}`;
  const names = { roles: "RÔLES", night: `NUIT ${S.day}`, dawn: `JOUR ${S.day}`, day: `JOUR ${S.day} · DÉBAT`, vote: `JOUR ${S.day} · VOTE`, exile: `JOUR ${S.day}`, end: "FIN DE PARTIE" };
  return `<div class="tool-view left om ${S.phase === "night" ? "night" : ""}">${quit}${tag(`${names[S.phase]} · SALON ${net.code}`)}${body}</div>`;
}

// ---------- Les Ombres en solo : toi contre des bots ----------
const BOT_NAMES = ["Yanis", "Léa", "Karim", "Inès", "Tom", "Aïcha", "Lucas", "Fatou", "Mehdi"];
const BOT_ACCUSE = ["Je trouve {x} bien silencieux depuis le début.", "{x} a changé d'avis trop vite. Je me méfie.", "Mon instinct me dit que {x} cache quelque chose.", "{x} accuse tout le monde sauf lui-même. Bizarre.", "Regardez {x} : il évite toutes les questions.", "Si je devais parier, je dirais {x}."];
const rnd = (a) => a[(Math.random() * a.length) | 0];
const obAlive = () => ui.ob.players.filter((p) => p.alive);
const obWinner = () => { const a = obAlive(), o = a.filter((p) => p.role === "ombre").length; return o === 0 ? "chasseurs" : o >= a.length - o ? "ombres" : ""; };
actions.obsetup = () => { ui.ob = { phase: "setup", n: 6 }; render(); };
actions.obcount = (el) => { ui.ob.n = Math.max(5, Math.min(8, ui.ob.n + Number(el.dataset.v))); render(); };
actions.obstart = () => {
  const el = document.getElementById("ob-name"), me = ((el && el.value.trim()) || state.netName || (state.name && state.name !== "Héros" ? state.name : "") || "Toi").slice(0, 14), n = ui.ob.n;
  state.netName = me; save();
  const roles = [...Array(n >= 7 ? 2 : 1).fill("ombre"), "oracle", ...(n >= 6 ? ["gardien"] : [])];
  while (roles.length < n) roles.push("chasseur");
  const deck = shuffled(roles), names = [me, ...shuffled(BOT_NAMES.filter((x) => x !== me)).slice(0, n - 1)];
  ui.ob = { phase: "role", day: 0, players: names.map((name, id) => ({ id, name, role: deck[id], alive: true, bot: id > 0, known: {}, sus: {} })), lastGuard: {}, sel: null, peek: null, talk: [], claimed: null, info: {} };
  play("system"); render();
};
actions.obnight = () => { const O = ui.ob; O.phase = "night"; O.day++; O.sel = null; O.peek = null; if (!O.players[0].alive) obResolveNight(null); render(); window.scrollTo(0, 0); };
actions.obsel = (el) => { ui.ob.sel = Number(el.dataset.v); render(); };
actions.obact = () => {
  const O = ui.ob, me = O.players[0];
  if (O.sel === null) return;
  if (me.role === "oracle" && O.peek === null) { O.peek = O.sel; me.known[O.sel] = O.players[O.sel].role === "ombre"; return render(); }
  obResolveNight(me.role === "oracle" ? O.peek : O.sel); render(); window.scrollTo(0, 0);
};
// Nuit : les bots agissent selon leur rôle, puis on applique le résultat.
function obResolveNight(mine) {
  const O = ui.ob, alive = obAlive(), tally = {}; let guard = null;
  for (const p of alive) {
    const others = alive.filter((x) => x.id !== p.id), human = !p.bot;
    if (p.role === "ombre") {
      const prey = others.filter((x) => x.role !== "ombre"), claimed = prey.find((x) => x.id === O.claimed);
      const t = human ? mine : (claimed && Math.random() < 0.7 ? claimed : rnd(prey)).id;
      tally[t] = (tally[t] || 0) + 1;
    } else if (p.role === "gardien") {
      const opts = alive.filter((x) => x.id !== O.lastGuard[p.id]), claimed = opts.find((x) => x.id === O.claimed);
      guard = human ? mine : (claimed && Math.random() < 0.6 ? claimed : rnd(opts)).id; O.lastGuard[p.id] = guard;
    } else if (p.role === "oracle" && p.bot) {
      const unknown = others.filter((x) => p.known[x.id] === undefined);
      if (unknown.length) { const t = rnd(unknown); p.known[t.id] = t.role === "ombre"; }
    }
  }
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0], victim = top === undefined ? null : Number(top), dead = victim !== null && victim !== guard ? O.players[victim] : null;
  if (dead) dead.alive = false;
  O.info = { dead, saved: victim !== null && victim === guard };
  O.phase = obWinner() ? "end" : "dawn"; play(dead ? "error" : "system"); vibrate([60, 80, 160]);
  if (O.phase === "end") awardExtra("arena-ombres", 20, "SOC", 1);
}
// Débat : chaque bot parle selon ce qu'il sait. Ses mots font bouger les soupçons des autres.
actions.obday = () => {
  const O = ui.ob, alive = obAlive(), bots = alive.filter((p) => p.bot);
  O.talk = []; O.sel = null;
  const bump = (target, by, from) => bots.forEach((b) => { if (b.id !== target && b.id !== from) b.sus[target] = (b.sus[target] || 0) + by; });
  for (const p of shuffled(bots)) {
    const others = alive.filter((x) => x.id !== p.id), foundOmbre = others.find((x) => p.known[x.id] === true), foundClean = others.find((x) => p.known[x.id] === false && (p.sus[x.id] || 0) > -5);
    if (p.role === "oracle" && foundOmbre) { O.talk.push([p.name, `Écoutez-moi : j'ai une certitude. ${foundOmbre.name} est une Ombre.`, "strong"]); bump(foundOmbre.id, 3, p.id); O.claimed = p.id; }
    else if (p.role === "oracle" && foundClean && Math.random() < 0.5) { O.talk.push([p.name, `Je me porte garant de ${foundClean.name}. Ne perdez pas votre voix.`, "calm"]); bump(foundClean.id, -2, p.id); p.sus[foundClean.id] = -9; }
    else {
      const pool = p.role === "ombre" ? others.filter((x) => x.role !== "ombre") : others, t = pool.sort((a, b) => (p.sus[b.id] || 0) + Math.random() * 1.5 - (p.sus[a.id] || 0) - Math.random() * 1.5)[0];
      O.talk.push([p.name, rnd(BOT_ACCUSE).replace("{x}", t.name), ""]); bump(t.id, 1, p.id); p.sus[t.id] = (p.sus[t.id] || 0) + 1;
    }
  }
  O.phase = "day"; render(); window.scrollTo(0, 0);
};
actions.obvote = (el) => {
  const O = ui.ob, alive = obAlive(), me = O.players[0], mine = el.dataset.v === "none" || !me.alive ? null : O.sel, votes = [], tally = {};
  if (me.alive && el.dataset.v !== "none" && mine === null) return;
  if (mine !== null) { votes.push([me.name, O.players[mine].name]); tally[mine] = 1; alive.filter((p) => p.bot && p.role !== "ombre").forEach((b) => (b.sus[mine] = (b.sus[mine] || 0) + 1.5)); }
  else if (me.alive) votes.push([me.name, "personne"]);
  for (const p of alive.filter((x) => x.bot)) {
    const others = alive.filter((x) => x.id !== p.id), sure = others.find((x) => p.known[x.id] === true);
    const pool = p.role === "ombre" ? others.filter((x) => x.role !== "ombre") : others.filter((x) => p.known[x.id] !== false);
    const t = sure || (pool.length ? pool : others).sort((a, b) => (p.sus[b.id] || 0) + Math.random() - (p.sus[a.id] || 0) - Math.random())[0];
    votes.push([p.name, t.name]); tally[t.id] = (tally[t.id] || 0) + 1;
  }
  const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a]), tie = top.length > 1 && tally[top[0]] === tally[top[1]], out = top.length && !tie ? O.players[Number(top[0])] : null;
  if (out) out.alive = false;
  O.info = { exiled: out, votes };
  O.phase = obWinner() ? "end" : "exile"; if (O.phase === "end") awardExtra("arena-ombres", 20, "SOC", 1);
  play("system"); render(); window.scrollTo(0, 0);
};
actions.obquit = () => { ui.ob = null; render(); };
function obView() {
  const O = ui.ob, quit = `<button class="back-link" data-action="obquit">${BACK} Quitter la partie</button>`, tag = (t) => `<div class="sys-tag">[LES OMBRES · SOLO] ${t}</div>`;
  if (O.phase === "setup") return `<div class="tool-view left om">${quit}${tag("PRÉPARATION")}<h2 class="big-title">Toi contre les bots.</h2>
    <p class="sub">Tu reçois un rôle au hasard. Les autres joueurs sont dirigés par le Système : ils accusent, se défendent, mentent et votent.</p>
    <input id="ob-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || "")}" autocomplete="off">
    <div class="ob-count"><button data-action="obcount" data-v="-1" ${O.n <= 5 ? "disabled" : ""}>−</button><div><b>${O.n}</b><small>joueurs dont toi</small></div><button data-action="obcount" data-v="1" ${O.n >= 8 ? "disabled" : ""}>+</button></div>
    <button class="btn primary" data-action="obstart">Lancer la partie</button></div>`;
  const me = O.players[0], [rn, rd, col] = OM_ROLES[me.role], alive = obAlive(), others = alive.filter((p) => p.id !== 0), mates = me.role === "ombre" ? O.players.filter((p) => p.role === "ombre" && p.id !== 0) : [];
  const roster = `<div class="om-alive">${O.players.map((p) => `<span class="${p.alive ? "" : "dead"}">${esc(p.name)}${p.id === 0 && p.name !== "Toi" ? " · toi" : ""}${!p.alive ? ` · ${OM_ROLES[p.role][0]}` : me.role === "ombre" && p.role === "ombre" && p.id ? " · Ombre" : me.known[p.id] === true ? " · Ombre" : me.known[p.id] === false ? " · sûr" : ""}</span>`).join("")}</div>`;
  const mine = `<div class="net-me" style="--rc:${col}"><small>TON RÔLE</small><b>${rn}</b>${me.alive ? "" : "<small>ÉLIMINÉ</small>"}</div>`;
  const pick = (list, action) => `<div class="om-grid">${list.map((p) => `<button class="${O.sel === p.id ? "on" : ""}" data-action="${action}" data-v="${p.id}">${esc(p.name)}</button>`).join("")}</div>`;
  if (O.phase === "role") return `<div class="tool-view left om">${quit}${tag("TON RÔLE")}<div class="om-card" style="--rc:${col}"><img src="assets/art/om-${me.role}.jpg" alt="" onerror="this.remove()"><small>TON RÔLE</small><b>${rn}</b><p>${rd}</p>${mates.length ? `<em>Ton allié dans l'ombre : ${esc(mates.map((p) => p.name).join(", "))}</em>` : ""}</div>
    ${roster}<button class="btn primary" data-action="obnight">La nuit tombe</button></div>`;
  if (O.phase === "night") {
    if (me.role === "oracle" && O.peek !== null) return `<div class="tool-view left om night">${quit}${tag(`NUIT ${O.day}`)}<div class="om-card" style="--rc:${OM_ROLES.oracle[2]}"><small>VISION DE L'ORACLE</small><b>${esc(O.players[O.peek].name)}</b><p>${O.players[O.peek].role === "ombre" ? "C'est une Ombre." : "Ce n'est pas une Ombre."}</p></div><button class="btn primary" data-action="obact">Attendre le lever du jour</button></div>`;
    const q = { ombre: "Qui fais-tu disparaître cette nuit ?", oracle: "De qui veux-tu connaître la vraie nature ?", gardien: "Qui protèges-tu cette nuit ?", chasseur: "Tu dors. Sur qui porteras-tu tes soupçons demain ?" }[me.role];
    const list = me.role === "ombre" ? others.filter((p) => p.role !== "ombre") : me.role === "gardien" ? alive.filter((p) => p.id !== O.lastGuard[0]) : me.role === "oracle" ? others.filter((p) => me.known[p.id] === undefined) : others;
    return `<div class="tool-view left om night">${quit}${tag(`NUIT ${O.day}`)}${mine}<h2 class="j-prompt">${q}</h2>${pick(list.length ? list : others, "obsel")}<button class="btn primary" data-action="obact" ${O.sel === null ? "disabled" : ""}>Valider</button></div>`;
  }
  if (O.phase === "dawn") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day}`)}<div class="om-card" style="--rc:${O.info.dead ? "#f43f5e" : "#4ade80"}"><small>CETTE NUIT</small><b>${O.info.dead ? esc(O.info.dead.name) : "Personne"}</b><p>${O.info.dead ? `a été emporté par les Ombres. Son rôle : ${OM_ROLES[O.info.dead.role][0]}.` : O.info.saved ? "n'a disparu. Le Gardien a protégé la bonne personne." : "n'a disparu."}</p></div>
    ${roster}<button class="btn primary" data-action="obday">Écouter le débat</button></div>`;
  if (O.phase === "day") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day} · DÉBAT`)}${mine}
    <div class="ob-talk">${O.talk.map(([n, t, k]) => `<p class="${k}"><b>${esc(n)}</b>${esc(t)}</p>`).join("")}</div>${roster}
    ${me.alive ? `<h2 class="j-prompt">Contre qui votes-tu ? Ton vote influence les autres.</h2>${pick(others, "obsel")}<button class="btn primary" data-action="obvote" data-v="pick" ${O.sel === null ? "disabled" : ""}>Voter</button><button class="btn ghost" data-action="obvote" data-v="none">Je m'abstiens</button>`
      : `<p class="sub">Tu es éliminé. Tu regardes la suite.</p><button class="btn primary" data-action="obvote" data-v="none">Voir le vote</button>`}</div>`;
  if (O.phase === "exile") return `<div class="tool-view left om">${quit}${tag(`JOUR ${O.day} · VOTE`)}<div class="om-card" style="--rc:${O.info.exiled ? OM_ROLES[O.info.exiled.role][2] : "#94a3b8"}"><small>LE GROUPE A DÉCIDÉ</small><b>${O.info.exiled ? esc(O.info.exiled.name) : "Personne"}</b><p>${O.info.exiled ? `est éliminé. Son rôle était : ${OM_ROLES[O.info.exiled.role][0]}.` : "n'est éliminé : égalité des voix."}</p></div>
    <div class="net-votes">${O.info.votes.map(([a, b]) => `<p><b>${esc(a)}</b> a voté ${esc(b)}</p>`).join("")}</div><button class="btn primary" data-action="obnight">La nuit tombe</button></div>`;
  const w = obWinner(), won = (w === "ombres") === (me.role === "ombre");
  return `<div class="tool-view left om">${tag("FIN DE PARTIE")}<h2 class="big-title">${won ? "Victoire." : "Défaite."}</h2>
    <p class="sub">${w === "ombres" ? "Les Ombres ont pris le dessus." : "Toutes les Ombres ont été démasquées."} Tu jouais ${rn}. +20 XP de Lien, une fois par jour.</p>
    <div class="om-roles">${O.players.map((p) => `<div class="${p.alive ? "" : "dead"}" style="--rc:${OM_ROLES[p.role][2]}"><b>${esc(p.name)}${p.id === 0 && p.name !== "Toi" ? " · toi" : ""}</b><small>${OM_ROLES[p.role][0]}</small></div>`).join("")}</div>
    <button class="btn primary" data-action="obsetup">Rejouer</button><button class="btn ghost" data-action="obquit">Retour</button></div>`;
}
