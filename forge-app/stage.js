// ---------- Scène 2D : décor en couches, personnages détourés, nuit et jour ----------
// Sert aux Ombres (solo, un téléphone, en ligne) : le village autour du feu, chaque joueur incarné par un personnage.
const CHAR_POOL = ["yanis", "lea", "karim", "ines", "tom", "aicha", "lucas", "fatou", "mehdi", "sora", "nora"];
const CHAR_OF_NAME = { Yanis: "yanis", "Léa": "lea", Karim: "karim", "Inès": "ines", Tom: "tom", "Aïcha": "aicha", Lucas: "lucas", Fatou: "fatou", Mehdi: "mehdi" };

// Un personnage par joueur, sans doublon, stable d'un écran à l'autre.
function castOf(players, heroId) {
  const out = {}, used = new Set(["hero"]);
  for (const p of players) if (p.id === heroId) out[p.id] = "hero";
  for (const p of players) { const c = CHAR_OF_NAME[p.name]; if (out[p.id] === undefined && c && !used.has(c)) { out[p.id] = c; used.add(c); } }
  const free = CHAR_POOL.filter((c) => !used.has(c));
  for (const p of players) if (out[p.id] === undefined) out[p.id] = free.shift() || "sora";
  return out;
}

// Deux rangées autour du feu : la rangée du fond plus petite, celle de devant plus grande, le héros au centre devant.
function seats(n) {
  const front = Math.ceil(n / 2), back = n - front, out = [];
  const row = (k, y, s, z) => Array.from({ length: k }, (_, i) => ({ x: k === 1 ? 50 : 10 + (80 * i) / (k - 1), y, s, z }));
  const fr = row(front, 2, 1, 3), bk = row(back, 27, 0.7, 1).map((p, i) => ({ ...p, x: back === 1 ? 50 : 18 + (64 * i) / Math.max(1, back - 1) }));
  // Le centre de la rangée de devant revient au joueur principal (indice 0).
  const mid = Math.floor((front - 1) / 2), order = [mid, ...fr.map((_, i) => i).filter((i) => i !== mid)];
  order.forEach((i) => out.push(fr[i]));
  return [...out, ...bk];
}

/* o : { mode: night | dawn | day | vote | end, players: [{ id, name, alive, tag, tagc }], heroId, pick: Set d'id ou null,
   action, sel, speaker: id, bubble: texte, fx: { id, kind: kill | exile }, caption } */
function stage(o) {
  const cast = castOf(o.players, o.heroId), seat = seats(o.players.length);
  const ordered = [...o.players].sort((a, b) => (a.id === o.heroId ? -1 : b.id === o.heroId ? 1 : 0));
  const chars = ordered.map((p, i) => {
    const st = seat[i], pickable = o.pick && o.pick.has(p.id) && p.alive, fx = o.fx && o.fx.id === p.id ? `fx-${o.fx.kind}` : "";
    const cls = ["st-char", st.x > 62 ? "b-right" : st.x < 38 ? "b-left" : "", p.alive || fx ? "" : "dead", pickable ? "pickable" : "", o.sel === p.id ? "sel" : "", o.speaker === p.id ? "talk" : "", fx].join(" ");
    const tag = p.tag ? `<em style="--tc:${p.tagc || "#94a3b8"}">${esc(p.tag)}</em>` : "";
    const bubble = o.speaker === p.id && o.bubble ? `<div class="st-bubble">${esc(o.bubble)}</div>` : "";
    const attrs = pickable ? `data-action="${o.action}" data-v="${p.id}"` : "";
    return `<button class="${cls}" ${attrs} style="left:${st.x}%;bottom:${st.y}%;--s:${st.s};z-index:${st.z * 10 + (o.speaker === p.id ? 50 : 0)};--d:${(i * 0.37) % 2}s">${bubble}
      <img src="assets/art/char-${cast[p.id]}.png" alt="" draggable="false"><span class="st-name">${esc(p.name)}${tag}</span></button>`;
  }).join("");
  return `<div class="stage s-${o.mode}">
    <div class="st-bg"><img class="bg-night" src="assets/art/om-bg-night.jpg" alt=""><img class="bg-day" src="assets/art/om-bg-day.jpg" alt=""></div>
    <div class="st-tint"></div><div class="st-fire"></div><div class="st-fog"></div>
    <div class="st-ring">${chars}</div>
    ${o.caption ? `<div class="st-caption">${o.caption}</div>` : ""}</div>`;
}

// ---------- Les Ombres en solo : la scène remplace les listes de noms ----------
const OB_TALK_MS = 2600;
let obTalkTick = null;
function obStage(mode, extra = {}) {
  const O = ui.ob, me = O.players[0];
  const players = O.players.map((p) => {
    let tag = "", tagc = "";
    if (!p.alive || mode === "end") { tag = OM_ROLES[p.role][0]; tagc = OM_ROLES[p.role][2]; }
    else if (p.id === 0) { tag = OM_ROLES[me.role][0]; tagc = OM_ROLES[me.role][2]; }
    else if ((me.role === "ombre" && p.role === "ombre") || me.known[p.id] === true) { tag = "Ombre"; tagc = OM_ROLES.ombre[2]; }
    else if (me.known[p.id] === false) { tag = "Sûr"; tagc = "#4ade80"; }
    return { id: p.id, name: p.id === 0 ? "Toi" : p.name, alive: p.alive, tag, tagc };
  });
  return stage({ mode, players, heroId: 0, action: "obsel", sel: O.sel, ...extra });
}
// Le débat se joue réplique par réplique, chaque bot parle au-dessus de sa tête.
function obTalkRun() {
  clearInterval(obTalkTick);
  obTalkTick = setInterval(() => {
    const O = ui.ob;
    if (!O || O.phase !== "day" || O.talkI >= O.talk.length) { clearInterval(obTalkTick); obTalkTick = null; return; }
    O.talkI++; play("type"); render();
  }, OB_TALK_MS);
}
actions.obskip = () => { if (ui.ob) { ui.ob.talkI = ui.ob.talk.length; render(); } };

// Les vues d'origine restent la source ; on y greffe la scène à la place des listes de noms.
const obViewFlat = obView;
obView = function () {
  const O = ui.ob, html = obViewFlat();
  if (O.phase === "setup") return html;
  const me = O.players[0], alive = obAlive(), others = alive.filter((p) => p.id !== 0);
  const swapGrid = (h, sc) => h.replace(/<div class="om-grid">[\s\S]*?<\/div>/, sc).replace(/<div class="om-alive">[\s\S]*?<\/div>/, "");
  const afterTag = (h, sc) => h.replace(/(<div class="sys-tag">[\s\S]*?<\/div>)/, `$1${sc}`).replace(/<div class="om-alive">[\s\S]*?<\/div>/, "");
  if (O.phase === "role") return afterTag(html, obStage("night", { sel: null, caption: "Le village se rassemble autour du feu." }));
  if (O.phase === "night") {
    if (me.role === "oracle" && O.peek !== null) return afterTag(html, obStage("night", { sel: O.peek, caption: "Ta vision se dissipe." }));
    const list = me.role === "ombre" ? others.filter((p) => p.role !== "ombre") : me.role === "gardien" ? alive.filter((p) => p.id !== O.lastGuard[0]) : me.role === "oracle" ? others.filter((p) => me.known[p.id] === undefined) : others;
    return swapGrid(html, obStage("night", { pick: new Set((list.length ? list : others).map((p) => p.id)), caption: "Touche un personnage pour le choisir." }));
  }
  if (O.phase === "dawn") return afterTag(html, obStage("dawn", { sel: null, fx: O.info.dead ? { id: O.info.dead.id, kind: "kill" } : null }));
  if (O.phase === "day") {
    if (O.talkI === undefined) O.talkI = 0;
    const done = O.talkI >= O.talk.length, line = O.talk[O.talkI], who = line && O.players.find((p) => p.name === line[0]);
    if (!done && !obTalkTick) obTalkRun();
    const log = `<div class="ob-talk">${O.talk.slice(0, Math.min(O.talk.length, O.talkI + 1)).map(([n, t, k]) => `<p class="${k}"><b>${esc(n)}</b>${esc(t)}</p>`).join("")}</div>`;
    const sc = obStage("day", { speaker: done ? null : who && who.id, bubble: done ? "" : line[1], pick: done && me.alive ? new Set(others.map((p) => p.id)) : null, caption: done ? (me.alive ? "Touche le personnage contre qui tu votes." : "") : "Le débat est lancé." });
    let h = html.replace(/<div class="ob-talk">[\s\S]*?<\/div>/, "").replace(/(<div class="net-me"[\s\S]*?<\/div>)/, `$1${sc}${log}`);
    if (!done) return h.replace(/<h2 class="j-prompt">[\s\S]*$/, `<button class="btn ghost" data-action="obskip">Passer le débat</button></div>`).replace(/<div class="om-alive">[\s\S]*?<\/div>/, "").replace(/<p class="sub">Tu es éliminé[\s\S]*$/, `<button class="btn ghost" data-action="obskip">Passer le débat</button></div>`);
    return swapGrid(h, "");
  }
  if (O.phase === "exile") return afterTag(html, obStage("vote", { sel: null, fx: O.info.exiled ? { id: O.info.exiled.id, kind: "exile" } : null }));
  return afterTag(html, obStage("end", { sel: null, caption: obWinner() === "ombres" ? "Les Ombres règnent sur le village." : "Le village est libéré." }));
};
const obDayFlat = actions.obday;
actions.obday = () => { obDayFlat(); ui.ob.talkI = 0; clearInterval(obTalkTick); obTalkTick = null; render(); };

// ---------- Un seul téléphone et en ligne : la scène en tête de chaque étape ----------
const STAGE_MODE = { night: "night", dawn: "dawn", day: "day", vote: "vote", exile: "vote", end: "end", roles: "night" };
const withStage = (html, sc) => html.replace(/(<div class="sys-tag">[\s\S]*?<\/div>)/, `$1${sc}`);
const omViewFlat = omView;
omView = function () {
  const O = ui.om, html = omViewFlat(), mode = STAGE_MODE[O.phase];
  if (!mode || !O.players || (O.phase === "night" && O.shown)) return html;
  const end = O.phase === "end" || O.phase === "over";
  const players = O.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, tag: !p.alive || end ? OM_ROLES[p.role][0] : "", tagc: OM_ROLES[p.role][2] }));
  const fx = O.phase === "dawn" && O.dead ? { id: O.dead.id, kind: "kill" } : O.phase === "exile" && O.exiled ? { id: O.exiled.id, kind: "exile" } : null;
  return withStage(html, stage({ mode, players, heroId: O.players[0].id, fx }));
};
const netViewFlat = netView;
netView = function () {
  const html = netViewFlat(), S = net.s && net.s.phase !== "lobby" ? net.s : null;
  if (!S || !STAGE_MODE[S.phase]) return html;
  const players = S.players.map((p) => ({ id: p.id, name: p.name, alive: p.alive, tag: p.role ? OM_ROLES[p.role][0] : "", tagc: p.role ? OM_ROLES[p.role][2] : "" }));
  const find = (n) => n && S.players.find((p) => p.name === n);
  const fx = S.phase === "dawn" && find(S.info.dead) ? { id: find(S.info.dead).id, kind: "kill" } : S.phase === "exile" && find(S.info.exiled) ? { id: find(S.info.exiled).id, kind: "exile" } : null;
  return withStage(html, stage({ mode: STAGE_MODE[S.phase], players, heroId: net.me && net.me.id, fx }));
};

// ---------- Les Ombres en solo : interrogatoire, journal des indices, révélation en cartes ----------
// Chaque bot répond selon ce que son rôle sait vraiment : une Ombre ment, l'Oracle dit ce qu'il a vu, un Chasseur donne ses soupçons.
const OB_TEMPER = { Yanis: "Prudent", "Léa": "Directe", Karim: "Impulsif", "Inès": "Calme", Tom: "Bavard", "Aïcha": "Observatrice", Lucas: "Méfiant", Fatou: "Franche", Mehdi: "Discret" };
function obJournal(line) { const O = ui.ob; (O.journal = O.journal || []).push(line); }
const obResolveFlat = obResolveNight;
obResolveNight = function (mine) {
  obResolveFlat(mine);
  const O = ui.ob, I = O.info;
  obJournal(`Nuit ${O.day} : ${I.dead ? `${I.dead.name} emporté, c'était ${OM_ROLES[I.dead.role][0]}.` : I.saved ? "personne, le Gardien a protégé la cible." : "personne n'a disparu."}`);
};
const obVoteFlat = actions.obvote;
actions.obvote = (el) => {
  const O = ui.ob, before = O.phase;
  obVoteFlat(el);
  if (before === "day" && O.info && O.info.votes) obJournal(`Jour ${O.day} : ${O.info.votes.map(([a, b]) => `${a} → ${b}`).join(", ")}. ${O.info.exiled ? `${O.info.exiled.name} exilé, c'était ${OM_ROLES[O.info.exiled.role][0]}.` : "Égalité, personne n'est exilé."}`);
};
function obAnswer(p) {
  const O = ui.ob, alive = obAlive().filter((x) => x.id !== p.id && x.id !== 0), top = (pool) => pool.sort((a, b) => (p.sus[b.id] || 0) - (p.sus[a.id] || 0) + Math.random() - 0.5)[0];
  if (p.role === "ombre") { const t = top(alive.filter((x) => x.role !== "ombre")) || alive[0]; return `Je suis Chasseur, comme toi. Moi, je surveille ${t.name} : son vote d'hier ne colle pas.`; }
  if (p.role === "oracle") {
    const bad = alive.find((x) => p.known[x.id] === true), good = alive.find((x) => p.known[x.id] === false);
    return bad ? `Je ne peux pas tout te dire. Mais méfie-toi de ${bad.name}.` : good ? `Une seule certitude : ${good.name} n'est pas une Ombre.` : "Je n'ai encore rien vu de clair. Laisse-moi une nuit de plus.";
  }
  if (p.role === "gardien") { const t = top(alive); return `J'ai veillé sur quelqu'un cette nuit, je ne dirai pas qui. ${t ? `Par contre, ${t.name} m'inquiète.` : ""}`; }
  const t = top(alive); return t ? `Franchement ? ${t.name}. Je ne sais pas encore pourquoi, mais je le sens.` : "Je ne soupçonne personne pour l'instant.";
}
actions.obask = () => { const O = ui.ob; if (O.asked === O.day) return; O.asking = !O.asking; O.sel = null; render(); };
const obSelFlat = actions.obsel;
actions.obsel = (el) => {
  const O = ui.ob;
  if (!O.asking) return obSelFlat(el);
  const p = O.players[Number(el.dataset.v)]; if (!p || !p.bot || !p.alive) return;
  const text = obAnswer(p);
  O.asking = false; O.asked = O.day; O.answer = { id: p.id, text };
  obJournal(`Interrogatoire, jour ${O.day} : ${p.name} dit « ${text} »`);
  play("type"); render();
};
const obViewPlus = obView;
obView = function () {
  const O = ui.ob; let html = obViewPlus();
  if (!O || O.phase === "setup") return html;
  // Interrogatoire : après le débat, une question par jour, posée en touchant un villageois.
  if (O.phase === "day" && O.talkI >= O.talk.length && O.players[0].alive) {
    const ans = O.answer && O.answer.id !== undefined && O.asked === O.day ? O.answer : null;
    const box = ans ? `<div class="ob-answer"><small>INTERROGATOIRE · ${esc(O.players[ans.id].name).toUpperCase()}${OB_TEMPER[O.players[ans.id].name] ? ` · ${OB_TEMPER[O.players[ans.id].name].toUpperCase()}` : ""}</small><p>« ${esc(ans.text)} »</p><em>Il peut mentir. Compare avec le journal.</em></div>`
      : O.asking ? `<div class="ob-answer asking"><small>INTERROGATOIRE</small><p>Touche le villageois que tu veux interroger.</p><button class="link" data-action="obask">Annuler</button></div>`
      : `<button class="btn ghost ob-askbtn" data-action="obask">${ico("eye")} Interroger un villageois (1 par jour)</button>`;
    html = html.replace('<div class="ob-talk">', `${box}<div class="ob-talk">`);
    if (O.asking) html = html.replace(/class="st-char ([^"]*)" data-action="obsel"/g, 'class="st-char $1 asking" data-action="obsel"');
  }
  const J = O.journal || [];
  const journal = J.length && O.phase !== "end" ? `<details class="art ob-journal"><summary><b>Journal des indices · ${J.length}</b></summary>${J.map((l) => `<p>${esc(l)}</p>`).join("")}</details>` : "";
  if (O.phase === "end") html = html.replace('<div class="om-roles">', '<div class="om-roles flip">');
  return journal ? html.replace(/<\/div>\s*$/, `${journal}</div>`) : html;
};
