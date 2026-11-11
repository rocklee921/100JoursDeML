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
