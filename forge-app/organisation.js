// ---------- Ton organisation : le Système te questionne sur ta journée, ta semaine, ton mois et ton année ----------
// Chaque réponse sert : la journée et la semaine deviennent des quêtes au bon jour, le mois donne sa première étape à la semaine,
// l'année et le mois sont rappelés sur l'accueil et donnés au coach.
// state.orga = { day: {key, energy}, week: {key, busy, tasks: [{id, t, time, when, day, seen, drop}]}, month: {key, goal, step}, year: {key, goal, why, block} }
const ORG = ["day", "week", "month", "year"];
const ORG_DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const ORG_SLOTS = [["Ce matin", "Matin", 12], ["À midi", "Midi", 14], ["Cet après-midi", "Après-midi", 18], ["Ce soir", "Soir", 24]];
const ORG_BLOCKS = [["time", "Le manque de temps"], ["tired", "La fatigue"], ["phone", "Le téléphone"], ["alone", "Je suis seul face à ça"], ["fear", "La peur d'échouer"], ["start", "Je ne sais pas par où commencer"]];
// Conseil donné à la fin du point sur l'année, selon ce qui bloque.
const ORG_TIPS = { time: "Vise petit : 10 minutes par jour valent mieux que 2 heures jamais faites.", tired: "Ton sommeil passe en premier. Sans énergie, aucun plan ne tient.", phone: "Pose le téléphone dans une autre pièce pendant ta mission la plus importante.",
  alone: "Parle de ton objectif à une personne de confiance, ou ajoute-la à ton Cercle.", fear: "Un essai raté compte comme un entraînement. Le Système ne retire jamais de niveau.", start: "Commence par la toute première étape, même minuscule. La suite se dessine en avançant." };
const orgRead = () => (state && state.orga) || {};
const orgState = () => (state.orga = state.orga || {});
const orgMonday = (d = today()) => { const x = isoDay(d) === 7 ? addDays(d, 1) : d; return addDays(x, 1 - isoDay(x)); }; // le dimanche prépare la semaine suivante
const orgMonthDate = () => { const n = parseYmd(today()); return n.getDate() >= 25 ? new Date(n.getFullYear(), n.getMonth() + 1, 1) : n; }; // en fin de mois, on prépare le suivant
const orgKey = (h) => (h === "day" ? today() : h === "week" ? orgMonday() : h === "month" ? ymd(orgMonthDate()).slice(0, 7) : "");
const orgDone = (h) => { const x = orgRead()[h]; return !!(x && x.key && (h === "year" ? diffDays(x.key, today()) < 365 : x.key === orgKey(h))); };
const orgMonthName = () => orgMonthDate().toLocaleDateString("fr-FR", { month: "long" });
const orgNames = () => ({ day: "Aujourd'hui", week: isoDay(today()) === 7 ? "Semaine qui vient" : "Cette semaine", month: parseYmd(today()).getDate() >= 25 ? `En ${orgMonthName()}` : "Ce mois-ci", year: "L'année" });
const orgNext = () => ORG.find((h) => !orgDone(h));
const orgDayName = (d) => (d === today() ? "aujourd'hui" : d === addDays(today(), 1) ? "demain" : ORG_DAYS[isoDay(d) - 1] + (d > addDays(orgMonday(), 6) ? " prochain" : ""));

// ---------- Tâches de la semaine ----------
const orgTaskDone = (t) => Object.values(state.log || {}).some((day) => day["pl-w" + t.id]);
const orgTasks = () => ((orgRead().week || {}).tasks || []).filter((t) => !t.drop);
function orgWeek() {
  const O = orgState(), W = (O.week = O.week || { key: "", busy: [], tasks: [] });
  W.tasks = W.tasks || []; W.busy = W.busy || [];
  return W;
}
// « Dentiste mardi à 15h, rendre le dossier avant vendredi » : une tâche par morceau, avec son jour et son heure.
function orgParseWeek(raw) {
  const t0 = today(), out = [], first = orgMonday() > t0 ? orgMonday() : t0;
  const DAY = /(?:^|\s)(?:(?:d'ici|avant|pour|le|ce|dès)\s+)*(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|apr[eè]s-demain|demain|week-?end)(?=[\s,.;:!?]|$)\s*:?/i;
  for (const part of String(raw).split(/\n|;|,(?!\d)|[.!?](?:\s|$)|\s+(?:et|puis)\s+(?=(?:le\s+)?(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain)\b)/i)) {
    const m = part.match(DAY); let day = "";
    if (m) {
      const w = m[1].toLowerCase();
      if (/^apr/.test(w)) day = addDays(t0, 2);
      else if (w === "demain") day = addDays(t0, 1);
      else { const n = /week/.test(w) ? 6 : ORG_DAYS.indexOf(w) + 1; day = addDays(first, (n - isoDay(first) + 7) % 7); }
    }
    for (const it of planDump(m ? part.replace(m[0], " ") : part).items) out.push({ t: it.t.slice(0, 80), time: it.time || "", when: it.when || "", day });
  }
  return out;
}
// Jour choisi par le Système : le moins chargé, hors des journées déjà pleines.
function orgPlace() {
  const W = orgWeek(), t0 = today(), mon = orgMonday();
  let days = Array.from({ length: 7 }, (_, k) => addDays(mon, k)).filter((d) => d >= t0);
  if (new Date().getHours() >= 18 && days.length > 1) days = days.filter((d) => d !== t0);
  const free = days.filter((d) => !W.busy.includes(isoDay(d))), pool = free.length ? free : days;
  const load = (d) => W.tasks.filter((t) => !t.drop && t.day === d).length;
  for (const t of W.tasks) if (!t.drop && !t.day) t.day = [...pool].sort((a, b) => load(a) - load(b) || a.localeCompare(b))[0];
}
function orgAddTasks(list) {
  const W = orgWeek(), have = new Set(W.tasks.filter((t) => !t.drop && !orgTaskDone(t)).map((t) => t.t.toLowerCase()));
  let n = 0;
  for (const x of list) {
    if (orgTasks().filter((t) => !orgTaskDone(t)).length >= 20 || have.has(x.t.toLowerCase())) continue;
    have.add(x.t.toLowerCase());
    W.tasks.push({ id: Date.now().toString(36) + (n++).toString(36) + Math.floor(Math.random() * 1296).toString(36), ...x });
  }
  return n;
}
// Chaque jour : les tâches prévues (ou en retard) rejoignent les quêtes du jour. Une tâche retirée du jour n'y revient pas.
function orgSync() {
  if (!state || !orgTasks().length) return false;
  const d = today();
  // Tâche déplacée à un autre jour alors qu'elle était déjà dans la journée : elle en sort.
  let moved = false;
  const P0 = planOf(d);
  for (const t of orgTasks()) if (P0 && t.day > d && t.seen === d && !doneOn(d).includes("pl-w" + t.id)) { P0.items = P0.items.filter((x) => x.id !== "w" + t.id); t.seen = ""; moved = true; }
  const due = orgTasks().filter((t) => t.day && t.day <= d && t.seen !== d && !orgTaskDone(t));
  if (!due.length && !moved) return false;
  if (due.length) {
    const P = planEnsure();
    for (const t of due) {
      if (P.items.length >= 8) break; // journée pleine : la suite attend demain
      t.seen = d;
      if (!P.items.some((x) => x.id === "w" + t.id)) P.items.push({ id: "w" + t.id, t: t.t, time: t.day === d ? t.time : "", when: t.day === d ? t.when : "" });
    }
  }
  if (state.prioFrom && d >= state.prioFrom && !dayValidated(d)) planPrio(d);
  save(); planRemind();
  return true;
}
const planDelOrg = actions.plandel;
actions.plandel = (el) => {
  const t = orgTasks().find((x) => "w" + x.id === el.dataset.v);
  planDelOrg(el);
  if (t && !(planOf() || { items: [] }).items.some((x) => x.id === "w" + t.id)) { t.drop = 1; save(); }
};

// ---------- Les questions ----------
// type : text (une ligne ou plusieurs), one (un choix), many (plusieurs choix), days (placer les tâches).
// `save` enregistre la réponse ; `show` saute une question inutile.
const orgToday = () => planQuests(today()).filter((q) => q.plan !== "rest" && !doneOn(today()).includes(q.id));
const orgLeft = () => { const y = addDays(today(), -1), P = planOf(y); return P ? P.items.filter((x) => !x.id.startsWith("w") && !doneOn(y).includes("pl-" + x.id)) : []; };
const ORG_Q = {
  day: () => [
    { id: "left", type: "many", show: () => orgLeft().length, q: "Hier, il te restait ça. Tu le remets aujourd'hui ?", sub: "Garde seulement ce qui compte encore.", opts: () => orgLeft().map((x) => [x.id, x.t]), init: () => orgLeft().map((x) => x.id),
      save: (v) => { const P = planEnsure(); orgLeft().filter((x) => v.includes(x.id)).forEach((x) => { if (P.items.length < 8 && !P.items.some((y) => y.t === x.t)) P.items.push({ ...x, id: x.id + "r" }); }); } },
    { id: "todo", type: "text", area: 1, q: "Qu'est-ce que tu dois faire aujourd'hui ?", ph: "Cours jusqu'à 16h, réviser les maths, appeler maman à 18h, faire les courses",
      sub: () => (orgToday().length ? `Déjà noté : ${orgToday().map((q) => hqParse(q).title).join(", ")}. Ajoute le reste, en vrac.` : "Tout en vrac, ou dicte avec le micro du clavier. Les heures sont reconnues."),
      save: (v) => { const D = planDump(v), P = planEnsure(); D.items.forEach((it, k) => { if (P.items.length < 8 && !P.items.some((x) => x.t.toLowerCase() === it.t.toLowerCase())) P.items.push({ id: Date.now().toString(36) + k, t: it.t, time: it.time, when: it.when || "" }); }); if (D.rest) P.rest = true; } },
    { id: "top", type: "one", show: () => orgToday().length > 1, q: "Si tu n'en faisais qu'une seule, ce serait laquelle ?", sub: "Elle passe en tête de ta journée.", opts: () => orgToday().map((q) => [q.id.slice(3), hqParse(q).title]), init: () => (planOf() || {}).top || "",
      save: (v) => { planEnsure().top = v; } },
    { id: "free", type: "many", show: () => ORG_SLOTS.filter((s) => new Date().getHours() < s[2]).length > 1, q: "Tu es libre à quels moments ?", sub: "Ce qui n'a pas d'heure sera rangé là.", opts: () => ORG_SLOTS.filter((s) => new Date().getHours() < s[2]).map((s) => [s[0], s[1]]),
      save: (v) => {
        const P = planEnsure(), L = P.items.filter((x) => !x.time && (!x.when || x.auto) && !doneOn(today()).includes("pl-" + x.id)).sort((a, b) => (b.id === P.top) - (a.id === P.top));
        if (v.length) L.forEach((x, k) => { x.when = v[k % v.length]; x.auto = 1; });
      } },
    { id: "energy", type: "one", q: "Ton énergie aujourd'hui ?", sub: "Le Système adapte ce qu'il te demande.", opts: () => [["low", "À plat"], ["mid", "Normale"], ["high", "À fond"]], init: () => ((orgRead().day || {}).key === today() && orgRead().day.energy) || "",
      save: (v) => { const O = orgState(); O.day = { ...(O.day || {}), energy: v, on: today() }; } },
  ],
  week: () => [
    { id: "tasks", type: "text", area: 1, q: isoDay(today()) === 7 ? "Qu'est-ce que tu dois faire la semaine prochaine ?" : "Qu'est-ce que tu dois faire cette semaine ?", ph: "Dentiste mardi à 15h, rendre le dossier avant vendredi, voir Sam samedi, ranger ma chambre",
      sub: () => { const L = orgTasks().filter((t) => !orgTaskDone(t)); return L.length ? `Déjà noté : ${L.map((t) => t.t).join(", ")}. Ajoute le reste.` : "Rendez-vous, devoirs, courses, projets. Écris le jour si tu le connais, sinon le Système le choisit."; },
      save: (v) => { orgAddTasks(orgParseWeek(v)); } },
    { id: "busy", type: "many", q: "Quels jours sont déjà chargés ?", sub: "Cours, travail, famille : le Système évite d'y ajouter des choses.", opts: () => ORG_DAYS.map((n, k) => [String(k + 1), n[0].toUpperCase() + n.slice(1)]), init: () => orgWeek().busy.map(String),
      save: (v) => { orgWeek().busy = v.map(Number); } },
    { id: "place", type: "days", show: () => { orgPlace(); return orgTasks().some((t) => !orgTaskDone(t)); }, q: "Voilà ta semaine. Ça te va ?", sub: "Touche un jour pour déplacer une tâche. Le jour venu, elle devient une quête.", save: () => {} },
  ],
  month: () => [
    { id: "goal", type: "text", q: `Quel résultat tu veux à la fin ${/^[aeiouéèêh]/i.test(orgMonthName()) ? "d'" : "de "}${orgMonthName()} ?`, sub: "Un seul, assez précis pour savoir s'il est atteint.", ph: "Courir 5 km sans m'arrêter", init: () => ((orgRead().month || {}).key === orgKey("month") ? orgRead().month.goal : "") || "", need: 1,
      save: (v) => { const O = orgState(); O.month = { ...((O.month || {}).key === orgKey("month") ? O.month : {}), goal: v.slice(0, 120) }; } },
    { id: "step", type: "text", show: () => (orgRead().month || {}).goal, q: "Quelle est la toute première étape ?", sub: "Une chose faisable cette semaine. Elle rejoint tes quêtes.", ph: "Courir 10 minutes samedi",
      init: () => (orgRead().month || {}).step || "",
      save: (v) => { const M = orgState().month; if (v && v !== M.step) { orgAddTasks(orgParseWeek(v).slice(0, 1)); orgPlace(); } M.step = v.slice(0, 120); } },
  ],
  year: () => [
    { id: "goal", type: "text", q: "D'ici un an, qu'est-ce que tu veux avoir changé dans ta vie ?", sub: "Écris-le comme tu le dirais à un ami.", ph: "Avoir mon diplôme et être en forme", init: () => (orgRead().year || {}).goal || "", need: 1, save: (v) => { const O = orgState(); O.year = { ...(O.year || {}), goal: v.slice(0, 160) }; } },
    { id: "why", type: "text", show: () => (orgRead().year || {}).goal, q: "Pourquoi c'est important pour toi ?", sub: "Le Système te le rappellera les jours difficiles.", ph: "Pour que ma famille soit fière, et moi aussi", init: () => (orgRead().year || {}).why || "", save: (v) => { orgState().year.why = v.slice(0, 160); } },
    { id: "block", type: "one", show: () => (orgRead().year || {}).goal, q: "Qu'est-ce qui t'a le plus bloqué jusqu'ici ?", sub: "Pas de jugement. Ça aide le Système à te conseiller.", opts: () => ORG_BLOCKS, init: () => (orgRead().year || {}).block || "", save: (v) => { orgState().year.block = v; } },
  ],
};

// ---------- La fenêtre : une question par écran ----------
// Posée hors de #app : un rafraîchissement de l'accueil n'efface jamais ce que tu écris.
let orgEl = null;
function orgClose() { if (orgEl) orgEl.remove(); orgEl = null; orgSync(); render(); }
function orgOpen(h) {
  if (orgEl) orgEl.remove();
  const el = (orgEl = document.createElement("div")), steps = ORG_Q[h]();
  el.className = "modal conf-modal org-modal";
  let i = -1, dir = 1, val;
  const skip = (s) => s.show && !s.show();
  const go = (n) => {
    dir = n; i += n;
    while (steps[i] && skip(steps[i])) i += n;
    if (i < 0) { i = -1; return go(1); }
    if (!steps[i]) return finish();
    const s = steps[i]; val = s.init ? s.init() : s.type === "many" ? [] : "";
    draw();
  };
  const shell = (body) => { el.innerHTML = `<div class="sheet conf-sheet org-sheet" role="dialog" aria-modal="true"><button class="org-x" data-o="close" aria-label="Fermer">×</button>${body}</div>`; };
  const draw = () => {
    const s = steps[i], sub = typeof s.sub === "function" ? s.sub() : s.sub, opts = s.opts ? s.opts() : [];
    const on = (v) => (Array.isArray(val) ? val.includes(v) : val === v);
    const body = s.type === "text" ? `<textarea class="org-in" id="orgIn" rows="${s.area ? 4 : 2}" maxlength="${s.area ? 600 : 160}" aria-label="${esc(s.q)}" placeholder="${esc(s.ph || "")}">${esc(val)}</textarea>`
      : s.type === "days" ? `<div class="org-tasks">${orgTasks().filter((t) => !orgTaskDone(t)).map((t) => `<div class="org-task"><b>${t.time ? `${t.time.replace(":", "h")} · ` : ""}${esc(t.t)}</b><button class="org-del" data-o="del" data-id="${t.id}" aria-label="Retirer ${esc(t.t)}">×</button>
          <div class="org-dots">${orgWeekDays(t).map((d) => `<button class="${t.day === d ? "on" : ""}" data-o="day" data-id="${t.id}" data-v="${d}" aria-label="${ORG_DAYS[isoDay(d) - 1]}">${ORG_DAYS[isoDay(d) - 1].slice(0, 3)}</button>`).join("")}</div></div>`).join("")}</div>`
      : `<div class="org-opts">${opts.map(([v, n]) => `<button class="${on(v) ? "on" : ""}" data-o="pick" data-v="${esc(v)}" aria-pressed="${on(v)}">${esc(n)}</button>`).join("")}</div>`;
    shell(`<div class="sys-tag">[SYSTÈME] ${orgNames()[h].toUpperCase()}</div><h2>${esc(s.q)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ""}${body}
      <div class="ask-row">${steps.slice(0, i).some((x) => !skip(x)) ? `<button class="btn ghost" data-o="back">Retour</button>` : ""}<button class="btn primary" data-o="next">${s.type === "days" ? "C'est bon" : "Continuer"}</button></div>`);
    const inp = el.querySelector("#orgIn"); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  };
  const commit = () => {
    const s = steps[i];
    if (s.type === "text") val = el.querySelector("#orgIn").value.trim();
    if (s.need && !val) { toast("Écris au moins quelques mots, ou ferme pour y revenir plus tard."); return false; }
    s.save(val); save(); return true;
  };
  const finish = () => {
    const O = orgState(), was = orgDone(h);
    O[h] = { ...(O[h] || {}), key: h === "year" ? today() : orgKey(h) };
    save();
    if (h === "day") { const d = today(); planEnsure(); if (state.prioFrom && d >= state.prioFrom && !dayValidated(d)) planPrio(d); save(); planRemind(); if (typeof syncWidget === "function") syncWidget(); }
    orgSync(); render();
    if (!was) awardExtra("orga-" + h, 10, "DIS", 1);
    play("levelup"); vibrate(15);
    const nx = orgNext();
    shell(`<div class="sys-tag">[SYSTÈME] COMPRIS</div><h2>${{ day: "Ta journée est prête.", week: "Ta semaine est rangée.", month: "Ton cap du mois est fixé.", year: "Le Système sait où tu vas." }[h]}</h2>${orgRecap(h)}
      ${nx ? `<button class="btn primary" data-o="go" data-v="${nx}">Continuer : ${esc(orgNames()[nx])}</button><button class="link org-end" data-o="close">C'est tout pour l'instant</button>` : `<button class="btn primary" data-o="close">Voir mes quêtes</button>`}`);
  };
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-o]"); if (!b) return;
    const k = b.dataset.o, v = b.dataset.v, s = steps[i];
    if (k === "close") return orgClose();
    if (k === "go") return orgOpen(v);
    if (k === "back") return go(-1);
    if (k === "next") return commit() && go(1);
    if (k === "pick") { vibrate(8); if (s.type === "one") { val = v; s.save(v); save(); return go(1); } val = val.includes(v) ? val.filter((x) => x !== v) : [...val, v]; return draw(); }
    const t = orgTasks().find((x) => x.id === b.dataset.id); if (!t) return;
    if (k === "day") t.day = v;
    if (k === "del") { t.drop = 1; const P = planOf(); if (P && !doneOn(today()).includes("pl-w" + t.id)) P.items = P.items.filter((x) => x.id !== "w" + t.id); }
    save(); const sc = el.querySelector(".org-sheet"), y = sc.scrollTop; draw(); el.querySelector(".org-sheet").scrollTop = y;
  });
  document.body.appendChild(el);
  go(1);
}
// Les jours proposés pour une tâche : la semaine en cours à partir d'aujourd'hui, et toujours son propre jour.
function orgWeekDays(t) {
  const L = Array.from({ length: 7 }, (_, k) => addDays(orgMonday(), k)).filter((d) => d >= today());
  if (t.day && !L.includes(t.day)) { if (t.day < today()) L.unshift(t.day); else L.push(t.day); }
  return L;
}
function orgRecap(h) {
  const O = orgRead(), li = (L) => `<ul class="org-recap">${L.map((x) => `<li>${x}</li>`).join("")}</ul>`;
  if (h === "day") {
    const L = planQuests(today()).filter((q) => questsFor(today()).some((x) => x.id === q.id)), low = (O.day || {}).energy;
    return (L.length ? li(L.map((q) => esc(q.title))) : `<p class="sub">Rien de spécial : tes quêtes habituelles suffisent.</p>`) + (low === "low" ? `<p class="sub">Tu es à plat : 2 missions suffisent pour réussir ta journée.</p>` : low === "high" ? `<p class="sub">Tu es à fond : attaque tes quêtes secondaires après tes missions.</p>` : "");
  }
  if (h === "week") { const L = orgTasks().filter((t) => !orgTaskDone(t)).sort((a, b) => a.day.localeCompare(b.day)); return L.length ? li(L.map((t) => `<b>${orgDayName(t.day)}${t.time ? ` ${t.time.replace(":", "h")}` : ""}</b> · ${esc(t.t)}`)) : `<p class="sub">Semaine libre. Le Système s'occupe de tes quêtes.</p>`; }
  if (h === "month") { const t = O.month.step && orgTasks().find((x) => !orgTaskDone(x) && orgParseWeek(O.month.step).some((y) => y.t === x.t)); return li([`<b>Ton cap</b> · ${esc(O.month.goal)}`, ...(t ? [`<b>Première étape, ${orgDayName(t.day)}</b> · ${esc(t.t)}`] : [])]); }
  return li([`<b>Dans un an</b> · ${esc(O.year.goal)}`, ...(O.year.why ? [`<b>Pourquoi</b> · ${esc(O.year.why)}`] : [])]) + (ORG_TIPS[O.year.block] ? `<p class="sub">${ORG_TIPS[O.year.block]}</p>` : "");
}

// ---------- Carte sur l'accueil ----------
// En haut : une seule ligne, la prochaine question. Sous les quêtes : les caps et les quatre horizons.
function orgCard() {
  const nx = orgNext(); if (!nx) return "";
  const ask = { day: "Qu'est-ce que tu dois faire aujourd'hui ?", week: "Et cette semaine, qu'est-ce qui t'attend ?", month: "Quel résultat tu veux ce mois-ci ?", year: "Où tu veux être dans un an ?" }[nx];
  return `<button class="org-ask" data-action="orgopen" data-v="${nx}"><span><small class="org-k">TON ORGANISATION · ${ORG.filter(orgDone).length}/4</small><b>${ask}</b></span><i>Répondre</i></button>`;
}
function orgCap() {
  const nx = orgNext(), N = orgNames(), O = orgRead();
  const cap = [orgDone("month") && ["CE MOIS", O.month.goal], orgDone("year") && ["CETTE ANNÉE", O.year.goal]].filter(Boolean).map(([k, v]) => `<p class="org-cap"><small>${k}</small>${esc(v)}</p>`).join("");
  return `<section class="org-card"><small class="org-k">${cap ? "TON CAP" : "TON ORGANISATION"}</small>${cap}
    <div class="org-tiles">${ORG.map((h) => `<button class="${orgDone(h) ? "ok" : ""} ${h === nx ? "next" : ""}" data-action="orgopen" data-v="${h}">${orgDone(h) ? ico("check") : ""}${esc(N[h])}</button>`).join("")}</div></section>`;
}
actions.orgopen = (el) => orgOpen(el.dataset.v);
const viewQuestsOrg = viewQuests;
viewQuests = function () {
  const html = viewQuestsOrg();
  if (ui.screen !== "app" || ui.tab !== "quests" || ui.tf || ui.se || (typeof hqNight === "function" && hqNight())) return html;
  return html.replace('<div class="hq-sec">', () => `${orgCard()}<div class="hq-sec">`);
};
const renderOrg = window.render;
window.render = function (...a) { if (state && ui.screen === "app") orgSync(); return renderOrg.apply(this, a); };

// ---------- Ce que le coach sait, et ce qu'on envoie au développeur ----------
function orgLines() {
  const O = orgRead(), L = [];
  if (orgDone("year")) L.push(`objectif à un an : ${O.year.goal}`, O.year.why && `raison : ${O.year.why}`, O.year.block && `blocage : ${(ORG_BLOCKS.find((b) => b[0] === O.year.block) || [])[1]}`);
  if (orgDone("month")) L.push(`objectif du mois : ${O.month.goal}`);
  const T = orgTasks().filter((t) => !orgTaskDone(t)).slice(0, 10); if (T.length) L.push(`à faire cette semaine : ${T.filter((t) => !FAITH_TXT.test(t.t)).map((t) => `${t.t} (${orgDayName(t.day || today())})`).join(", ")}`);
  return L.filter((x) => x && !FAITH_TXT.test(x));
}
const coachProfileOrg = coachProfile;
coachProfile = function (...a) { const L = orgLines(); return coachProfileOrg.apply(this, a) + (L.length ? ", " + L.join(", ") : ""); };
const coachExportOrg = coachExport;
coachExport = function () { const L = orgLines(); return coachExportOrg() + (L.length ? ["", "", "ORGANISATION", ...L.map((x) => "- " + x)].join("\n") : ""); };
