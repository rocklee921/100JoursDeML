// SOUL LEVELING — mécaniques propres à chaque outil : forge du Focus, humeur du Journal, duel des Révisions, expédition du Projet, aura du Look, nuits du Sommeil, lecture, constance de la Foi.
const dayBack = (n) => { const x = parseYmd(today()); x.setDate(x.getDate() - n); return ymd(x); };
const DOW = ["D", "L", "M", "M", "J", "V", "S"];
// Petit graphique en barres des derniers jours : values[i] vaut null quand il n'y a pas de donnée.
function miniBars(values, max, goal) {
  const n = values.length;
  return `<div class="mbars">${goal ? `<i class="mb-goal" style="bottom:${Math.min(100, (goal / max) * 100)}%"></i>` : ""}${values.map((v, i) => `<span><em class="${v === null ? "none" : goal && v >= goal ? "ok" : ""}" style="height:${v === null ? 4 : Math.max(6, Math.min(100, (v / max) * 100))}%"></em><small>${DOW[parseYmd(dayBack(n - 1 - i)).getDay()]}</small></span>`).join("")}</div>`;
}

// ---------- Focus : la Forge. 100 minutes de concentration forgent une arme ----------
const FORGE_STEP = 100;
const FORGE_WEAPONS = ["Dague de l'Éveil", "Lame du Matin", "Sabre du Silence", "Épée de Constance", "Lance du Défi", "Hache de Volonté", "Katana du Vide", "Glaive d'Acier froid", "Faux du Temps", "Marteau de Titan", "Lame des Mille Heures", "Épée du Monarque"];
function focusForge() {
  const min = (state.extra || []).filter((e) => e.kind === "focus").reduce((n, e) => n + (e.min || 0), 0), got = Math.min(FORGE_WEAPONS.length, Math.floor(min / FORGE_STEP)), cur = min % FORGE_STEP;
  const today3 = (state.extra || []).filter((e) => e.kind === "focus" && e.date === today()).length, next = FORGE_WEAPONS[got];
  return `<section class="card forge"><div class="forge-top"><div><small>LA FORGE</small><b>${next ? esc(next) : "Arsenal complet"}</b></div><div class="week-pips">${[0, 1, 2].map((i) => `<i class="${i < today3 ? "on" : ""}"></i>`).join("")}<small>${today3}/3 sessions aujourd'hui</small></div></div>
    ${next ? `<i class="pg-bar forge-bar"><em style="width:${cur}%"></em></i><small class="pr-next">${cur}/${FORGE_STEP} minutes de concentration pour forger cette arme</small>` : ""}
    <div class="armory">${FORGE_WEAPONS.map((w, i) => `<div class="${i < got ? "on" : i === got ? "cur" : ""}">${ico(i < got ? "blade" : "lock")}<small>${i <= got ? esc(w) : "? ? ?"}</small></div>`).join("")}</div>
    <p class="sub small">${Math.floor(min / 60)} h ${min % 60} min de concentration au total. Chaque minute chauffe la forge.</p></section>`;
}

// ---------- Journal : humeur du jour, courbe et souvenir ----------
const MOODS = ["Au plus bas", "Bas", "Neutre", "Bien", "Au top"];
actions.mood = (el) => { state.moods = state.moods || {}; state.moods[today()] = Number(el.dataset.v); for (const k of Object.keys(state.moods).sort().slice(0, -60)) delete state.moods[k]; vibrate(12); play("select"); save(); render(); };
function journalPlus() {
  const M = state.moods || {}, cur = M[today()], vals = Array.from({ length: 14 }, (_, i) => (M[dayBack(13 - i)] === undefined ? null : M[dayBack(13 - i)] + 1)), filled = vals.filter((v) => v !== null);
  const avg = filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : 0, words = Object.values(state.journal || {}).reduce((n, t) => n + String(t).split(/\s+/).filter(Boolean).length, 0);
  const keys = Object.keys(state.journal || {}).filter((k) => k < dayBack(6)).sort(), memKey = keys.includes(dayBack(7)) ? dayBack(7) : keys[keys.length - 1];
  return `<section class="card moodc"><small>TON HUMEUR AUJOURD'HUI</small><div class="mood-row">${MOODS.map((m, i) => `<button class="m${i} ${cur === i ? "on" : ""}" data-action="mood" data-v="${i}"><i></i>${m}</button>`).join("")}</div>
    ${filled.length >= 2 ? `<small class="mt">TES 14 DERNIERS JOURS</small>${miniBars(vals, 5)}<p class="sub small">Humeur moyenne : ${MOODS[Math.round(avg) - 1].toLowerCase()}. ${words} mots écrits depuis le début.</p>` : `<p class="sub small">Note ton humeur chaque jour : ta courbe apparaît dès le deuxième jour.</p>`}</section>
    ${memKey ? `<section class="card memory"><small>IL Y A ${diffDays(memKey, today())} JOURS, TU ÉCRIVAIS</small><p>${esc(String(state.journal[memKey]).slice(0, 260))}${String(state.journal[memKey]).length > 260 ? "…" : ""}</p></section>` : ""}`;
}

// ---------- Révisions : chaque session est un duel contre l'Oubli ----------
const gradeBase = actions.grade;
actions.grade = (el) => {
  const R = (ui.duel = ui.duel || { ok: 0, ko: 0 }), S = (state.rev = state.rev || { ok: 0, ko: 0 }), ok = el.dataset.v === "1";
  R[ok ? "ok" : "ko"]++; S[ok ? "ok" : "ko"]++; play(ok ? "select" : "error");
  gradeBase(el);
};
actions.duelend = () => { ui.duel = null; ui.review = false; render(); };
function revisionPlus() {
  const cards = state.cards || [], boxes = [0, 1, 2, 3, 4].map((b) => cards.filter((c) => (c.box || 0) === b).length), max = Math.max(1, ...boxes), S = state.rev || { ok: 0, ko: 0 }, tot = S.ok + S.ko;
  const D = ui.duel, names = ["Nouvelles", "J+1", "J+3", "J+7", "Acquises"];
  return `${D && D.ok + D.ko ? `<section class="card duel ${D.ok >= D.ko ? "won" : ""}"><small>DUEL CONTRE L'OUBLI · DERNIÈRE SESSION</small><b>${D.ok} coups portés · ${D.ko} coups reçus</b><p class="sub small">${D.ok >= D.ko ? "Tu as repoussé l'Oubli. Les cartes ratées reviennent demain." : "L'Oubli a pris l'avantage. Elles reviennent demain : c'est comme ça qu'on retient."}</p><button class="link" data-action="duelend">Fermer</button></section>` : ""}
    ${cards.length ? `<section class="card boxes"><small>TA MÉMOIRE · ${tot ? `${Math.round((S.ok / tot) * 100)} % DE BONNES RÉPONSES` : "5 PALIERS"}</small><div class="box-row">${boxes.map((n, i) => `<div><em style="height:${Math.max(6, (n / max) * 100)}%"></em><b>${n}</b><small>${names[i]}</small></div>`).join("")}</div>
      <p class="sub small">Chaque bonne réponse fait monter la carte d'un palier. Une erreur la renvoie au début.</p></section>` : ""}`;
}

// ---------- Projet : l'expédition vers le sommet ----------
const PROJECT_STAGES = [[0, "Camp de base"], [25, "Premier col"], [50, "Mi-parcours"], [75, "Dernier mur"], [100, "Sommet"]];
const stepBase = actions.stepdone;
actions.stepdone = (el) => {
  const p = state.projects[0], before = p.steps.length ? p.steps.filter((x) => x.done).length / p.steps.length : 0;
  stepBase(el);
  const after = p.steps.filter((x) => x.done).length / p.steps.length;
  if (after > before) { p.last = today(); save(); const st = [...PROJECT_STAGES].reverse().find(([m]) => after * 100 >= m), st0 = [...PROJECT_STAGES].reverse().find(([m]) => before * 100 >= m); if (st[0] > st0[0]) { play("levelup"); toast(`Étape de l'expédition atteinte · ${st[1]}`); } }
};
function projectPlus(p) {
  const n = p.steps.length, done = p.steps.filter((x) => x.done).length, pct = n ? Math.round((done / n) * 100) : 0, idle = p.last ? diffDays(p.last, today()) : null;
  return `<section class="card trek"><small>L'EXPÉDITION</small><div class="trek-line"><i style="width:${pct}%"></i>${PROJECT_STAGES.map(([m, name]) => `<span class="${pct >= m ? "on" : ""}" style="left:${m}%"><b></b><small>${name}</small></span>`).join("")}</div>
    <p class="sub small">${pct >= 100 ? "Sommet atteint. Fixe-toi un nouveau projet ou ajoute des étapes." : idle === null ? "Coche ta première étape pour quitter le camp de base." : idle === 0 ? "Tu as avancé aujourd'hui. L'élan est là." : idle <= 2 ? `Dernière avancée il y a ${idle} jour${idle > 1 ? "s" : ""}. Garde le rythme.` : `Aucune avancée depuis ${idle} jours. Une seule petite étape suffit à repartir.`}</p></section>`;
}

// ---------- Look : l'aura du jour ----------
function lookPlus() {
  const done = state.look && state.look.date === today() ? state.look.done.length : 0, total = LOOK_DAILY.length, pct = Math.round((done / total) * 100), days = new Set((state.extra || []).filter((e) => e.kind === "look").map((e) => e.date)).size;
  const R = 34, C = 2 * Math.PI * R;
  return `<section class="card aura a${pct >= 100 ? 2 : pct >= 60 ? 1 : 0}"><div class="aura-img"><img src="assets/art/tool-look.jpg" alt=""><svg class="dr-ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="${R}" class="bg"/><circle cx="40" cy="40" r="${R}" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg></div>
    <div><small>TON AURA DU JOUR</small><b>${pct >= 100 ? "Rayonnante" : pct >= 60 ? "Présente" : pct > 0 ? "Faible" : "Éteinte"}</b><em>${done}/${total} gestes faits · ${days} jour${days > 1 ? "s" : ""} à 100 %</em></div></section>`;
}

// ---------- Sommeil : journal des nuits ----------
actions.nightsave = () => {
  const b = document.getElementById("night-bed"), w = document.getElementById("night-wake");
  if (!b || !w || !/^\d\d:\d\d$/.test(b.value) || !/^\d\d:\d\d$/.test(w.value)) return;
  const [bh, bm] = b.value.split(":").map(Number), [wh, wm] = w.value.split(":").map(Number), h = Math.round((((wh * 60 + wm - bh * 60 - bm + 1440) % 1440) / 60) * 10) / 10;
  state.nights = state.nights || {}; state.nights[today()] = { bed: b.value, wake: w.value, h };
  for (const k of Object.keys(state.nights).sort().slice(0, -30)) delete state.nights[k];
  awardExtra("sleep", 10, "ENE", 1); save(); render();
};
function sleepPlus() {
  const N = state.nights || {}, cur = N[today()], vals = Array.from({ length: 7 }, (_, i) => (N[dayBack(6 - i)] ? N[dayBack(6 - i)].h : null)), filled = vals.filter((v) => v !== null);
  const avg = filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : 0, debt = filled.reduce((n, v) => n + Math.max(0, 8 - v), 0), last = Object.keys(N).sort().pop();
  return `<section class="card nights"><small>JOURNAL DES NUITS</small>${cur ? `<b>${String(cur.h).replace(".", ",")} h de sommeil cette nuit</b>` : `<b>Comment était ta nuit ?</b>`}
    <div class="night-form"><label>Couché<input type="time" id="night-bed" class="time-set" value="${cur ? cur.bed : last ? N[last].bed : "23:30"}"></label><label>Levé<input type="time" id="night-wake" class="time-set" value="${cur ? cur.wake : state.answers.wake || "07:00"}"></label><button class="btn small" data-action="nightsave">${cur ? "Corriger" : "Noter (+10 XP)"}</button></div>
    ${filled.length ? `${miniBars(vals, 10, 8)}<p class="sub small">Moyenne : ${avg.toFixed(1).replace(".", ",")} h par nuit. ${debt >= 1 ? `Dette de sommeil sur 7 jours : ${debt.toFixed(1).replace(".", ",")} h. Couche-toi 30 minutes plus tôt ce soir.` : "Aucune dette de sommeil. Continue."}</p>` : `<p class="sub small">Note tes heures chaque matin. Le trait marque l'objectif de 8 heures.</p>`}</section>`;
}

// ---------- Bibliothèque : pages lues ----------
actions.pages = (el) => {
  state.pages = state.pages || {}; const d = today(), was = state.pages[d] || 0;
  state.pages[d] = Math.max(0, was + Number(el.dataset.v));
  for (const k of Object.keys(state.pages).sort().slice(0, -60)) delete state.pages[k];
  if (was < 10 && state.pages[d] >= 10) awardExtra("book-pages", 10, "SAV", 1);
  vibrate(10); save(); render();
};
function libraryPlus() {
  const P = state.pages || {}, cur = P[today()] || 0, vals = Array.from({ length: 7 }, (_, i) => (P[dayBack(6 - i)] ? P[dayBack(6 - i)] : null)), total = Object.values(P).reduce((a, b) => a + b, 0);
  return `<section class="card pagesc"><small>LECTURE DU JOUR</small><div class="pages-row"><button data-action="pages" data-v="-5" aria-label="Retirer 5 pages">−</button><div><b>${cur}</b><em>pages lues aujourd'hui</em></div><button data-action="pages" data-v="5" aria-label="Ajouter 5 pages">+</button></div>
    ${miniBars(vals, Math.max(20, ...vals.filter((v) => v !== null)), 10)}<p class="sub small">${cur >= 10 ? "Objectif du jour atteint." : `Encore ${10 - cur} pages pour l'objectif du jour (+10 XP).`} ${total} pages lues en tout, soit environ ${Math.max(0, Math.floor(total / 250))} livre${Math.floor(total / 250) > 1 ? "s" : ""}.</p></section>`;
}

// ---------- Foi : constance sur 14 jours ----------
function faithPlus() {
  const ex = (state.extra || []).filter((e) => e.kind.startsWith("faith-") || e.kind === "dhikr"), per = (d) => ex.filter((e) => e.date === d).length, max = Math.max(1, ...Array.from({ length: 14 }, (_, i) => per(dayBack(i))));
  return `<section class="card constance"><small>TA CONSTANCE · 14 JOURS</small><div class="heat-row">${Array.from({ length: 14 }, (_, i) => { const n = per(dayBack(13 - i)); return `<i style="--o:${n ? 0.25 + 0.75 * (n / max) : 0}" class="${n ? "on" : ""}"></i>`; }).join("")}</div>
    <p class="sub small">Une case par jour, plus claire quand ta pratique est complète. La régularité compte plus que l'intensité.</p></section>`;
}
