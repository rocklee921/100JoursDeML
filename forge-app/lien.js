// ---------- Le Lien : jeu de couple, un téléphone que l'on se passe ----------
const lienState = () => (state.lien = state.lien || { chars: ["hero", "lea"], chapters: {}, pacts: [] });
const LIEN_CHARS = ["hero", "yanis", "lea", "karim", "ines", "tom", "aicha", "lucas", "fatou", "mehdi", "sora", "nora"];
const LIEN_MAX = { story: 0, guess: 30, vote: 15, riddle: 15, real: 15 };
const lienNames = () => (lo.ch && lo.names ? lo.names : duoNames());
const lienStars = (pct) => (pct >= 85 ? 3 : pct >= 60 ? 2 : pct > 0 ? 1 : 0);
const lienTitle = (n) => (n >= 9 ? "Âmes liées" : n >= 6 ? "Duo soudé" : n >= 3 ? "Équipe" : n >= 1 ? "Complices" : "Étincelle");
let lienTick = null;

actions.lienpick = (el) => { const L = lienState(), who = Number(ui.lienWho || 0); L.chars[who] = el.dataset.v; ui.lienWho = who ? 0 : 1; save(); vibrate(10); render(); };
actions.lienwho = (el) => { ui.lienWho = Number(el.dataset.v); render(); };
actions.liensetup = () => { ui.li = { setup: true }; render(); };
actions.liensave = () => {
  const a = document.getElementById("duo-a").value.trim(), b = document.getElementById("duo-b").value.trim();
  if (!a || !b) { toast("Entrez vos deux prénoms"); return; }
  actions.duonames(); ui.li = null; render();
};
actions.lienplay = (el) => {
  const c = LIEN_CHAPTERS.findIndex((x) => x.id === Number(el.dataset.v));
  ui.li = { c, s: 0, step: 0, r: 0, score: 0, max: LIEN_CHAPTERS[c].scenes.reduce((n, x) => n + LIEN_MAX[x.k], 0), agree: 0, votes: 0, guessOk: 0, guessN: 0, pact: "" };
  play("system"); render(); window.scrollTo(0, 0);
};
actions.lienquit = () => { clearInterval(lienTick); if (ui.li && ui.li.done) { ui.li = null; return render(); } if (lo.ch) loLeave(); ui.li = null; render(); };
const lienNextScene = () => { const T = ui.li, was = LIEN_CHAPTERS[T.c].scenes[T.s]; clearInterval(lienTick);
  if (was && was.pact && T.final != null) T.pact = was.opts[T.final][0];
  T.final = null; T.s++; T.step = 0; T.r = 0; T.pick = null; T.pick2 = null; T.tries = 0; T.end = null; if (T.s >= LIEN_CHAPTERS[T.c].scenes.length) lienFinish(); play("select"); render(); window.scrollTo(0, 0); };
actions.liennext = () => lienNextScene();
actions.lienstep = () => { ui.li.step++; vibrate(10); render(); window.scrollTo(0, 0); };
actions.lienchoose = (el) => {
  const T = ui.li, sc = LIEN_CHAPTERS[T.c].scenes[T.s], v = Number(el.dataset.v);
  if (sc.k === "guess") {
    if (T.step === 1) { T.pick = v; T.step = 2; }
    else if (T.step === 3) { T.pick2 = v; T.step = 4; T.guessN++; if (T.pick2 === T.pick) { T.guessOk++; T.score += 15; play("levelup"); vibrate([40, 60, 120]); } else play("error"); }
  } else if (sc.k === "vote") {
    if (T.step === 1) { T.pick = v; T.step = 2; }
    else if (T.step === 3) { T.pick2 = v; T.step = 4; T.votes++; if (T.pick === T.pick2) { T.agree++; T.score += 15; T.final = v; play("levelup"); vibrate([40, 60, 120]); } else { T.score += 5; play("system"); } }
    else if (T.step === 4) { T.final = v; T.step = 5; play("select"); }
  } else if (sc.k === "riddle") {
    if (v === sc.answer) { T.score += T.tries ? 5 : 15; T.step = 5; play("levelup"); vibrate([40, 60, 120]); }
    else { T.tries = (T.tries || 0) + 1; play("error"); vibrate([30, 40, 30]); }
  }
  render(); window.scrollTo(0, 0);
};
actions.lienguessnext = () => { const T = ui.li; if (T.r === 0) { T.r = 1; T.step = 0; T.pick = null; T.pick2 = null; render(); window.scrollTo(0, 0); } else lienNextScene(); };
actions.lientimer = () => {
  const T = ui.li, sc = LIEN_CHAPTERS[T.c].scenes[T.s]; T.end = Date.now() + sc.sec * 1000; clearInterval(lienTick);
  lienTick = setInterval(() => { const n = document.getElementById("li-t"), left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)); if (n) n.textContent = mmss(left); if (!left) { clearInterval(lienTick); vibrate([200, 100, 200]); play("levelup"); T.end = -1; render(); } }, 500);
  render();
};
actions.lienreal = () => { ui.li.score += 15; play("levelup"); vibrate([40, 60, 120]); lienNextScene(); };
function lienFinish() {
  const T = ui.li, L = lienState(), ch = LIEN_CHAPTERS[T.c], pct = Math.round((T.score / Math.max(1, T.max)) * 100), stars = lienStars(pct), prev = L.chapters[ch.id] || { stars: 0, pct: 0 };
  L.chapters[ch.id] = { stars: Math.max(prev.stars, stars), pct: Math.max(prev.pct, pct), date: today() };
  if (T.pact) L.pacts = [...(L.pacts || []).filter((x) => x !== T.pact), T.pact].slice(-6);
  T.done = { pct, stars, first: !prev.stars };
  awardExtra("arena-lien", 25, "SOC", 1); save(); play("levelup"); vibrate([40, 60, 40, 60, 160]);
}

// Scène : décor du chapitre, les deux personnages, celui qui joue est mis en avant.
function lienStage(ch, actor, mode = "") {
  const L = lienState(), names = lienNames(), chars = lo.ch && lo.chars ? lo.chars : L.chars;
  return `<div class="stage li-stage s-${mode || ch.mood}"><div class="st-bg"><img class="bg-li" src="assets/art/${ch.bg}.jpg" alt=""></div><div class="st-tint"></div><div class="st-fog"></div>
    <div class="st-ring">${[0, 1].map((i) => `<div class="st-char ${actor === i ? "talk" : actor === null || actor === undefined ? "" : "dim"}" style="left:${i ? 72 : 28}%;bottom:3%;--s:1.12;z-index:${actor === i ? 20 : 10};--d:${i * 0.8}s"><img src="assets/art/char-${chars[i] || "hero"}.png" alt="" draggable="false"><span class="st-name">${esc(names[i])}</span></div>`).join("")}</div>
    <div class="st-caption">${esc(ch.title)} · ${esc(ch.place)}</div></div>`;
}
const lienPass = (name, label) => `<div class="om-pass"><small>PASSE LE TÉLÉPHONE À</small><b>${esc(name)}</b><p class="sub">L'autre ne regarde pas l'écran.</p><button class="btn primary" data-action="lienstep">${label}</button></div>`;
const lienOpts = (opts, sel) => `<div class="li-opts">${opts.map((o, i) => `<button class="${sel === i ? "on" : ""}" data-action="lienchoose" data-v="${i}">${esc(Array.isArray(o) ? o[0] : o)}</button>`).join("")}</div>`;

function lienScene() {
  const T = ui.li, ch = LIEN_CHAPTERS[T.c], sc = ch.scenes[T.s], [A, B] = lienNames(), n = ch.scenes.length, pct = Math.round((T.score / Math.max(1, T.max)) * 100);
  const top = `<button class="back-link" data-action="lienquit">${BACK} Quitter le chapitre</button>
    <div class="li-gauge"><small>JAUGE DU LIEN</small><i><em style="width:${pct}%"></em></i><b>${pct} %</b></div>
    <div class="sys-tag">CHAPITRE ${ch.id} · SCÈNE ${T.s + 1}/${n}</div>`;
  const hidden = (i) => lienStage(ch, i, "night");
  // Deux téléphones : pas d'écran « passe le téléphone », et chacun ne voit que ce qui le concerne.
  if (lo.ch && sc.k !== "story" && sc.k !== "real") {
    while (T.step === 0 || T.step === 2) T.step++;
    const actor = T.step === 1 ? (sc.k === "guess" && T.r ? 1 : 0) : T.step === 3 ? (sc.k === "guess" && T.r ? 0 : 1) : -1;
    if (actor >= 0 && actor !== lo.me) {
      const who = [A, B][actor], verb = sc.k === "riddle" ? "lit son indice" : sc.k === "guess" && T.step === 3 ? "essaie de deviner ta réponse" : "choisit";
      return `${top}${lienStage(ch, actor)}<section class="li-card"><small>EN ATTENTE</small><b>${esc(who)} ${verb} en secret…</b><p>Ton tour arrive juste après.</p></section>`;
    }
  }
  if (sc.k === "story") return `${top}${lienStage(ch, null)}<p class="li-story">${esc(sc.text)}</p><button class="btn primary" data-action="liennext">Continuer</button>`;
  if (sc.k === "real") {
    const timer = sc.sec ? (T.end > 0 ? `<div class="cook-timer on"><b id="li-t">${mmss(Math.max(0, Math.ceil((T.end - Date.now()) / 1000)))}</b><small>ensemble</small></div>` : T.end === -1 ? `<p class="li-ok">${ico("check")} Temps écoulé.</p>` : `<button class="cook-timer" data-action="lientimer">${ico("timer")} Lancer le minuteur · ${mmss(sc.sec)}</button>`) : "";
    return `${top}${lienStage(ch, null)}<section class="li-card real"><small>DÉFI À DEUX, POUR DE VRAI</small><b>${esc(sc.title)}</b><p>${esc(sc.text)}</p></section>${timer}<button class="btn primary" data-action="lienreal">C'est fait, ensemble</button>`;
  }
  if (sc.k === "guess") {
    const ans = T.r ? 1 : 0, gue = T.r ? 0 : 1, an = [A, B][ans], gn = [A, B][gue];
    if (T.step === 0) return `${top}${hidden(ans)}${lienPass(an, `Je suis ${an}`)}`;
    if (T.step === 1) return `${top}${lienStage(ch, ans)}<section class="li-card"><small>${esc(an).toUpperCase()} RÉPOND EN SECRET</small><b>${esc(sc.q)}…</b></section>${lienOpts(sc.opts)}`;
    if (T.step === 2) return `${top}${hidden(gue)}${lienPass(gn, `Je suis ${gn}`)}`;
    if (T.step === 3) return `${top}${lienStage(ch, gue)}<section class="li-card"><small>${esc(gn).toUpperCase()} DEVINE</small><b>Selon toi, qu'a répondu ${esc(an)} ? « ${esc(sc.q)}… »</b></section>${lienOpts(sc.opts)}`;
    const ok = T.pick === T.pick2;
    return `${top}${lienStage(ch, null)}<section class="li-card ${ok ? "win" : ""}"><small>${ok ? "VOUS VOUS CONNAISSEZ BIEN · +15" : "PAS CETTE FOIS"}</small><b>${esc(an)} a répondu : ${esc(sc.opts[T.pick])}</b><p>${ok ? `${esc(gn)} l'avait deviné.` : `${esc(gn)} pensait : ${esc(sc.opts[T.pick2])}. ${esc(an)}, explique pourquoi en une phrase.`}</p></section>
      <button class="btn primary" data-action="lienguessnext">${T.r ? "Continuer" : `À ${esc(B)} de répondre`}</button>`;
  }
  if (sc.k === "vote") {
    if (T.step === 0) return `${top}${hidden(0)}${lienPass(A, `Je suis ${A}`)}`;
    if (T.step === 1) return `${top}${lienStage(ch, 0)}<section class="li-card"><small>${esc(A).toUpperCase()} CHOISIT EN SECRET</small><b>${esc(sc.q)}</b></section>${lienOpts(sc.opts)}`;
    if (T.step === 2) return `${top}${hidden(1)}${lienPass(B, `Je suis ${B}`)}`;
    if (T.step === 3) return `${top}${lienStage(ch, 1)}<section class="li-card"><small>${esc(B).toUpperCase()} CHOISIT EN SECRET</small><b>${esc(sc.q)}</b></section>${lienOpts(sc.opts)}`;
    const same = T.pick === T.pick2;
    if (T.step === 4 && !same) return `${top}${lienStage(ch, null)}<section class="li-card"><small>DEUX CHOIX DIFFÉRENTS</small><b>${esc(A)} : ${esc(sc.opts[T.pick][0])}<br>${esc(B)} : ${esc(sc.opts[T.pick2][0])}</b><p>Chacun explique son choix en une minute. Puis décidez ensemble.</p></section>${lienOpts(sc.opts)}`;
    return `${top}${lienStage(ch, null)}<section class="li-card win"><small>${same ? "MÊME CHOIX · +15" : "CHOIX COMMUN"}</small><b>${esc(sc.opts[T.final][0])}</b><p>${esc(sc.opts[T.final][1])}</p></section><button class="btn primary" data-action="liennext">Continuer</button>`;
  }
  if (sc.k === "riddle") {
    if (T.step === 0) return `${top}${hidden(0)}${lienPass(A, `Je suis ${A}`)}`;
    if (T.step === 1) return `${top}${lienStage(ch, 0)}<section class="li-card"><small>INDICE DE ${esc(A).toUpperCase()} · MÉMORISE-LE</small><b>${esc(sc.a)}</b></section><button class="btn primary" data-action="lienstep">Cacher mon indice</button>`;
    if (T.step === 2) return `${top}${hidden(1)}${lienPass(B, `Je suis ${B}`)}`;
    if (T.step === 3) return `${top}${lienStage(ch, 1)}<section class="li-card"><small>INDICE DE ${esc(B).toUpperCase()} · MÉMORISE-LE</small><b>${esc(sc.b)}</b></section><button class="btn primary" data-action="lienstep">Cacher mon indice</button>`;
    if (T.step === 4) return `${top}${lienStage(ch, null)}<section class="li-card"><small>L'ÉNIGME À DEUX</small><b>Partagez vos indices à voix haute, puis répondez ensemble.</b>${T.tries ? `<p class="li-no">Ce n'est pas ça. Relisez vos deux indices.</p>` : ""}</section>${lienOpts(sc.opts)}`;
    return `${top}${lienStage(ch, null)}<section class="li-card win"><small>ÉNIGME RÉSOLUE${T.tries ? " · +5" : " · +15"}</small><b>${esc(sc.opts[sc.answer])}</b><p>${esc(sc.win)}</p></section><button class="btn primary" data-action="liennext">Continuer</button>`;
  }
  return "";
}

function lienEnd() {
  const T = ui.li, ch = LIEN_CHAPTERS[T.c], D = T.done, [A, B] = lienNames(), next = LIEN_CHAPTERS[T.c + 1];
  return `<div class="sys-tag">[SYSTÈME] CHAPITRE ${ch.id} TERMINÉ</div><h2 class="big-title">${esc(ch.title)}</h2>
    <figure class="li-souvenir"><img src="assets/art/lien-souvenir-${ch.id}.jpg" alt="" onerror="this.remove()"><figcaption>Souvenir de ${esc(A)} et ${esc(B)}</figcaption></figure>
    <section class="li-card win"><small>BILAN DU COUPLE</small><div class="li-stars">${[0, 1, 2].map((i) => `<i class="${i < D.stars ? "on" : ""}">★</i>`).join("")}</div>
      <p>Jauge du lien : <b>${D.pct} %</b></p>${T.guessN ? `<p>Devinettes réussies : <b>${T.guessOk}/${T.guessN}</b></p>` : ""}${T.votes ? `<p>Choix identiques du premier coup : <b>${T.agree}/${T.votes}</b></p>` : ""}${T.pact ? `<p>Votre pacte : <b>${esc(T.pact)}</b></p>` : ""}
      <p class="sub small">${D.pct >= 85 ? "Vous avancez comme une seule personne." : D.pct >= 60 ? "Un beau lien. Les écarts sont des sujets de discussion, pas des défaites." : "Chaque écart découvert aujourd'hui est une chose que vous savez maintenant l'un sur l'autre."}</p></section>
    ${next && !next.soon && !(lo.ch && !lo.host) ? `<button class="btn primary" data-action="lienplay" data-v="${next.id}">Chapitre suivant : ${esc(next.title)}</button>` : ""}<button class="btn ghost" data-action="lienquit">Retour à la carte</button>`;
}

function lienSetup() {
  const L = lienState(), [A, B] = lienNames(), who = Number(ui.lienWho || 0);
  return `<div class="tool-view left li"><button class="back-link" data-action="lienquit">${BACK} Le Lien</button><div class="sys-tag">[SYSTÈME] VOS PERSONNAGES</div><h2 class="big-title">Qui part à l'aventure ?</h2>
    <div class="duo-names"><input id="duo-a" class="om-name" maxlength="14" placeholder="Prénom 1" value="${esc(state.duoNames ? state.duoNames[0] : "")}" autocomplete="off"><input id="duo-b" class="om-name" maxlength="14" placeholder="Prénom 2" value="${esc(state.duoNames ? state.duoNames[1] : "")}" autocomplete="off"></div>
    <div class="seg wide"><button class="${who === 0 ? "on" : ""}" data-action="lienwho" data-v="0">Personnage de ${esc(A)}</button><button class="${who === 1 ? "on" : ""}" data-action="lienwho" data-v="1">Personnage de ${esc(B)}</button></div>
    <div class="li-chars">${LIEN_CHARS.map((c) => `<button class="${L.chars[who] === c ? "on" : ""} ${L.chars[1 - who] === c ? "taken" : ""}" data-action="lienpick" data-v="${c}"><img src="assets/art/char-${c}.png" alt="" loading="lazy"></button>`).join("")}</div>
    <button class="btn primary" data-action="liensave">Enregistrer</button></div>`;
}

function lienView() {
  const T = ui.li;
  if ((T && T.setup) || !(state.duoNames && state.duoNames[0])) return lienSetup();
  if (T && T.done) return `<div class="tool-view left li">${lienEnd()}</div>`;
  if (T) return `<div class="tool-view left li">${lienScene()}</div>`;
  const L = lienState(), [A, B] = lienNames(), total = Object.values(L.chapters).reduce((n, x) => n + x.stars, 0);
  const firstOpen = LIEN_CHAPTERS.findIndex((x) => !L.chapters[x.id]);
  return `<div class="tool-view left li"><button class="back-link" data-action="arena" data-v="">${BACK} Arène</button>
    <div class="sys-tag">[SYSTÈME] LE LIEN</div><h2 class="big-title">Votre aventure à deux.</h2>
    <p class="sub">Six chapitres, un téléphone que vous vous passez. Des choix en secret, des devinettes sur l'autre, des énigmes à résoudre ensemble et des défis à vivre pour de vrai.</p>
    <section class="card li-duo"><div class="li-pair">${[0, 1].map((i) => `<img src="assets/art/char-${L.chars[i]}.png" alt="">`).join("")}</div><div><small>${esc(lienTitle(total))}</small><b>${esc(A)} et ${esc(B)}</b><em>${total} étoile${total > 1 ? "s" : ""} sur ${LIEN_CHAPTERS.filter((x) => !x.soon).length * 3}</em></div><button class="link" data-action="liensetup">Modifier</button></section>
    ${lienOnlineCard()}
    <div class="li-map"><img src="assets/art/lien-map.jpg" alt="" onerror="this.remove()"><div class="li-path">${LIEN_CHAPTERS.map((x, i) => { const r = L.chapters[x.id], open = !x.soon && i <= (firstOpen < 0 ? 99 : firstOpen) && !(lo.ch && !lo.host);
      return `<button class="li-node ${r ? "done" : ""} ${open ? "" : "locked"} ${i === firstOpen ? "next" : ""}" ${open ? `data-action="lienplay" data-v="${x.id}"` : "disabled"}><i>${r ? ico("check") : x.id}</i><span><b>${esc(x.title)}</b><em>${x.soon ? "Bientôt" : r ? `${"★".repeat(r.stars)}${"☆".repeat(3 - r.stars)} · ${r.pct} %` : esc(x.place)}</em></span></button>`; }).join("")}</div></div>
    ${(L.pacts || []).length ? `<section class="card li-pacts"><small>VOS PACTES</small>${L.pacts.map((p) => `<p>${ico("check")} ${esc(p)}</p>`).join("")}</section>` : ""}
    <p class="sub small">Un chapitre terminé : +25 XP de Lien, une fois par jour.</p></div>`;
}

const viewArenaLien = viewArena;
viewArena = function () {
  if (ui.arena === "lien") return lienView();
  return viewArenaLien().replace('<button class="arena-card" data-action="arena" data-v="chess">', `<button class="arena-card" data-action="arena" data-v="lien"><img src="assets/art/game-lien.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>COUPLE · AVENTURE À DEUX</small><b>Le Lien</b><em>Six chapitres pour mieux s'aimer.</em></div></button><button class="arena-card" data-action="arena" data-v="chess">`);
};
const arenaLien = actions.arena;
actions.arena = (el) => { ui.li = null; arenaLien(el); };

// ---------- Le Lien sur deux téléphones : un code de salon, chaque action est rejouée chez l'autre ----------
const lo = { ch: null, code: "", host: false, me: 0, peer: null, names: null, chars: null, seq: 0, applying: false, err: "" };
const loSend = (p) => lo.ch && lo.ch.send({ type: "broadcast", event: "m", payload: p });
function loLeave() { if (lo.ch) { loSend({ t: "bye" }); cloud.client.removeChannel(lo.ch); } Object.assign(lo, { ch: null, code: "", peer: null, names: null, chars: null, seq: 0 }); }
function loJoin(code, name, host) {
  if (!cloud.client) { lo.err = "Le mode en ligne n'est pas disponible sur cet appareil."; return render(); }
  loLeave();
  const me = { id: netId(), name, host, char: lienState().chars[0] || "hero", at: Date.now() };
  Object.assign(lo, { code, host, me: host ? 0 : 1, err: "", seq: 0 });
  const ch = (lo.ch = cloud.client.channel("lien-" + code, { config: { broadcast: { self: false }, presence: { key: me.id } } }));
  ch.on("presence", { event: "sync" }, () => {
    const all = Object.values(ch.presenceState()).map((a) => a[0]).filter(Boolean), peer = all.find((p) => p.id !== me.id && p.host !== host);
    if (peer && !lo.peer) { play("system"); vibrate(30); }
    lo.peer = peer || null;
    if (peer) { lo.names = host ? [name, peer.name] : [peer.name, name]; lo.chars = host ? [me.char, peer.char] : [peer.char, me.char]; }
    render();
  });
  ch.on("broadcast", { event: "m" }, ({ payload: m }) => {
    if (m.t === "bye") { lo.peer = null; toast("Ton partenaire a quitté la partie"); return render(); }
    if (m.t !== "act" || m.seq !== lo.seq) return;
    lo.seq++; lo.applying = true;
    try { LO_ORIG[m.a]({ dataset: { v: m.v } }); } finally { lo.applying = false; }
  });
  ch.subscribe(async (st) => {
    if (st === "SUBSCRIBED") await ch.track(me);
    else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") { lo.err = "Connexion impossible. Vérifie ton réseau."; loLeave(); render(); }
  });
  render();
}
// Chaque action du jeu part aussi chez le partenaire, dans l'ordre (numéro de séquence).
const LO_ORIG = {};
for (const a of ["liennext", "lienstep", "lienchoose", "lienguessnext", "lientimer", "lienreal", "lienplay"]) {
  LO_ORIG[a] = actions[a];
  actions[a] = (el) => {
    if (lo.ch && !lo.applying) { if (!lo.peer) { toast("Attends que ton partenaire soit connecté"); return; } loSend({ t: "act", a, v: el && el.dataset ? el.dataset.v : undefined, seq: lo.seq }); lo.seq++; }
    LO_ORIG[a](el);
  };
}
const loName = () => { const n = (document.getElementById("lo-name").value.trim() || "Moi").slice(0, 14); state.netName = n; save(); return n; };
actions.locreate = () => loJoin(Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[(Math.random() * 23) | 0]).join(""), loName(), true);
actions.lojoin = () => { const c = document.getElementById("lo-code").value.trim().toUpperCase(); if (c.length !== 5) { lo.err = "Le code fait 5 lettres."; return render(); } loJoin(c, loName(), false); };
actions.loquit = () => { loLeave(); render(); };
function lienOnlineCard() {
  if (lo.ch) return `<section class="card li-online on"><small>DEUX TÉLÉPHONES · SALON ${lo.code}</small>
    <b>${lo.peer ? `Connecté avec ${esc(lo.peer.name)}` : "En attente de ton partenaire"}</b>
    <p class="sub small">${lo.peer ? (lo.host ? "Choisis un chapitre sur la carte : il s'ouvre aussi sur son téléphone." : `${esc(lo.peer.name)} choisit le chapitre.`) : `Donne-lui le code <b class="net-code sm">${lo.code}</b>.`}</p>
    <button class="link" data-action="loquit">Quitter le salon</button></section>`;
  return `<details class="card li-online"><summary><b>Jouer sur deux téléphones</b><small>Chacun ses choix secrets, sans se passer l'appareil</small></summary>
    ${lo.err ? `<p class="net-err">${esc(lo.err)}</p>` : ""}
    <input id="lo-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || (state.duoNames || [])[0] || "")}" autocomplete="off">
    <button class="btn ghost" data-action="locreate">Créer un salon</button>
    <div class="net-join"><input id="lo-code" class="om-name" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="btn ghost" data-action="lojoin">Rejoindre</button></div></details>`;
}
