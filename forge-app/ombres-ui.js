// ---------- Les Ombres (solo) : interface de jeu de soirée, inspirée des applis de jeux entre amis ----------
// Avatars ronds, couleurs par phase, débat en bulles de discussion, votes visibles, cartes de rôle.
// Seul l'affichage change : les règles et les actions restent celles de games.js et stage.js.
const obAv = (p, cast, cls = "") => `<span class="ob-av ${cls}" style="background-image:url(assets/art/char-${cast[p.id]}.png)"></span>`;
const OB_ROLE_ICO = { ombre: "blade", oracle: "eye", gardien: "shield", chasseur: "target" };
function obCast() { const O = ui.ob; return (O.cast = O.cast || castOf(O.players, 0)); }
function obKnownTag(p, me) {
  if (!p.alive || ui.ob.phase === "end") return [OM_ROLES[p.role][0], OM_ROLES[p.role][2]];
  if (p.id === 0) return [OM_ROLES[me.role][0], OM_ROLES[me.role][2]];
  if ((me.role === "ombre" && p.role === "ombre") || me.known[p.id] === true) return ["Ombre", OM_ROLES.ombre[2]];
  if (me.known[p.id] === false) return ["Sûr", "#4ade80"];
  return null;
}
function obGrid(opts = {}) {
  const O = ui.ob, me = O.players[0], cast = obCast(), pick = opts.pick, votes = opts.votes || {};
  return `<div class="ob-grid">${O.players.map((p) => {
    const tag = obKnownTag(p, me), can = pick && pick.has(p.id) && p.alive, sel = O.sel === p.id && can;
    const cls = [p.alive ? "" : "dead", can ? "can" : "", sel ? "sel" : "", opts.speaker === p.id ? "talk" : "", opts.fx && opts.fx.id === p.id ? "fx-" + opts.fx.kind : "", O.asking && can ? "asking" : ""].join(" ");
    return `<button class="ob-p ${cls}" ${can ? `data-action="obsel" data-v="${p.id}"` : "disabled"}>${obAv(p, cast)}
      ${sel ? `<i class="ob-check">${ico("check")}</i>` : ""}${votes[p.id] ? `<i class="ob-votes">${votes[p.id]}</i>` : ""}${p.alive ? "" : `<i class="ob-cross"></i>`}
      <b>${p.id === 0 ? (p.name === "Toi" ? "Toi" : `${esc(p.name)} (toi)`) : esc(p.name)}</b>${tag ? `<em style="--tc:${tag[1]}">${esc(tag[0])}</em>` : p.bot && OB_TEMPER[p.name] ? `<small>${OB_TEMPER[p.name]}</small>` : ""}</button>`;
  }).join("")}</div>`;
}
function obTop(label, night) {
  const O = ui.ob, me = O.players[0], [rn, , col] = OM_ROLES[me.role];
  return `<div class="ob-top"><button class="ob-x" data-action="obquit" aria-label="Quitter">✕</button>
    <span class="ob-phase ${night ? "night" : "day"}">${ico(night ? "sleep" : "light")} ${label}</span>
    <span class="ob-me" style="--rc:${col}">${ico(OB_ROLE_ICO[me.role])} ${rn}</span></div>`;
}
const obBanner = (night, title, sub) => `<div class="ob-banner ${night ? "night" : "day"}"><img src="assets/art/om-bg-${night ? "night" : "day"}.jpg" alt=""><div><b>${title}</b>${sub ? `<span>${sub}</span>` : ""}</div></div>`;
const obCta = (inner) => `<div class="ob-cta">${inner}</div>`;
function obChat(lines, typing) {
  const O = ui.ob, cast = obCast();
  return `<div class="ob-chat">${lines.map(([n, t, k]) => { const p = O.players.find((x) => x.name === n); return `<div class="ob-msg ${k}">${p ? obAv(p, cast, "sm") : ""}<div><b>${esc(n)}</b><p>${esc(t)}</p></div></div>`; }).join("")}
    ${typing ? `<div class="ob-msg typing">${obAv(typing, cast, "sm")}<div><b>${esc(typing.name)}</b><p><i></i><i></i><i></i></p></div></div>` : ""}</div>`;
}

obView = function () {
  const O = ui.ob, cast = O.players ? obCast() : null;
  if (O.phase === "setup") {
    const preview = BOT_NAMES.slice(0, O.n - 1).map((n, i) => `<span class="ob-av" style="background-image:url(assets/art/char-${CHAR_OF_NAME[n] || "sora"}.png)"></span>`).join("");
    return `<div class="tool-view left obx"><div class="ob-top"><button class="ob-x" data-action="obquit" aria-label="Quitter">✕</button><span class="ob-phase night">${ico("people")} PRÉPARATION</span><span></span></div>
      ${obBanner(true, "Les Ombres", "Toi contre le village. Ils accusent, mentent et votent.")}
      <div class="ob-setup"><div class="ob-lineup"><span class="ob-av" style="background-image:url(assets/art/char-hero.png)"></span>${preview}</div>
        <input id="ob-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || "")}" autocomplete="off">
        <div class="ob-count"><button data-action="obcount" data-v="-1" ${O.n <= 5 ? "disabled" : ""}>−</button><div><b>${O.n}</b><small>joueurs dont toi</small></div><button data-action="obcount" data-v="1" ${O.n >= 8 ? "disabled" : ""}>+</button></div>
        <div class="ob-rolelist">${Object.entries(OM_ROLES).map(([k, [n, , c]]) => `<span style="--rc:${c}">${ico(OB_ROLE_ICO[k])} ${n}</span>`).join("")}</div></div>
      ${obCta(`<button class="btn primary ob-go" data-action="obstart">Lancer la partie</button>`)}</div>`;
  }
  const me = O.players[0], alive = obAlive(), others = alive.filter((p) => p.id !== 0), mates = me.role === "ombre" ? O.players.filter((p) => p.role === "ombre" && p.id !== 0) : [];
  const [rn, rd, rc] = OM_ROLES[me.role];
  if (O.phase === "role") return `<div class="tool-view left obx">${obTop("TON RÔLE", true)}
    <div class="ob-rolecard" style="--rc:${rc}"><img src="assets/art/om-${me.role}.jpg" alt="" onerror="this.remove()"><div class="ob-rc-body"><small>TU ES</small><b>${rn}</b><p>${esc(rd)}</p>${mates.length ? `<em>Ton allié dans l'ombre : ${esc(mates.map((p) => p.name).join(", "))}</em>` : ""}</div></div>
    ${obGrid()}${obCta(`<button class="btn primary ob-go" data-action="obnight">${ico("sleep")} La nuit tombe</button>`)}</div>`;
  if (O.phase === "night") {
    if (me.role === "oracle" && O.peek !== null) { const t = O.players[O.peek], bad = t.role === "ombre";
      return `<div class="tool-view left obx">${obTop(`NUIT ${O.day}`, true)}${obBanner(true, "Vision de l'Oracle", "")}
        <div class="ob-reveal" style="--rc:${bad ? OM_ROLES.ombre[2] : "#4ade80"}">${obAv(t, cast, "xl")}<b>${esc(t.name)}</b><span>${bad ? "est une Ombre." : "n'est pas une Ombre."}</span></div>
        ${obCta(`<button class="btn primary ob-go" data-action="obact">Attendre le lever du jour</button>`)}</div>`; }
    const q = { ombre: "Qui fais-tu disparaître ?", oracle: "Qui veux-tu sonder ?", gardien: "Qui protèges-tu ?", chasseur: "Sur qui portes-tu tes soupçons ?" }[me.role];
    const list = me.role === "ombre" ? others.filter((p) => p.role !== "ombre") : me.role === "gardien" ? alive.filter((p) => p.id !== O.lastGuard[0]) : me.role === "oracle" ? others.filter((p) => me.known[p.id] === undefined) : others;
    const pick = new Set((list.length ? list : others).map((p) => p.id)), target = O.sel !== null ? O.players[O.sel] : null;
    if (!me.alive) return `<div class="tool-view left obx">${obTop(`NUIT ${O.day}`, true)}${obBanner(true, "Tu observes en silence", "Les autres agissent dans l'ombre.")}${obGrid()}${obCta(`<button class="btn primary ob-go" data-action="obact">Voir le matin</button>`)}</div>`;
    return `<div class="tool-view left obx">${obTop(`NUIT ${O.day}`, true)}${obBanner(true, q, "Touche un joueur pour le choisir.")}${obGrid({ pick })}
      ${obCta(`<button class="btn primary ob-go" data-action="obact" ${O.sel === null ? "disabled" : ""}>${target ? `${me.role === "ombre" ? "Viser" : me.role === "gardien" ? "Protéger" : me.role === "oracle" ? "Sonder" : "Soupçonner"} ${esc(target.name)}` : "Choisis un joueur"}</button>`)}</div>`;
  }
  if (O.phase === "dawn") { const D = O.info.dead;
    return `<div class="tool-view left obx">${obTop(`JOUR ${O.day}`, false)}${obBanner(false, "Le jour se lève", "")}
      <div class="ob-reveal ${D ? "dead" : ""}" style="--rc:${D ? OM_ROLES[D.role][2] : "#4ade80"}">${D ? `${obAv(D, cast, "xl")}<b>${esc(D.name)}</b><span>a été emporté cette nuit. C'était <strong>${OM_ROLES[D.role][0]}</strong>.</span>` : `<span class="ob-safe">${ico("shield")}</span><b>Personne</b><span>${O.info.saved ? "Le Gardien a protégé la bonne personne." : "n'a disparu cette nuit."}</span>`}</div>
      ${obGrid({ fx: D ? { id: D.id, kind: "kill" } : null })}${obCta(`<button class="btn primary ob-go" data-action="obday">${ico("chat")} Ouvrir le débat</button>`)}</div>`; }
  if (O.phase === "day") {
    if (O.talkI === undefined) O.talkI = 0;
    const done = O.talkI >= O.talk.length;
    if (!done && !obTalkTick) obTalkRun();
    const shown = O.talk.slice(0, Math.min(O.talk.length, O.talkI)), next = !done ? O.players.find((p) => p.name === O.talk[O.talkI][0]) : null;
    const speaker = next && next.id;
    const ask = me.alive && done ? (O.asked === O.day && O.answer ? `<div class="ob-msg ask">${obAv(O.players[O.answer.id], cast, "sm")}<div><b>${esc(O.players[O.answer.id].name)} · à toi seul</b><p>${esc(O.answer.text)}</p><em>Il peut mentir.</em></div></div>`
      : O.asking ? `<p class="ob-hint">Touche le villageois à interroger. <button class="link" data-action="obask">Annuler</button></p>` : `<button class="ob-ask" data-action="obask">${ico("eye")} Interroger un villageois en privé</button>`) : "";
    const votePick = me.alive && done ? new Set(others.map((p) => p.id)) : null, target = O.sel !== null && votePick ? O.players[O.sel] : null;
    return `<div class="tool-view left obx">${obTop(`JOUR ${O.day} · DÉBAT`, false)}${obGrid({ pick: votePick, speaker })}
      ${obChat([...shown, ...(done ? [] : [])], next)}${ask}
      ${done ? "" : `<button class="link ob-skip" data-action="obskip">Passer le débat</button>`}
      ${(O.journal || []).length ? `<details class="ob-journal"><summary>${ico("book")} Journal des indices · ${O.journal.length}</summary>${O.journal.map((l) => `<p>${esc(l)}</p>`).join("")}</details>` : ""}
      ${done ? obCta(me.alive ? `<button class="btn ghost ob-abst" data-action="obvote" data-v="none">S'abstenir</button><button class="btn primary ob-go danger" data-action="obvote" data-v="pick" ${target && !O.asking ? "" : "disabled"}>${target && !O.asking ? `Voter contre ${esc(target.name)}` : "Touche un suspect"}</button>` : `<button class="btn primary ob-go" data-action="obvote" data-v="none">Voir le vote</button>`) : ""}</div>`;
  }
  if (O.phase === "exile") {
    const X = O.info.exiled, tally = {};
    for (const [, b] of O.info.votes) { const t = O.players.find((p) => p.name === b); if (t) tally[t.id] = (tally[t.id] || 0) + 1; }
    return `<div class="tool-view left obx">${obTop(`JOUR ${O.day} · VOTE`, false)}
      <div class="ob-reveal ${X ? "dead" : ""}" style="--rc:${X ? OM_ROLES[X.role][2] : "#94a3b8"}">${X ? `${obAv(X, cast, "xl")}<b>${esc(X.name)}</b><span>est exilé. C'était <strong>${OM_ROLES[X.role][0]}</strong>.</span>` : `<b>Égalité</b><span>Personne n'est exilé aujourd'hui.</span>`}</div>
      ${obGrid({ votes: tally, fx: X ? { id: X.id, kind: "exile" } : null })}
      <div class="ob-ballots">${O.info.votes.map(([a, b]) => { const pa = O.players.find((p) => p.name === a), pb = O.players.find((p) => p.name === b); return `<span>${pa ? obAv(pa, cast, "xs") : ""}${ico("arrow")}${pb ? obAv(pb, cast, "xs") : `<em>personne</em>`}</span>`; }).join("")}</div>
      ${obCta(`<button class="btn primary ob-go" data-action="obnight">${ico("sleep")} La nuit tombe</button>`)}</div>`;
  }
  const w = obWinner(), won = (w === "ombres") === (me.role === "ombre");
  return `<div class="tool-view left obx">${obTop("FIN DE PARTIE", w === "ombres")}
    <div class="ob-end ${won ? "won" : "lost"}"><small>${w === "ombres" ? "LES OMBRES L'EMPORTENT" : "LE VILLAGE EST LIBÉRÉ"}</small><b>${won ? "Victoire" : "Défaite"}</b><span>Tu jouais ${rn}. +20 XP de Lien, une fois par jour.</span></div>
    <div class="ob-cards">${O.players.map((p) => `<div class="ob-card ${p.alive ? "" : "dead"}" style="--rc:${OM_ROLES[p.role][2]}">${obAv(p, cast)}<b>${p.id === 0 ? "Toi" : esc(p.name)}</b><em>${ico(OB_ROLE_ICO[p.role])} ${OM_ROLES[p.role][0]}</em></div>`).join("")}</div>
    ${obCta(`<button class="btn ghost" data-action="obquit">Retour</button><button class="btn primary ob-go" data-action="obsetup">Rejouer</button>`)}</div>`;
};
// Pendant le débat, la discussion suit le dernier message comme dans une messagerie.
const obRenderScroll = window.render;
window.render = function (...a) {
  const r = obRenderScroll.apply(this, a);
  if (ui.ob && ui.ob.phase === "day" && ui.ob.talkI > 0 && ui.ob.talkI <= ui.ob.talk.length) { const m = document.querySelector(".ob-chat .ob-msg:last-child"); if (m) m.scrollIntoView({ block: "nearest", behavior: state && state.calm ? "auto" : "smooth" }); }
  return r;
};

// ===== Même interface pour les modes « un seul téléphone » et « en ligne » =====
// Grille d'avatars générique : ids numériques (un téléphone) ou textes (en ligne).
function plGrid(players, cast, o = {}) {
  return `<div class="ob-grid">${players.map((p) => {
    const can = o.pick && o.pick.has(p.id) && p.alive, sel = o.sel !== null && o.sel !== undefined && String(o.sel) === String(p.id) && can, tag = o.tag ? o.tag(p) : null;
    const cls = [p.alive ? "" : "dead", can ? "can" : "", sel ? "sel" : "", o.fx && String(o.fx.id) === String(p.id) ? "fx-" + o.fx.kind : "", o.me !== undefined && String(o.me) === String(p.id) ? "me" : ""].join(" ");
    return `<button class="ob-p ${cls}" ${can ? `data-action="${o.action}" data-v="${p.id}"` : "disabled"}>${obAv(p, cast)}
      ${sel ? `<i class="ob-check">${ico("check")}</i>` : ""}${o.votes && o.votes[p.id] ? `<i class="ob-votes">${o.votes[p.id]}</i>` : ""}${p.alive ? "" : `<i class="ob-cross"></i>`}
      <b>${esc(p.name)}</b>${tag ? `<em style="--tc:${tag[1]}">${esc(tag[0])}</em>` : ""}</button>`;
  }).join("")}</div>`;
}
const plTop = (label, night, quit, role) => `<div class="ob-top"><button class="ob-x" data-action="${quit}" aria-label="Quitter">✕</button>
  <span class="ob-phase ${night ? "night" : "day"}">${ico(night ? "sleep" : "light")} ${label}</span>${role ? `<span class="ob-me" style="--rc:${OM_ROLES[role][2]}">${ico(OB_ROLE_ICO[role])} ${OM_ROLES[role][0]}</span>` : "<span></span>"}</div>`;
const plRoleCard = (role, mates) => `<div class="ob-rolecard" style="--rc:${OM_ROLES[role][2]}"><img src="assets/art/om-${role}.jpg" alt="" onerror="this.remove()"><div class="ob-rc-body"><small>TU ES</small><b>${OM_ROLES[role][0]}</b><p>${esc(OM_ROLES[role][1])}</p>${mates && mates.length ? `<em>Ton allié dans l'ombre : ${esc(mates.join(", "))}</em>` : ""}</div></div>`;
const plReveal = (p, cast, text, color) => `<div class="ob-reveal ${p ? "dead" : ""}" style="--rc:${color}">${p ? `${obAv(p, cast, "xl")}<b>${esc(p.name)}</b>` : `<span class="ob-safe">${ico("shield")}</span><b>Personne</b>`}<span>${text}</span></div>`;
const plPass = (p, cast, label, action) => `<div class="ob-pass">${obAv(p, cast, "xl")}<small>PASSE LE TÉLÉPHONE À</small><b>${esc(p.name)}</b><span>Les autres ne regardent pas l'écran.</span></div>${obCta(`<button class="btn primary ob-go" data-action="${action}">${label}</button>`)}`;
const plEnd = (players, cast, w) => `<div class="ob-end ${w === "ombres" ? "lost" : "won"}"><small>FIN DE PARTIE</small><b>${w === "ombres" ? "Les Ombres gagnent" : "Le village gagne"}</b><span>${w === "ombres" ? "Elles sont aussi nombreuses que les autres." : "Toutes les Ombres ont été démasquées."} +20 XP de Lien, une fois par jour.</span></div>
  <div class="ob-cards">${players.map((p) => { const r = p.role || "chasseur"; return `<div class="ob-card ${p.alive ? "" : "dead"}" style="--rc:${OM_ROLES[r][2]}">${obAv(p, cast)}<b>${esc(p.name)}</b><em>${ico(OB_ROLE_ICO[r])} ${OM_ROLES[r][0]}</em></div>`; }).join("")}</div>`;
const roleTag = (p) => (p.role ? [OM_ROLES[p.role][0], OM_ROLES[p.role][2]] : null);

// ----- Un seul téléphone -----
omView = function () {
  const O = ui.om;
  if (O.phase === "setup") {
    const chars = omChars(), lineup = "";
    return `<div class="tool-view left obx">${plTop("PRÉPARATION", true, "omquit")}${obBanner(true, "Qui joue ce soir ?", "De 5 à 10 joueurs, un seul téléphone qu'on se passe.")}
      <div class="ob-setup"><div class="ob-lineup">${lineup}</div>
        <div class="ob-names">${O.names.map((x, i) => `<div class="ob-name"><button class="ob-av sm" data-action="omchar" data-v="${i}" style="background-image:url(assets/art/char-${chars[i]}.png)" aria-label="Changer de personnage"></button><input id="om-n-${i}" class="om-name" maxlength="14" placeholder="Joueur ${i + 1}" value="${esc(x)}" autocomplete="off"></div>`).join("")}</div>
        <p class="ob-hint">Touche un visage pour choisir ton personnage.</p>
        <div class="ob-count"><button data-action="omcount" data-v="-1" ${O.names.length <= 5 ? "disabled" : ""}>−</button><div><b>${O.names.length}</b><small>joueurs</small></div><button data-action="omcount" data-v="1" ${O.names.length >= 10 ? "disabled" : ""}>+</button></div>
        <div class="ob-rolelist">${Object.entries(OM_ROLES).map(([k, [n, , c]]) => `<span style="--rc:${c}">${ico(OB_ROLE_ICO[k])} ${n}</span>`).join("")}</div></div>
      ${obCta(`<button class="btn primary ob-go" data-action="omstart">Distribuer les rôles</button>`)}</div>`;
  }
  const cast = (O.cast = O.cast || castOf(O.players, -1)), alive = omAlive(), end = O.phase === "end";
  const pub = (p) => ({ ...p, role: !p.alive || end ? p.role : null });
  const grid = (o = {}) => plGrid(O.players.map(pub), cast, { tag: roleTag, action: "omsel", sel: O.sel, ...o });
  const wrap = (label, night, body) => `<div class="tool-view left obx">${plTop(label, night, "omquit")}${body}</div>`;
  if (O.phase === "reveal") { const p = O.players[O.i];
    if (!O.shown) return wrap(`RÔLES · ${O.i + 1}/${O.players.length}`, true, plPass(p, cast, `Je suis ${esc(p.name)}, voir mon rôle`, "omshow"));
    return wrap(`RÔLES · ${O.i + 1}/${O.players.length}`, true, `${plRoleCard(p.role, p.role === "ombre" ? O.players.filter((x) => x.role === "ombre" && x.id !== p.id).map((x) => x.name) : [])}${obCta(`<button class="btn primary ob-go" data-action="omnextreveal">J'ai compris, cacher mon rôle</button>`)}`); }
  if (O.phase === "night") {
    const me = O.players[O.order[O.i]], others = alive.filter((p) => p.id !== me.id), label = `NUIT ${O.day} · ${O.i + 1}/${O.order.length}`;
    if (!O.shown) return wrap(label, true, plPass(me, cast, `Je suis ${esc(me.name)}`, "omshow"));
    if (me.role === "oracle" && O.peek !== null) { const t = O.players[O.peek], bad = t.role === "ombre";
      return wrap(label, true, `${obBanner(true, "Vision de l'Oracle", "")}<div class="ob-reveal" style="--rc:${bad ? OM_ROLES.ombre[2] : "#4ade80"}">${obAv(t, cast, "xl")}<b>${esc(t.name)}</b><span>${bad ? "est une Ombre." : "n'est pas une Ombre."}</span></div>${obCta(`<button class="btn primary ob-go" data-action="omact">Cacher et passer le téléphone</button>`)}`); }
    let q, list = others, verb = "Choisir";
    if (me.role === "ombre") { q = "Qui les Ombres font-elles disparaître ?"; list = others.filter((p) => p.role !== "ombre"); verb = "Viser"; }
    else if (me.role === "oracle") { q = "De qui veux-tu connaître la nature ?"; verb = "Sonder"; }
    else if (me.role === "gardien") { q = "Qui protèges-tu cette nuit ?"; list = alive.filter((p) => p.id !== O.lastGuard); verb = "Protéger"; }
    else { q = "Qui soupçonnes-tu le plus ?"; verb = "Soupçonner"; }
    const picks = me.role === "ombre" ? Object.entries(O.votes || {}).filter(([k]) => Number(k) !== me.id).map(([k, v]) => `${O.players[k].name} vise ${O.players[v].name}`) : [];
    const t = O.sel !== null ? O.players[O.sel] : null;
    return wrap(label, true, `${obBanner(true, q, me.role === "chasseur" ? "Ton choix reste secret : il sert à cacher ton rôle." : "Touche un joueur pour le choisir.")}${picks.length ? `<p class="ob-hint">${esc(picks.join(" · "))}</p>` : ""}
      ${grid({ pick: new Set(list.map((p) => p.id)) })}${obCta(`<button class="btn primary ob-go" data-action="omact" ${O.sel === null ? "disabled" : ""}>${t ? `${verb} ${esc(t.name)}` : "Choisis un joueur"}</button>`)}`);
  }
  if (O.phase === "dawn") return wrap(`JOUR ${O.day}`, false, `${obBanner(false, "Le jour se lève", "Lisez ce qui s'est passé à voix haute.")}${plReveal(O.dead, cast, O.dead ? `a été emporté cette nuit. C'était <strong>${OM_ROLES[O.dead.role][0]}</strong>.` : O.saved ? "n'a disparu : le Gardien a protégé la bonne personne." : "n'a disparu cette nuit.", O.dead ? OM_ROLES[O.dead.role][2] : "#4ade80")}
    ${grid({ fx: O.dead ? { id: O.dead.id, kind: "kill" } : null })}${obCta(`<button class="btn primary ob-go" data-action="omday">${ico("chat")} Ouvrir le débat</button>`)}`);
  if (O.phase === "day") return wrap(`JOUR ${O.day} · DÉBAT`, false, `${obBanner(false, "Qui ment ?", "Accusez, défendez-vous, bluffez. Les éliminés se taisent.")}${grid()}
    ${O.timer ? `<div class="ob-timer"><b id="om-timer">3:00</b><small>de débat</small></div>` : `<button class="ob-ask" data-action="omtimer">${ico("timer")} Lancer 3 minutes de débat</button>`}
    ${obCta(`<button class="btn primary ob-go danger" data-action="omvote">Passer au vote</button>`)}`);
  if (O.phase === "vote") { const t = O.sel !== null ? O.players[O.sel] : null;
    return wrap(`JOUR ${O.day} · VOTE`, false, `${obBanner(false, "Votez à main levée", "Touchez le joueur que le groupe élimine.")}${grid({ pick: new Set(alive.map((p) => p.id)) })}
      ${obCta(`<button class="btn ghost ob-abst" data-action="omexile" data-v="none">Égalité</button><button class="btn primary ob-go danger" data-action="omexile" data-v="pick" ${t ? "" : "disabled"}>${t ? `Éliminer ${esc(t.name)}` : "Touchez un joueur"}</button>`)}`); }
  if (O.phase === "exile") return wrap(`JOUR ${O.day}`, false, `${plReveal(O.exiled, cast, O.exiled ? `est éliminé. C'était <strong>${OM_ROLES[O.exiled.role][0]}</strong>.` : "n'est éliminé aujourd'hui.", O.exiled ? OM_ROLES[O.exiled.role][2] : "#94a3b8")}
    ${grid({ fx: O.exiled ? { id: O.exiled.id, kind: "exile" } : null })}${obCta(`<button class="btn primary ob-go" data-action="omnight">${ico("sleep")} La nuit tombe</button>`)}`);
  return wrap("FIN DE PARTIE", omWinner() === "ombres", `${plEnd(O.players, cast, omWinner())}${obCta(`<button class="btn ghost" data-action="omquit">Retour</button><button class="btn primary ob-go" data-action="omsetup">Rejouer</button>`)}`);
};

// ----- En ligne -----
actions.netabst = () => { net.sel = "none"; actions.netact(); };
netView = function () {
  const S = net.s && net.s.phase !== "lobby" ? net.s : null;
  if (!net.ch) return `<div class="tool-view left obx">${plTop("EN LIGNE", true, "netquit")}${obBanner(true, "Jouer à distance", "Chacun sur son téléphone, de 4 à 10 joueurs.")}
    ${net.err ? `<p class="net-err">${esc(net.err)}</p>` : ""}<div class="ob-setup">
    <input id="net-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || "")}" autocomplete="off">
    <button class="btn primary ob-go" data-action="netcreate">Créer un salon</button>
    <div class="net-join"><input id="net-code" class="om-name" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="btn ghost" data-action="netjoin">Rejoindre</button></div>
    <p class="sub small">Pour débattre, utilisez la discussion du jeu ou un appel de groupe.</p></div></div>`;
  if (!S) {
    const lob = net.lobby.map((p) => ({ id: p.id, name: p.name, alive: true })), cast = castOf(lob, net.me && net.me.id);
    return `<div class="tool-view left obx">${plTop("SALON", true, "netquit")}<div class="ob-code"><small>CODE DU SALON</small><b>${net.code}</b><span>${net.host ? "Donne ce code aux autres joueurs." : net.err ? esc(net.err) : "En attente du lancement par l'hôte."}</span></div>
      ${lob.length ? plGrid(lob, cast, { tag: (p) => (net.lobby.find((x) => x.id === p.id) || {}).host ? ["Hôte", "#ffd36b"] : null, me: net.me && net.me.id }) : `<p class="ob-hint">Connexion…</p>`}
      ${net.host ? obCta(`<button class="btn primary ob-go" data-action="netstart" ${net.lobby.length < 4 ? "disabled" : ""}>${net.lobby.length < 4 ? `Encore ${4 - net.lobby.length} joueur${4 - net.lobby.length > 1 ? "s" : ""}` : `Lancer à ${Math.min(10, net.lobby.length)}`}</button>`) : ""}</div>`;
  }
  const cast = (net.cast = net.cast && net.castFor === S.players.map((p) => p.id).join() ? net.cast : castOf(S.players, net.me.id)); net.castFor = S.players.map((p) => p.id).join();
  const me = S.players.find((p) => p.id === net.me.id), alive = S.players.filter((p) => p.alive), dead = !me || !me.alive, role = net.role || "chasseur";
  const tag = (p) => (p.role ? [OM_ROLES[p.role][0], OM_ROLES[p.role][2]] : role === "ombre" && net.mates.includes(p.name) ? ["Ombre", OM_ROLES.ombre[2]] : null);
  const grid = (o = {}) => plGrid(S.players, cast, { tag, action: "netsel", sel: net.sel, me: net.me.id, ...o });
  const host = (label, danger) => (net.host ? obCta(`<button class="btn primary ob-go ${danger ? "danger" : ""}" data-action="netnext">${label}</button>`) : `<p class="ob-hint">L'hôte fait avancer la partie.</p>`);
  const waitBox = `<div class="ob-wait"><b>${S.done}/${S.total}</b><span>joueurs ont choisi</span>${net.host ? `<button class="link" data-action="netnext">Forcer la suite sans attendre</button>` : ""}</div>`;
  const night = S.phase === "night" || S.phase === "roles", names = { roles: "RÔLES", night: `NUIT ${S.day}`, dawn: `JOUR ${S.day}`, day: `JOUR ${S.day} · DÉBAT`, vote: `JOUR ${S.day} · VOTE`, exile: `JOUR ${S.day}`, end: "FIN DE PARTIE" };
  const wrap = (body) => `<div class="tool-view left obx">${plTop(names[S.phase], night, "netquit", S.phase === "end" ? null : role)}${body}<p class="ob-room">Salon ${net.code}</p></div>`;
  const pickCta = (verb, none) => { const t = net.sel && net.sel !== "none" ? S.players.find((p) => p.id === net.sel) : null;
    return obCta(`${none ? `<button class="btn ghost ob-abst" data-action="netabst">S'abstenir</button>` : ""}<button class="btn primary ob-go ${S.phase === "vote" ? "danger" : ""}" data-action="netact" ${t ? "" : "disabled"}>${t ? `${verb} ${esc(t.name)}` : "Touche un joueur"}</button>`); };
  if (S.phase === "roles") return wrap(`${plRoleCard(role, net.mates)}${grid()}${host(`${ico("sleep")} Tout le monde a lu : la nuit tombe`)}`);
  if (S.phase === "night") {
    if (dead) return wrap(`${obBanner(true, "Tu observes en silence", "")}${grid()}${waitBox}`);
    if (net.sent) return wrap(`${net.peek ? `<div class="ob-reveal" style="--rc:${net.peek.ombre ? OM_ROLES.ombre[2] : "#4ade80"}"><b>${esc(net.peek.name)}</b><span>${net.peek.ombre ? "est une Ombre." : "n'est pas une Ombre."}</span></div>` : obBanner(true, "Choix enregistré", "Les autres finissent leur nuit.")}${net.picks.length ? `<p class="ob-hint">${esc(net.picks.join(" · "))}</p>` : ""}${grid()}${waitBox}`);
    const others = alive.filter((p) => p.id !== net.me.id);
    const [q, list, verb] = role === "ombre" ? ["Qui fais-tu disparaître ?", others.filter((p) => !net.mates.includes(p.name)), "Viser"] : role === "oracle" ? ["Qui veux-tu sonder ?", others, "Sonder"] : role === "gardien" ? ["Qui protèges-tu ?", alive, "Protéger"] : ["Qui soupçonnes-tu le plus ?", others, "Soupçonner"];
    return wrap(`${obBanner(true, q, "Touche un joueur pour le choisir.")}${net.picks.length ? `<p class="ob-hint">${esc(net.picks.join(" · "))}</p>` : ""}${grid({ pick: new Set(list.map((p) => p.id)) })}${pickCta(verb)}`);
  }
  if (S.phase === "dawn") { const D = S.players.find((p) => p.name === S.info.dead);
    return wrap(`${obBanner(false, "Le jour se lève", "")}${plReveal(D, cast, D ? `a été emporté cette nuit. C'était <strong>${OM_ROLES[S.info.deadRole][0]}</strong>.` : S.info.saved ? "n'a disparu : le Gardien a protégé la bonne personne." : "n'a disparu cette nuit.", D ? OM_ROLES[S.info.deadRole][2] : "#4ade80")}${grid({ fx: D ? { id: D.id, kind: "kill" } : null })}${host(`${ico("chat")} Ouvrir le débat`)}`); }
  if (S.phase === "day") {
    const chat = net.chat.map((c) => { const p = S.players.find((x) => x.name === c.name); return `<div class="ob-msg ${c.name === net.me.name ? "mine" : ""}">${p ? obAv(p, cast, "sm") : ""}<div><b>${esc(c.name)}</b><p>${esc(c.text)}</p></div></div>`; }).join("");
    return wrap(`${grid()}<div class="ob-chat net-chat">${chat || `<p class="ob-hint">Accusez, défendez-vous, bluffez. Les messages s'affichent ici.</p>`}</div>
      ${dead ? `<p class="ob-hint">Les joueurs éliminés ne parlent plus.</p>` : `<div class="ob-input"><input id="net-msg" class="om-name" maxlength="200" placeholder="Ton message" autocomplete="off"><button class="btn primary" data-action="netchat">${ico("arrow")}</button></div>`}${host("Passer au vote", true)}`);
  }
  if (S.phase === "vote") {
    if (dead) return wrap(`${obBanner(false, "Tu ne votes plus", "")}${grid()}${waitBox}`);
    if (net.sent) return wrap(`${obBanner(false, "Vote enregistré", "Les autres votent.")}${grid()}${waitBox}`);
    return wrap(`${obBanner(false, "Qui veux-tu éliminer ?", "Touche un suspect.")}${grid({ pick: new Set(alive.filter((p) => p.id !== net.me.id).map((p) => p.id)) })}${pickCta("Voter contre", true)}`);
  }
  if (S.phase === "exile") { const X = S.players.find((p) => p.name === S.info.exiled), tally = {};
    for (const [, b] of S.info.votes || []) { const t = S.players.find((p) => p.name === b); if (t) tally[t.id] = (tally[t.id] || 0) + 1; }
    return wrap(`${plReveal(X, cast, X ? `est éliminé. C'était <strong>${OM_ROLES[S.info.exiledRole][0]}</strong>.` : "n'est éliminé : égalité des voix.", X ? OM_ROLES[S.info.exiledRole][2] : "#94a3b8")}${grid({ votes: tally, fx: X ? { id: X.id, kind: "exile" } : null })}
      <div class="ob-ballots">${(S.info.votes || []).map(([a, b]) => { const pa = S.players.find((p) => p.name === a), pb = S.players.find((p) => p.name === b); return `<span>${pa ? obAv(pa, cast, "xs") : ""}${ico("arrow")}${pb ? obAv(pb, cast, "xs") : `<em>personne</em>`}</span>`; }).join("")}</div>${host(`${ico("sleep")} La nuit tombe`)}`); }
  return wrap(`${plEnd(S.players, cast, S.winner)}${net.host ? obCta(`<button class="btn ghost" data-action="netquit">Quitter</button><button class="btn primary ob-go" data-action="netreplay">Nouvelle partie</button>`) : `<p class="ob-hint">L'hôte peut relancer une partie avec le même salon.</p>`}`);
};

// Personnage de chaque joueur, choisi à la préparation et gardé pour les parties suivantes.
const OM_ALL_CHARS = ["hero", ...CHAR_POOL];
function omChars() {
  const n = ui.om.names.length, c = (state.omChars || []).slice(0, n);
  for (let i = c.length; i < n; i++) c.push(OM_ALL_CHARS.find((x) => !c.includes(x)) || "sora");
  return (state.omChars = c);
}
actions.omchar = (el) => {
  omKeepNames();
  const i = Number(el.dataset.v), c = omChars(), k = OM_ALL_CHARS.indexOf(c[i]);
  for (let j = 1; j <= OM_ALL_CHARS.length; j++) { const nx = OM_ALL_CHARS[(k + j) % OM_ALL_CHARS.length]; if (!c.includes(nx)) { c[i] = nx; break; } }
  save(); vibrate(8); render();
};
const omStartFlat = actions.omstart;
actions.omstart = () => { const c = omChars(); omStartFlat(); ui.om.cast = Object.fromEntries(ui.om.players.map((p) => [p.id, c[p.id] || "sora"])); render(); };
