// ---------- L'Échiquier du Système : six boss de E à S, problème du jour, partie à deux ----------
// [rang, index de BOSSES (image boss-N.jpg), Elo, réglages du moteur, répliques]
const CHESS_BOSSES = [
  { rank: "E", boss: 1, elo: 600, ai: { depth: 1, noise: 220 }, lines: {
    start: "Une partie ? D'accord… mais je joue allongé.", check: "Échec. Bon. Je peux me rendormir ?", hurt: "Aïe. Tu bouges trop vite pour moi.", win: "Même en dormant, je t'ai eu. Demain peut-être.", lose: "Trop d'efforts. Je retourne au lit." } },
  { rank: "D", boss: 3, elo: 900, ai: { depth: 2, noise: 110, style: { aggro: 3 } }, lines: {
    start: "Regarde là ! Non, là ! Chaque pièce veut ton attention.", check: "Ton roi, regarde ton roi !", hurt: "Tu ne t'es pas laissé distraire…", win: "Tu as regardé ailleurs une seconde. C'était assez.", lose: "Tu as gardé le cap. Mes têtes n'ont rien pu faire." } },
  { rank: "C", boss: 4, elo: 1150, ai: { depth: 2, noise: 45 }, lines: {
    start: "Si tu perds, ce sera la faute du plateau. Je t'offre l'excuse d'avance.", check: "Échec. Tu avais une excuse pour ça ?", hurt: "Cette pièce ? Je comptais te la donner.", win: "Tu n'avais pas assez dormi. Excuse acceptée.", lose: "Plus aucune excuse en stock. Bien joué." } },
  { rank: "B", boss: 2, elo: 1400, ai: { depth: 3, noise: 20 }, lines: {
    start: "Tu es sûr de ce coup ? Vraiment sûr ?", check: "Échec. Tu doutes, maintenant ?", hurt: "Ce coup… tu n'as pas hésité.", win: "Le doute t'a fait trembler au bon moment.", lose: "Tes coups ont parlé plus fort que moi." } },
  { rank: "A", boss: 6, elo: 1650, ai: { depth: 4, ms: 1600, noise: 8, style: { aggro: 4 } }, lines: {
    start: "Pas de plan, pas de cadre. Que le chaos commence.", check: "Échec ! Le chaos se referme sur toi.", hurt: "Tu tiens ta structure… même ici ?", win: "Ton plan a cédé. Le chaos gagne toujours une fois.", lose: "Même dans le chaos, tu as tenu ton plan." } },
  { rank: "S", boss: 0, elo: 1900, ai: { depth: 6, ms: 2600, noise: 0 }, lines: {
    start: "Je connais chacun de tes réflexes. Je suis toi.", check: "Échec. Tu vois ? Je pense comme toi.", hurt: "Tu as fait un coup que je n'aurais pas fait.", win: "Tu as joué exactement comme je l'avais prévu.", lose: "Tu as dépassé ce que tu étais hier. Je m'efface." } },
];
// Pièces : symboles pleins, colorés par la feuille de style (Lumière contre Ombre).
const GLYPH = { 1: "♟︎", 2: "♞︎", 3: "♝︎", 4: "♜︎", 5: "♛︎", 6: "♚︎" };
const chessState = () => (state.chess = state.chess || { elo: 800, beaten: {}, games: 0, wins: 0, puzzles: {} });
const chessTitle = (elo) => (elo >= 1800 ? "Grand stratège" : elo >= 1500 ? "Stratège" : elo >= 1200 ? "Tacticien" : elo >= 950 ? "Joueur" : "Apprenti");
let chessGame = null, chessBusy = false;

function chessNew(mode, extra = {}) {
  const g = Chess.create(extra.fen);
  ui.ch = { mode, g, sel: null, last: null, sans: [], flip: false, said: "", over: null, promo: null, ...extra };
  if (mode === "boss") { const B = CHESS_BOSSES[ui.ch.b]; ui.ch.said = B.lines.start; ui.ch.me = 1; }
  if (mode === "puzzle") { ui.ch.me = g.turn; ui.ch.flip = g.turn < 0; ui.ch.said = "Trouve le mat. Une seule suite fonctionne."; }
  chessGame = g;
}
actions.chessboss = (el) => { chessNew("boss", { b: Number(el.dataset.v) }); play("system"); render(); window.scrollTo(0, 0); };
actions.chessduo = () => { chessNew("duo"); render(); window.scrollTo(0, 0); };
actions.chesspuzzle = () => { const p = chessPuzzle(); chessNew("puzzle", { fen: p[0], n: p[2] }); render(); window.scrollTo(0, 0); };
actions.chesslesson = (el) => { const L = CHESS_LESSONS.find((x) => x.id === el.dataset.v); chessNew("lesson", { fen: L.fen, lesson: L }); ui.ch.me = ui.ch.g.turn; ui.ch.said = L.ask; render(); window.scrollTo(0, 0); };
actions.chessquit = () => { if (ui.ch && ui.ch.mode === "online") cnLeave(); ui.ch = null; render(); };
actions.chessflip = () => { ui.ch.flip = !ui.ch.flip; render(); };

// Problème du jour : 30 premiers jours en mat en 1, ensuite en mat en 2 ; le défi suit le jour du parcours.
function chessPuzzle() {
  const d = Math.max(1, dayNumber()), list = d <= 30 ? CHESS_PUZZLES.m1 : CHESS_PUZZLES.m2, i = (d <= 30 ? d - 1 : d - 31) % list.length;
  return [...list[i], d <= 30 ? 1 : 2];
}

actions.chesssq = (el) => {
  const C = ui.ch, sq = Number(el.dataset.v), g = C.g;
  if (!C || C.over || chessBusy || C.promo) return;
  if (C.mode !== "duo" && g.turn !== C.me) return;
  if (C.mode === "online" && !cn.foe) return;
  const mine = g.b[sq] && Math.sign(g.b[sq]) === g.turn;
  if (C.sel !== null) {
    const opts = Chess.moves(g).filter((m) => m.f === C.sel && m.t === sq);
    if (opts.length) {
      if (opts.length > 1) { C.promo = opts; return render(); }
      return chessMove(opts[0]);
    }
  }
  C.sel = mine ? sq : null; vibrate(8); render();
};
actions.chesspromo = (el) => { const C = ui.ch, m = C.promo.find((x) => x.p === Number(el.dataset.v)); C.promo = null; chessMove(m); };

function chessMove(m) {
  const C = ui.ch, g = C.g, cap = m.c;
  C.sans.push(Chess.play(g, m)); C.last = m; C.sel = null;
  if (C.mode === "online" && !C.remote) cnSend({ t: "move", ply: C.sans.length - 1, f: m.f, to: m.t, p: m.p || 0 });
  C.remote = false;
  play(cap ? "error" : "select"); vibrate(cap ? 25 : 10);
  if (C.mode === "boss" && cap) C.said = CHESS_BOSSES[C.b].lines.hurt;
  if (chessEnd()) return;
  if (C.mode === "puzzle") return chessPuzzleStep();
  if (C.mode === "lesson") return chessLessonStep(m);
  if (C.mode === "online") return render();
  if (C.mode === "boss") { chessBusy = true; render(); setTimeout(chessAi, 350); return; }
  render();
}
function chessAi() {
  const C = ui.ch; if (!C || C.mode !== "boss") { chessBusy = false; return; }
  const r = Chess.search(C.g, CHESS_BOSSES[C.b].ai);
  chessBusy = false;
  if (!r.move) return chessEnd();
  C.sans.push(Chess.play(C.g, r.move)); C.last = r.move; play(r.move.c ? "error" : "select");
  if (Chess.inCheck(C.g)) C.said = CHESS_BOSSES[C.b].lines.check;
  if (!chessEnd()) render();
}
// Problème : chaque coup du joueur doit garder un mat forcé ; sinon il est refusé et annulé.
function chessPuzzleStep() {
  const C = ui.ch, g = C.g, left = C.n - Math.ceil(C.sans.length / 2);
  const holds = left > 0 && Chess.moves(g).every((r) => { Chess.play(g, r); const ok = !!Chess.mateIn(g, left); Chess.back(g); return ok; });
  if (!holds) { Chess.back(g); C.sans.pop(); C.last = null; C.said = "Ce coup laisse une issue. Cherche encore."; play("error"); vibrate([30, 40, 30]); return render(); }
  // La défense répond avec le meilleur coup du moteur.
  chessBusy = true; C.said = "Bonne idée. La défense répond…"; render();
  setTimeout(() => { const r = Chess.search(g, { depth: 2 }); chessBusy = false; if (r.move) { C.sans.push(Chess.play(g, r.move)); C.last = r.move; C.said = "Termine le travail."; } render(); }, 450);
}
// Leçon : le coup attendu termine la leçon, sinon on revient en arrière avec un indice.
function chessLessonStep(m) {
  const C = ui.ch, L = C.lesson, san = C.sans[C.sans.length - 1].replace(/[+#]$/, ""), ok = Array.isArray(L.goal) && L.goal.some((x) => x.replace(/[+#]$/, "") === san);
  if (!ok) { Chess.back(C.g); C.sans.pop(); C.last = null; C.said = `Pas tout à fait. ${L.ask}`; play("error"); vibrate([30, 40, 30]); return render(); }
  chessLessonWin();
}
function chessLessonWin() {
  const C = ui.ch, S = chessState(); S.lessons = S.lessons || {};
  const first = !S.lessons[C.lesson.id]; S.lessons[C.lesson.id] = true;
  C.over = { over: "leçon", winner: C.me }; C.said = C.lesson.done;
  if (first) awardExtra("chess-lesson", 10, "SAV", 3);
  play("levelup"); vibrate([40, 60, 120]); save(); render();
}
function chessEnd() {
  const C = ui.ch, st = Chess.status(C.g);
  if (!st) return false;
  C.over = st;
  const S = chessState();
  if (C.mode === "lesson") { if (st.over === "mat" && st.winner === C.me) chessLessonWin(); else render(); return true; }
  if (C.mode === "online") { C.said = st.winner === C.me ? "Victoire en ligne." : st.winner === 0 ? "Partie nulle." : "Ton adversaire l'emporte."; if (st.winner === C.me) awardExtra("chess", 20, "SAV", 2); play("levelup"); render(); return true; }
  if (C.mode === "puzzle") {
    if (st.over === "mat" && st.winner === C.me) {
      const d = today(), first = !S.puzzles[d]; S.puzzles[d] = true;
      for (const k of Object.keys(S.puzzles).sort().slice(0, -120)) delete S.puzzles[k];
      C.said = "Mat. Problème du jour résolu."; if (first) awardExtra("chess-puzzle", 10, "SAV", 1);
      play("levelup"); save();
    }
    render(); return true;
  }
  if (C.mode === "boss") {
    const B = CHESS_BOSSES[C.b], score = st.winner === C.me ? 1 : st.winner === 0 ? 0.5 : 0, exp = 1 / (1 + 10 ** ((B.elo - S.elo) / 400));
    C.delta = Math.round(32 * (score - exp)); S.elo = Math.max(100, S.elo + C.delta); S.games++;
    if (score === 1) { S.wins++; C.newRank = !S.beaten[B.rank]; S.beaten[B.rank] = true; awardExtra("chess", 20, "SAV", 2); play("levelup"); vibrate([40, 60, 40, 60, 160]); }
    C.said = score === 1 ? B.lines.lose : score === 0 ? B.lines.win : "Partie nulle. Personne ne cède.";
    save();
  } else play("levelup");
  render(); return true;
}
actions.chessundo = () => {
  const C = ui.ch; if (!C || chessBusy || C.over) return;
  const n = C.mode === "boss" ? 2 : 1;
  for (let i = 0; i < n && C.sans.length; i++) { Chess.back(C.g); C.sans.pop(); }
  C.sel = null; C.last = null; render();
};
actions.chessresign = () => { const C = ui.ch; if (!C || C.over) return; if (C.mode === "online") cnSend({ t: "resign" }); C.over = { over: "abandon", winner: C.mode === "duo" ? -C.g.turn : -C.me }; if (C.mode === "boss") { const S = chessState(), B = CHESS_BOSSES[C.b], exp = 1 / (1 + 10 ** ((B.elo - S.elo) / 400)); C.delta = Math.round(-32 * exp); S.elo = Math.max(100, S.elo + C.delta); S.games++; C.said = B.lines.win; save(); } render(); };

function chessBoard() {
  const C = ui.ch, g = C.g, flip = C.flip, moves = C.sel !== null ? Chess.moves(g).filter((m) => m.f === C.sel) : [], targets = new Set(moves.map((m) => m.t));
  const king = Chess.inCheck(g) ? g.kings[g.turn > 0 ? 0 : 1] : -1, cells = [];
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const rr = flip ? 7 - r : r, ff = flip ? 7 - f : f, sq = rr * 16 + ff, v = g.b[sq];
    const cls = ["sq", (rr + ff) % 2 ? "l" : "d", C.sel === sq ? "sel" : "", C.last && (C.last.f === sq || C.last.t === sq) ? "last" : "", sq === king ? "check" : "", targets.has(sq) ? (v ? "hit" : "dot") : ""].join(" ");
    cells.push(`<button class="${cls}" data-action="chesssq" data-v="${sq}">${v ? `<span class="pc ${v > 0 ? "w" : "b"}">${GLYPH[Math.abs(v)]}</span>` : ""}${ff === (flip ? 7 : 0) ? `<i class="rk">${rr + 1}</i>` : ""}${rr === (flip ? 7 : 0) ? `<i class="fl">${"abcdefgh"[ff]}</i>` : ""}</button>`);
  }
  return `<div class="board">${cells.join("")}</div>`;
}

function chessView() {
  const C = ui.ch;
  if (!C) return chessHome();
  const g = C.g, S = chessState(), B = C.mode === "boss" ? CHESS_BOSSES[C.b] : null, bossName = B ? BOSSES[B.boss][0] : "";
  const turn = g.turn > 0 ? "Lumière" : "Ombre";
  const head = B ? `<div class="ch-foe"><img src="assets/art/boss-${B.boss}.jpg" alt=""><div><small>RANG ${B.rank} · ${B.elo} ELO</small><b>${esc(bossName)}</b>${C.said ? `<p class="ch-say">« ${esc(C.said)} »</p>` : ""}</div></div>`
    : C.mode === "lesson" ? `<div class="ch-foe puzzle"><div><small>LEÇON</small><b>${esc(C.lesson.title)}</b><p class="ch-say">${esc(C.lesson.text)}</p>${C.said ? `<p class="ch-ask">${esc(C.said)}</p>` : ""}</div></div>`
    : C.mode === "online" ? `<div class="ch-foe duo"><div><small>EN LIGNE · SALON ${cn.code}</small><b>${cn.foe ? `${esc(cn.me.name)} contre ${esc(cn.foe.name)}` : "En attente d'un adversaire"}</b><p class="ch-say">${cn.foe ? `Tu joues ${C.me > 0 ? "la Lumière (blancs)" : "l'Ombre (noirs)"}.${C.said ? " " + esc(C.said) : ""}` : `Donne le code <b class="net-code sm">${cn.code}</b> à ton adversaire.`}</p></div></div>`
    : C.mode === "puzzle" ? `<div class="ch-foe puzzle"><div><small>PROBLÈME DU JOUR · MAT EN ${C.n}</small><b>${C.me > 0 ? "Les blancs" : "Les noirs"} jouent et matent</b>${C.said ? `<p class="ch-say">${esc(C.said)}</p>` : ""}</div></div>`
    : `<div class="ch-foe duo"><div><small>À DEUX SUR CE TÉLÉPHONE</small><b>Au tour de ${turn === "Lumière" ? "la Lumière (blancs)" : "l'Ombre (noirs)"}</b></div></div>`;
  let end = "";
  if (C.over) {
    const won = C.over.winner === C.me, draw = C.over.winner === 0;
    const title = C.mode === "lesson" ? "Leçon réussie" : C.mode === "duo" ? (draw ? "Partie nulle" : `Victoire de ${C.over.winner > 0 ? "la Lumière" : "l'Ombre"}`) : C.mode === "puzzle" ? (won ? "Problème résolu" : "Problème") : won ? "Victoire" : draw ? "Partie nulle" : "Défaite";
    const why = { mat: "par échec et mat", pat: "par pat", "50 coups": "règle des 50 coups", "matériel insuffisant": "matériel insuffisant", "répétition": "triple répétition", abandon: "par abandon", "leçon": "bien joué" }[C.over.over] || "";
    end = `<section class="ch-end ${won ? "won" : draw ? "draw" : "lost"}"><small>FIN DE PARTIE · ${esc(why)}</small><b>${title}</b>
      ${C.mode === "boss" ? `<p>Elo ${C.delta >= 0 ? "+" : ""}${C.delta} · ${S.elo} (${chessTitle(S.elo)})${won ? " · +20 XP de Savoir" : ""}</p>${C.newRank ? `<p class="ch-unlock">${ico("trophy")} Rang ${B.rank} conquis${B.rank !== "S" ? " : le boss suivant t'attend." : ". Tu as battu ton Ombre."}</p>` : ""}` : ""}
      <div class="cook-nav">${C.mode === "boss" ? `<button class="btn primary" data-action="chessboss" data-v="${won && C.b < 5 ? C.b + 1 : C.b}">${won && C.b < 5 ? "Boss suivant" : "Revanche"}</button>` : C.mode === "duo" ? `<button class="btn primary" data-action="chessduo">Rejouer</button>` : C.mode === "online" && cn.foe ? `<button class="btn primary" data-action="cnrematch">Revanche</button>` : C.mode === "lesson" ? `<button class="btn primary" data-action="chessnextlesson">Leçon suivante</button>` : ""}<button class="btn ghost" data-action="chessquit">Retour</button></div></section>`;
  }
  const promo = C.promo ? `<div class="ch-promo"><small>PROMOTION</small>${[5, 4, 3, 2].map((p) => `<button data-action="chesspromo" data-v="${p}"><span class="pc ${g.turn > 0 ? "w" : "b"}">${GLYPH[p]}</span></button>`).join("")}</div>` : "";
  const moves = C.sans.length ? `<div class="ch-moves">${C.sans.map((s, i) => `${i % 2 ? "" : `<em>${Math.floor(i / 2) + 1}.</em>`}<span>${esc(s)}</span>`).join(" ")}</div>` : "";
  return `<div class="tool-view left chess"><button class="back-link" data-action="chessquit">${BACK} Quitter la partie</button>
    ${head}<div class="ch-status">${chessBusy ? `<span class="ch-think">${B ? esc(bossName) : "La défense"} réfléchit…</span>` : C.over ? "" : `<span>Trait : ${turn}${Chess.inCheck(g) ? " · <b>échec</b>" : ""}</span>`}</div>
    ${chessBoard()}${promo}${end}${moves}
    ${C.over ? "" : `<div class="ch-tools">${C.mode === "boss" || C.mode === "duo" ? `<button class="btn ghost" data-action="chessundo" ${C.mode === "boss" && C.b >= 3 ? "disabled" : ""}>Annuler</button>` : ""}<button class="btn ghost" data-action="chessflip">Retourner</button>${C.mode === "boss" || C.mode === "duo" || (C.mode === "online" && cn.foe) ? `<button class="btn ghost" data-action="chessresign">Abandonner</button>` : ""}</div>`}
    ${C.mode === "boss" && C.b >= 3 && !C.over ? `<p class="sub small">À partir du rang B, impossible d'annuler un coup. Comme dans la vraie vie.</p>` : ""}</div>`;
}

function chessHome() {
  const S = chessState(), p = chessPuzzle(), solved = S.puzzles[today()];
  const next = CHESS_BOSSES.findIndex((b) => !S.beaten[b.rank]);
  return `<div class="tool-view left chess"><button class="back-link" data-action="arena" data-v="">${BACK} Arène</button>
    <div class="sys-tag">[SYSTÈME] L'ÉCHIQUIER</div><h2 class="big-title">Bats tes démons, pièce par pièce.</h2>
    <section class="card ch-elo"><div><small>TON CLASSEMENT</small><b>${S.elo}</b><em>${chessTitle(S.elo)}</em></div><div><small>PARTIES</small><b>${S.games}</b><em>${S.wins} victoire${S.wins > 1 ? "s" : ""}</em></div></section>
    <button class="card ch-puz ${solved ? "done" : ""}" data-action="chesspuzzle"><div><small>PROBLÈME DU JOUR · MAT EN ${p[2]}</small><b>${solved ? "Résolu aujourd'hui" : "Trouve le coup qui tue"}</b><em>${solved ? "Reviens demain pour le suivant." : "+10 XP de Savoir"}</em></div>${ico(solved ? "check" : "bolt")}</button>
    <h3 class="j-past-title">L'échelle des boss</h3>
    <div class="ch-ladder">${CHESS_BOSSES.map((B, i) => { const open = i <= (next < 0 ? 5 : next), beat = S.beaten[B.rank];
      return `<button class="ch-boss ${beat ? "beat" : ""} ${open ? "" : "locked"}" ${open ? `data-action="chessboss" data-v="${i}"` : "disabled"}><img src="assets/art/boss-${B.boss}.jpg" alt=""><i>${B.rank}</i><span><b>${esc(BOSSES[B.boss][0])}</b><em>${beat ? `${ico("check")} Vaincu` : open ? `${B.elo} Elo` : "Bats le rang précédent"}</em></span></button>`; }).join("")}</div>
    <h3 class="j-past-title">Les leçons du Système · ${CHESS_LESSONS.filter((L) => (S.lessons || {})[L.id]).length}/${CHESS_LESSONS.length}</h3>
    <div class="ch-lessons">${CHESS_LESSONS.map((L, i) => { const ok = (S.lessons || {})[L.id]; return `<button class="${ok ? "done" : ""}" data-action="chesslesson" data-v="${L.id}"><i>${ok ? ico("check") : i + 1}</i><span>${esc(L.title)}</span></button>`; }).join("")}</div>
    <h3 class="j-past-title">Contre un ami</h3>
    <button class="btn ghost" data-action="chessduo">À deux sur ce téléphone</button>
    ${cn.err ? `<p class="net-err">${esc(cn.err)}</p>` : ""}
    <div class="ch-online"><input id="cn-name" class="om-name" maxlength="14" placeholder="Ton prénom" value="${esc(state.netName || "")}" autocomplete="off">
      <button class="btn ghost" data-action="cncreate">Créer une partie en ligne</button>
      <div class="net-join"><input id="cn-code" class="om-name" maxlength="5" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="btn ghost" data-action="cnjoin">Rejoindre</button></div></div>
    <p class="sub small">Chaque victoire contre un boss : +20 XP de Savoir (2 par jour). Les boss jouent avec le moteur maison du Système, de plus en plus loin dans leurs calculs.</p></div>`;
}

// Arène : nouvelle carte et nouvelle route, sans toucher au reste.
const viewArenaFlat = viewArena;
viewArena = function () {
  if (ui.arena === "chess") return chessView();
  return viewArenaFlat().replace('<button class="arena-card" data-action="arena" data-v="duo">', `<button class="arena-card" data-action="arena" data-v="chess"><img src="assets/art/game-chess.jpg" alt="" loading="lazy" onerror="this.remove()"><div><small>STRATÉGIE · SOLO OU À DEUX</small><b>L'Échiquier</b><em>Six boss, un problème par jour.</em></div></button><button class="arena-card" data-action="arena" data-v="duo">`);
};
const arenaFlat = actions.arena;
actions.arena = (el) => { ui.ch = null; arenaFlat(el); };

actions.chessnextlesson = () => { const i = CHESS_LESSONS.findIndex((L) => L.id === ui.ch.lesson.id), L = CHESS_LESSONS[(i + 1) % CHESS_LESSONS.length]; actions.chesslesson({ dataset: { v: L.id } }); };

// ---------- Échecs en ligne : deux téléphones, un code de salon, l'hôte joue la Lumière ----------
const cn = { ch: null, code: "", me: null, foe: null, host: false, err: "" };
const cnSend = (p) => cn.ch && cn.ch.send({ type: "broadcast", event: "m", payload: p });
function cnLeave() { if (cn.ch) { cnSend({ t: "bye" }); cloud.client.removeChannel(cn.ch); } Object.assign(cn, { ch: null, code: "", foe: null, host: false }); }
function cnJoin(code, name, host) {
  if (!cloud.client) { cn.err = "Le mode en ligne n'est pas disponible sur cet appareil."; return render(); }
  cnLeave();
  Object.assign(cn, { code, host, me: { id: netId(), name }, err: "" });
  chessNew("online"); ui.ch.me = host ? 1 : -1; ui.ch.flip = !host;
  const ch = (cn.ch = cloud.client.channel("echecs-" + code, { config: { broadcast: { self: false }, presence: { key: cn.me.id } } }));
  ch.on("presence", { event: "sync" }, () => {
    const all = Object.values(ch.presenceState()).map((a) => a[0]).filter(Boolean).sort((a, b) => a.at - b.at);
    const foe = all.find((p) => p.id !== cn.me.id && p.host !== host);
    if (foe && !cn.foe) { cn.foe = foe; play("system"); vibrate(30); }
    render();
  });
  ch.on("broadcast", { event: "m" }, ({ payload: m }) => {
    const C = ui.ch; if (!C || C.mode !== "online") return;
    if (m.t === "move" && m.ply === C.sans.length) { const mv = Chess.moves(C.g).find((x) => x.f === m.f && x.t === m.to && (x.p || 0) === m.p); if (mv) { C.remote = true; chessMove(mv); } }
    else if (m.t === "resign" && !C.over) { C.over = { over: "abandon", winner: C.me }; C.said = "Ton adversaire abandonne."; awardExtra("chess", 20, "SAV", 2); play("levelup"); render(); }
    else if (m.t === "rematch") cnRestart(C.me < 0);
    else if (m.t === "bye") { cn.foe = null; if (!C.over) C.said = "Ton adversaire a quitté la partie."; render(); }
  });
  ch.subscribe(async (st) => {
    if (st === "SUBSCRIBED") await ch.track({ id: cn.me.id, name, host, at: Date.now() });
    else if (st === "CHANNEL_ERROR" || st === "TIMED_OUT") { cn.err = "Connexion impossible. Vérifie ton réseau."; ui.ch = null; render(); }
  });
  render(); window.scrollTo(0, 0);
}
// Revanche : on inverse les couleurs.
function cnRestart(white) { const foe = cn.foe; chessNew("online"); ui.ch.me = white ? 1 : -1; ui.ch.flip = !white; cn.foe = foe; render(); }
actions.cnrematch = () => { const white = ui.ch.me < 0; cnSend({ t: "rematch" }); cnRestart(white); };
const cnName = () => { const n = (document.getElementById("cn-name").value.trim() || "Joueur").slice(0, 14); state.netName = n; save(); return n; };
actions.cncreate = () => cnJoin(Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[(Math.random() * 23) | 0]).join(""), cnName(), true);
actions.cnjoin = () => { const c = document.getElementById("cn-code").value.trim().toUpperCase(); if (c.length !== 5) { cn.err = "Le code fait 5 lettres."; return render(); } cnJoin(c, cnName(), false); };
