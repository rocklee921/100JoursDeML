// SOUL LEVELING — moteur d'échecs maison : règles complètes et recherche alpha-bêta.
// Plateau 0x88 : case = 16 × rangée + colonne, a1 = 0, h8 = 119. Pièces signées : blanc > 0, noir < 0.
// 1 pion, 2 cavalier, 3 fou, 4 tour, 5 dame, 6 roi.
const Chess = (() => {
  const PAWN = 1, KNIGHT = 2, BISHOP = 3, ROOK = 4, QUEEN = 5, KING = 6;
  const N_STEPS = [33, 31, 18, 14, -33, -31, -18, -14], B_STEPS = [17, 15, -17, -15], R_STEPS = [16, -16, 1, -1], K_STEPS = [...B_STEPS, ...R_STEPS];
  const LETTER = { 1: "p", 2: "n", 3: "b", 4: "r", 5: "q", 6: "k" }, FROM_LETTER = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
  const VALUE = [0, 100, 320, 330, 500, 900, 0];
  const on = (sq) => !(sq & 0x88);
  const name = (sq) => "abcdefgh"[sq & 7] + ((sq >> 4) + 1);
  const parse = (s) => "abcdefgh".indexOf(s[0]) + 16 * (Number(s[1]) - 1);
  // Droits de roque : 1 petit blanc, 2 grand blanc, 4 petit noir, 8 grand noir. Toucher une de ces cases les retire.
  const CASTLE_MASK = new Map([[0, ~2], [7, ~1], [4, ~3], [112, ~8], [119, ~4], [116, ~12]]);

  // Tables de position (vue des blancs, a8 en premier) : où chaque pièce est la plus utile.
  const PST = {
    1: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    2: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    3: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    4: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    5: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    6: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    7: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
  };
  const pst = (abs, sq, white, endgame) => { const r = sq >> 4, f = sq & 7, i = (white ? 7 - r : r) * 8 + f; return PST[abs === KING && endgame ? 7 : abs][i]; };

  function create(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {
    const g = { b: new Int8Array(128), turn: 1, castle: 0, ep: -1, half: 0, full: 1, kings: [0, 0], undo: [], keys: [] };
    const [rows, turn, castle, ep, half, full] = fen.trim().split(/\s+/);
    rows.split("/").forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (/\d/.test(ch)) { f += Number(ch); continue; }
        const abs = FROM_LETTER[ch.toLowerCase()], sq = 16 * (7 - i) + f, v = ch === ch.toUpperCase() ? abs : -abs;
        g.b[sq] = v; if (abs === KING) g.kings[v > 0 ? 0 : 1] = sq; f++;
      }
    });
    g.turn = turn === "b" ? -1 : 1;
    g.castle = (castle || "-").split("").reduce((m, c) => m | ({ K: 1, Q: 2, k: 4, q: 8 }[c] || 0), 0);
    g.ep = ep && ep !== "-" ? parse(ep) : -1;
    g.half = Number(half) || 0; g.full = Number(full) || 1;
    g.keys.push(key(g));
    return g;
  }
  function fen(g) {
    const rows = [];
    for (let r = 7; r >= 0; r--) {
      let s = "", e = 0;
      for (let f = 0; f < 8; f++) { const v = g.b[16 * r + f]; if (!v) { e++; continue; } if (e) { s += e; e = 0; } const l = LETTER[Math.abs(v)]; s += v > 0 ? l.toUpperCase() : l; }
      rows.push(s + (e || ""));
    }
    const c = [[1, "K"], [2, "Q"], [4, "k"], [8, "q"]].filter(([m]) => g.castle & m).map(([, l]) => l).join("") || "-";
    return `${rows.join("/")} ${g.turn > 0 ? "w" : "b"} ${c} ${g.ep >= 0 ? name(g.ep) : "-"} ${g.half} ${g.full}`;
  }
  const key = (g) => fen(g).split(" ").slice(0, 4).join(" ");

  function attacked(g, sq, by) {
    const b = g.b;
    const pf = by > 0 ? [-15, -17] : [15, 17];
    for (const d of pf) { const s = sq + d; if (on(s) && b[s] === by * PAWN) return true; }
    for (const d of N_STEPS) { const s = sq + d; if (on(s) && b[s] === by * KNIGHT) return true; }
    for (const d of K_STEPS) { const s = sq + d; if (on(s) && b[s] === by * KING) return true; }
    for (const d of B_STEPS) for (let s = sq + d; on(s); s += d) { const v = b[s]; if (v) { if (v === by * BISHOP || v === by * QUEEN) return true; break; } }
    for (const d of R_STEPS) for (let s = sq + d; on(s); s += d) { const v = b[s]; if (v) { if (v === by * ROOK || v === by * QUEEN) return true; break; } }
    return false;
  }
  const inCheck = (g, side = g.turn) => attacked(g, g.kings[side > 0 ? 0 : 1], -side);

  function pseudo(g, capturesOnly = false) {
    const b = g.b, me = g.turn, out = [];
    const add = (f, t, flag = "") => {
      const p = b[f], c = b[t];
      if (Math.abs(p) === PAWN && (t >> 4 === 7 || t >> 4 === 0)) for (const pr of [QUEEN, ROOK, BISHOP, KNIGHT]) out.push({ f, t, c, p: pr, flag });
      else out.push({ f, t, c, flag });
    };
    for (let f = 0; f < 128; f++) {
      if (!on(f)) { f += 7; continue; }
      const v = b[f]; if (!v || Math.sign(v) !== me) continue;
      const abs = Math.abs(v);
      if (abs === PAWN) {
        const up = me > 0 ? 16 : -16, start = me > 0 ? 1 : 6, last = me > 0 ? 6 : 1, one = f + up;
        if (!capturesOnly || f >> 4 === last) {
          if (on(one) && !b[one]) { add(f, one); if (!capturesOnly && f >> 4 === start && !b[one + up]) add(f, one + up, "d"); }
        }
        for (const d of [up - 1, up + 1]) { const t = f + d; if (!on(t)) continue; if (b[t] && Math.sign(b[t]) === -me) add(f, t); else if (t === g.ep) out.push({ f, t, c: -me * PAWN, flag: "e" }); }
      } else if (abs === KNIGHT || abs === KING) {
        for (const d of abs === KNIGHT ? N_STEPS : K_STEPS) { const t = f + d; if (!on(t)) continue; if (!b[t] ? !capturesOnly : Math.sign(b[t]) === -me) add(f, t); }
        if (abs === KING && !capturesOnly) {
          const [ks, qs, home] = me > 0 ? [1, 2, 4] : [4, 8, 116];
          if (f === home && !inCheck(g)) {
            if (g.castle & ks && !b[home + 1] && !b[home + 2] && b[home + 3] === me * ROOK && !attacked(g, home + 1, -me) && !attacked(g, home + 2, -me)) out.push({ f, t: home + 2, c: 0, flag: "k" });
            if (g.castle & qs && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === me * ROOK && !attacked(g, home - 1, -me) && !attacked(g, home - 2, -me)) out.push({ f, t: home - 2, c: 0, flag: "q" });
          }
        }
      } else {
        for (const d of abs === BISHOP ? B_STEPS : abs === ROOK ? R_STEPS : K_STEPS) for (let t = f + d; on(t); t += d) { if (!b[t]) { if (!capturesOnly) add(f, t); continue; } if (Math.sign(b[t]) === -me) add(f, t); break; }
      }
    }
    return out;
  }

  function make(g, m) {
    const b = g.b, me = g.turn, p = b[m.f];
    g.undo.push([m, g.castle, g.ep, g.half, g.kings[0], g.kings[1]]);
    b[m.t] = m.p ? me * m.p : p; b[m.f] = 0;
    if (m.flag === "e") b[m.t - (me > 0 ? 16 : -16)] = 0;
    if (m.flag === "k") { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = 0; }
    if (m.flag === "q") { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = 0; }
    if (Math.abs(p) === KING) g.kings[me > 0 ? 0 : 1] = m.t;
    for (const s of [m.f, m.t]) if (CASTLE_MASK.has(s)) g.castle &= CASTLE_MASK.get(s);
    g.ep = m.flag === "d" ? (m.f + m.t) >> 1 : -1;
    g.half = Math.abs(p) === PAWN || m.c ? 0 : g.half + 1;
    if (me < 0) g.full++;
    g.turn = -me;
  }
  function unmake(g) {
    const [m, castle, ep, half, k0, k1] = g.undo.pop(), b = g.b, me = -g.turn;
    b[m.f] = m.p ? me * PAWN : b[m.t]; b[m.t] = m.flag === "e" ? 0 : m.c;
    if (m.flag === "e") b[m.t - (me > 0 ? 16 : -16)] = m.c;
    if (m.flag === "k") { b[m.t + 1] = b[m.t - 1]; b[m.t - 1] = 0; }
    if (m.flag === "q") { b[m.t - 2] = b[m.t + 1]; b[m.t + 1] = 0; }
    g.castle = castle; g.ep = ep; g.half = half; g.kings[0] = k0; g.kings[1] = k1;
    if (me < 0) g.full--;
    g.turn = me;
  }
  function moves(g, capturesOnly = false) {
    const out = [];
    for (const m of pseudo(g, capturesOnly)) { make(g, m); if (!inCheck(g, -g.turn)) out.push(m); unmake(g); }
    return out;
  }

  // Coup joué pour de bon (garde la trace des positions pour la triple répétition).
  function play(g, m) { const s = san(g, m); make(g, m); g.keys.push(key(g)); return s; }
  function back(g) { unmake(g); g.keys.pop(); }

  function insufficient(g) {
    const left = [];
    for (let s = 0; s < 128; s++) if (on(s) && g.b[s] && Math.abs(g.b[s]) !== KING) left.push(Math.abs(g.b[s]));
    return left.length === 0 || (left.length === 1 && (left[0] === BISHOP || left[0] === KNIGHT));
  }
  // Résultat : null tant que la partie continue.
  function status(g) {
    if (!moves(g).length) return inCheck(g) ? { over: "mat", winner: -g.turn } : { over: "pat", winner: 0 };
    if (g.half >= 100) return { over: "50 coups", winner: 0 };
    if (insufficient(g)) return { over: "matériel insuffisant", winner: 0 };
    const k = g.keys[g.keys.length - 1];
    if (g.keys.filter((x) => x === k).length >= 3) return { over: "répétition", winner: 0 };
    return null;
  }

  function san(g, m) {
    const v = g.b[m.f], abs = Math.abs(v);
    let s;
    if (m.flag === "k") s = "O-O"; else if (m.flag === "q") s = "O-O-O";
    else {
      const cap = m.c || m.flag === "e";
      if (abs === PAWN) s = (cap ? "abcdefgh"[m.f & 7] + "x" : "") + name(m.t) + (m.p ? "=" + LETTER[m.p].toUpperCase() : "");
      else {
        const rivals = moves(g).filter((x) => x.t === m.t && x.f !== m.f && g.b[x.f] === v);
        let dis = "";
        if (rivals.length) dis = rivals.some((x) => (x.f & 7) === (m.f & 7)) ? (rivals.some((x) => x.f >> 4 === m.f >> 4) ? name(m.f) : name(m.f)[1]) : name(m.f)[0];
        s = LETTER[abs].toUpperCase() + dis + (cap ? "x" : "") + name(m.t);
      }
    }
    make(g, m);
    const chk = inCheck(g), mate = chk && !moves(g).length;
    unmake(g);
    return s + (mate ? "#" : chk ? "+" : "");
  }

  // Évaluation du point de vue du camp au trait.
  function evaluate(g, style = {}) {
    const b = g.b; let score = 0, mat = 0;
    for (let s = 0; s < 128; s++) if (on(s) && b[s] && Math.abs(b[s]) !== PAWN && Math.abs(b[s]) !== KING) mat += VALUE[Math.abs(b[s])];
    const endgame = mat <= 1400;
    for (let s = 0; s < 128; s++) {
      if (!on(s)) { s += 7; continue; }
      const v = b[s]; if (!v) continue;
      const abs = Math.abs(v), white = v > 0;
      let x = VALUE[abs] + pst(abs, s, white, endgame);
      if (style.aggro && abs !== KING) { const ek = g.kings[white ? 1 : 0]; x += style.aggro * (7 - Math.max(Math.abs((s >> 4) - (ek >> 4)), Math.abs((s & 7) - (ek & 7)))); }
      score += white ? x : -x;
    }
    return score * g.turn;
  }

  const MATE = 100000;
  const order = (list) => list.sort((a, b) => (b.c ? 10 * VALUE[Math.abs(b.c)] : 0) + (b.p ? 800 : 0) - (a.c ? 10 * VALUE[Math.abs(a.c)] : 0) - (a.p ? 800 : 0));
  /* Recherche : opts { depth, ms, noise (centipions de hasard), style } -> { move, score, depth }.
     Approfondissement progressif, élagage alpha-bêta, quiescence sur les prises. */
  function search(g, opts = {}) {
    const maxDepth = opts.depth || 3, deadline = Date.now() + (opts.ms || 1500), style = opts.style || {};
    let nodes = 0, stop = false;
    const quiesce = (alpha, beta, qd) => {
      nodes++;
      const stand = evaluate(g, style);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (qd > 6) return alpha;
      for (const m of order(moves(g, true))) {
        make(g, m); const s = -quiesce(-beta, -alpha, qd + 1); unmake(g);
        if (s >= beta) return beta;
        if (s > alpha) alpha = s;
      }
      return alpha;
    };
    const negamax = (depth, alpha, beta, ply) => {
      if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true;
      if (stop) return 0;
      const list = moves(g);
      if (!list.length) return inCheck(g) ? -MATE + ply : 0;
      if (ply && g.half >= 100) return 0;
      if (depth <= 0) return quiesce(alpha, beta, 0);
      for (const m of order(list)) {
        make(g, m); const s = -negamax(depth - 1, -beta, -alpha, ply + 1); unmake(g);
        if (stop) return 0;
        if (s >= beta) return beta;
        if (s > alpha) alpha = s;
      }
      return alpha;
    };
    let root = order(moves(g)), best = null;
    if (!root.length) return { move: null, score: inCheck(g) ? -MATE : 0, depth: 0 };
    for (let d = 1; d <= maxDepth; d++) {
      const scored = [];
      let alpha = -Infinity;
      for (const m of root) {
        make(g, m); const s = -negamax(d - 1, -Infinity, -alpha + (opts.noise ? opts.noise : 0), 1); unmake(g);
        if (stop) break;
        scored.push([m, s]);
        if (s > alpha) alpha = s;
      }
      if (stop && !scored.length) break;
      const noisy = scored.map(([m, s]) => [m, s + (opts.noise ? (Math.random() * 2 - 1) * opts.noise : 0), s]).sort((a, b) => b[1] - a[1]);
      best = { move: noisy[0][0], score: noisy[0][2], depth: d };
      root = [...noisy.map((x) => x[0]), ...root.filter((m) => !noisy.some((x) => x[0] === m))];
      if (stop || Math.abs(noisy[0][2]) > MATE - 1000) break;
    }
    return { ...best, nodes };
  }

  // Mat forcé en n coups pour le camp au trait : renvoie le premier coup, ou null.
  function mateIn(g, n) {
    const attack = (k) => {
      for (const m of moves(g)) {
        make(g, m);
        const replies = moves(g), ok = replies.length ? k > 1 && replies.every((r) => { make(g, r); const w = attack(k - 1); unmake(g); return w; }) : inCheck(g);
        unmake(g);
        if (ok) return m;
      }
      return null;
    };
    return attack(n);
  }

  function perft(g, d) { if (!d) return 1; let n = 0; for (const m of moves(g)) { make(g, m); n += perft(g, d - 1); unmake(g); } return n; }

  return { create, fen, moves, play, back, status, san, search, mateIn, inCheck, perft, name, parse, MATE, PAWN, KING };
})();
if (typeof module !== "undefined") module.exports = Chess;
