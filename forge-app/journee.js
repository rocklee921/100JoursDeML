// ---------- Ta journée : le Système adapte les quêtes à ce que tu as vraiment prévu ----------
// Tu écris (ou dictes) tes engagements du jour : ils deviennent des quêtes avec leur heure, un conseil utile et un rappel.
// Jour de repos : les séances de salle sortent de la journée, une récupération courte les remplace.
// Les missions prioritaires suivent : ton objectif reste, tes engagements passent devant les choix automatiques.
const PLAN_KINDS = [
  ["run", /\bcour(ir|se|u)\b|footing|jogging|running/i, "FOR", 30, "run", "Échauffe-toi 5 min, puis un rythme où tu peux encore parler."],
  ["sport", /salle|muscu|séance|seance|sport|vélo|velo|natation|nager|foot|basket|boxe|yoga|marche\b|randonn/i, "FOR", 30, "muscu", "Bois de l'eau avant et note ce que tu as fait en rentrant."],
  ["care", /hôpital|hopital|pharmacie|médoc|medoc|médic|medic|médecin|medecin|docteur|ordonnance|urgences|malade/i, "DIS", 30, "shield", "Avant de partir : ordonnance, carte Vitale, téléphone chargé. Note les questions à poser."],
  ["meal", /mang|dîner|diner|déjeuner|dejeuner|repas|resto|restaurant|apéro|apero/i, "ENE", 20, "food", "Une vraie assiette, de l'eau, et tu t'arrêtes quand tu n'as plus faim."],
  ["learn", /révis|revis|\bcours\b|exam|partiel|lire|lecture|étudi|etudi|devoir/i, "SAV", 25, "book", "Un seul sujet, téléphone dans une autre pièce, 25 minutes pour commencer."],
  ["people", /\bvoir\b|copine|copain|ami|pote|famille|parents|mère|mere|père|pere|sœur|soeur|frère|frere|anniv|rejoindre/i, "SOC", 25, "people", "Téléphone rangé pendant le moment ensemble. Écoute plus que tu ne parles."],
  ["task", /travail|boulot|taf|rdv|rendez|réunion|reunion|appel|dossier|papiers|courses|banque|poste|admin/i, "DIS", 20, "work", "Prépare ce qu'il faut 10 minutes avant de partir."],
];
const PLAN_CHIPS = [["Je vois quelqu'un", "Voir "], ["Je mange dehors", "Manger chez "], ["Sport prévu", "Courir à 19h"], ["Rendez-vous", "À 21h, "]];
const GYM = /séance|seance|salle|muscu|entraînement|entrainement|programme|pompes|sport|workout|cardio/i;

const planOf = (d = today()) => (state.plan && state.plan[d]) || null;
function planKind(t) { return PLAN_KINDS.find((k) => k[1].test(t)) || ["other", null, "DIS", 20, "target", "Fixe-toi une heure et tiens-la."]; }
// « vers 21 hr 22 hr à l'hôpital » : on garde la première heure, et le reste devient le titre.
function planParse(raw) {
  let t = raw.trim().replace(/\s+/g, " ");
  const m = t.match(/(?:(?:^|\s)(?:vers|à|a|dès|des)\s+)?\b([01]?\d|2[0-3])\s*(?:h|hr|heures?|:)\s*([0-5]\d)?(?!\s*(?:h|hr|heures?)\b)\b(?:\s*(?:-|à|a|ou|et)?\s*([01]?\d|2[0-3])\s*(?:h|hr|heures?)\s*([0-5]\d)?\b)?/i);
  let time = "";
  // « 2h de révisions » est une durée, pas une heure : on ne garde que les heures de 6h à 23h.
  if (m && Number(m[1]) >= 6) { time = `${pad(Number(m[1]))}:${m[2] || "00"}`; t = t.slice(0, m.index) + " " + t.slice(m.index + m[0].length); }
  t = t.replace(/\s+/g, " ").replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "")
    .replace(/^(aujourd'?hui|ce soir|ce matin|cet? apr[eè]s?-?m(idi)?|cet aprem)\s+/i, "")
    .replace(/^(je\s+(vais|dois|veux|compte)|j'?vais|jv|jdois|faut que j'?|il faut que j'?|il faut|vais|dois)\s+/i, "")
    .replace(/^aller\s+(?:a|à)\s+/i, "Aller à ").replace(/\s+(etc|quoi|tu vois)\.?$/i, "").replace(/^(aller\s+)(voir|manger|courir)\b/i, "$2");
  return { t: t ? t[0].toUpperCase() + t.slice(1) : "", time };
}
// Message en vrac : on le découpe en engagements, on repère le jour de repos et les prénoms (« avec elle » devient « avec Léa »).
const PLAN_REST = /repos|pas (à|a) la salle|pas de (salle|sport|muscu|séance|seance)|pas (de )?sport/i;
function planDump(raw) {
  const parts = raw.replace(/\b(etc|tu vois)\b\.?/gi, " ").split(/\n|;|\.\s|\s(?:mais|et ensuite|ensuite|puis|après|apres|et après|et apres|et je|et jv|et j'vais)\s/i).map((x) => x.trim()).filter(Boolean);
  let rest = false, name = "";
  const items = [];
  for (const part of parts) {
    if (PLAN_REST.test(part) && !/voir|mang|cour|hôpital|hopital/i.test(part.replace(PLAN_REST, ""))) { rest = true; continue; }
    if (PLAN_REST.test(part)) rest = true;
    const who = part.match(/\b(?:voir|chez|avec|rejoindre)\s+([A-ZÀ-Ÿa-zà-ÿ][a-zà-ÿ'-]{1,20})/i);
    if (who && !/^(elle|lui|eux|moi|toi|la|le|les|ma|mon|mes|un|une|des)$/i.test(who[1])) name = who[1][0].toUpperCase() + who[1].slice(1);
    let p = part.replace(PLAN_REST, " ");
    if (name) p = p.replace(/\b(chez|avec)\s+(elle|lui)\b/gi, `$1 ${name}`).replace(new RegExp(`\\b${name}\\b`, "gi"), name);
    p = p.replace(new RegExp(`\\b(${name || "§"})\\s+(la|le)\\s+(ma|mon)\\s+`, "i"), "$1, $3 ");
    const it = planParse(p);
    if (it.t.length > 2) items.push(it);
  }
  return { rest, items };
}
function planQuests(d) {
  const P = planOf(d); if (!P) return [];
  const items = [...(P.items || [])].sort((a, b) => (a.time || "99") .localeCompare(b.time || "99")).map((it) => {
    const k = planKind(it.t);
    return { id: "pl-" + it.id, title: (it.time ? `${it.time.replace(":", "h")} · ` : "") + it.t, sub: k[5], stat: k[2], xp: k[3], plan: k[0], time: it.time };
  });
  if (P.rest) items.push({ id: "pl-rest", title: "Récupération : 10 min d'étirements", sub: "Jour de repos : pas de salle, mais le corps bouge un peu. Hanches, dos, épaules.", stat: "FOR", xp: 15, plan: "rest" });
  return items;
}
// Appelé par questsFor (app.js) : les quêtes du programme, retouchées par le plan du jour.
function dayAdjust(d, L) {
  const P = planOf(d); if (!P) return L;
  return [...planQuests(d), ...(P.rest ? L.filter((q) => !(q.stat === "FOR" && GYM.test(q.title + " " + q.id))) : L)];
}

// Missions prioritaires : l'objectif d'abord, puis tes engagements (les plus tôt d'abord), puis le choix du Système.
function planPrio(d) {
  const P = planOf(d), base = prioPick(d), L = questsFor(d).map((q) => q.id), done = doneOn(d);
  const plans = planQuests(d).filter((q) => q.plan !== "rest");
  const ids = [], why = [], slots = [];
  const add = (id, w, s) => { if (id && L.includes(id) && !ids.includes(id) && ids.length < 3) { ids.push(id); why.push(w); slots.push(s); } };
  const old = state.prio && state.prio[d];
  if (old && old.ids[0] && done.includes(old.ids[0])) add(old.ids[0], old.why[0], (old.slots || PRIO_SLOTS)[0]);
  else add(base.ids[0], base.why[0], PRIO_SLOTS[0]);
  plans.forEach((q) => add(q.id, "Tu l'as prévu aujourd'hui : le Système le compte comme une vraie mission.", "TON PLAN"));
  base.ids.forEach((id, k) => add(id, base.why[k], PRIO_SLOTS[k]));
  if (P && P.rest && ids.length < 3) add("pl-rest", "Jour de repos : on récupère sans casser la série.", "REPOS");
  state.prio = state.prio || {};
  state.prio[d] = { ids, why, slots, swapped: [] };
}
function planChanged() {
  const d = today();
  if (state.prioFrom && d >= state.prioFrom) planPrio(d);
  save(); planRemind(); if (typeof syncWidget === "function") syncWidget(); render();
}

// Rappel 30 minutes avant chaque engagement à heure fixe (et à l'heure pile s'il est trop proche).
const PLAN_NOTE_IDS = Array.from({ length: 12 }, (_, k) => 300 + k);
async function planRemind() {
  const N = typeof plugin === "function" && plugin("LocalNotifications"); if (!N || !state) return;
  await N.cancel({ notifications: PLAN_NOTE_IDS.map((id) => ({ id })) }).catch(() => {});
  const list = planQuests(today()).filter((q) => q.time).slice(0, 12).map((q, k) => {
    const [h, m] = q.time.split(":").map(Number), at = new Date(); at.setHours(h, m, 0, 0);
    let when = new Date(at.getTime() - 30 * 60000); if (when < new Date()) when = at;
    return when > new Date() && { id: PLAN_NOTE_IDS[k], title: `[SYSTÈME] ${q.time.replace(":", "h")} · ${q.title.replace(/^\d+h\d+ · /, "")}`, body: q.sub, sound: "default", schedule: { at: when, allowWhileIdle: true } };
  }).filter(Boolean);
  if (list.length) await N.schedule({ notifications: list }).catch(() => {});
}

// ---------- Carte « Ta journée » sur l'accueil ----------
function planCard() {
  const d = today(), P = planOf(d), items = planQuests(d).filter((q) => q.plan !== "rest");
  // Replié sur une ligne tant qu'on ne l'ouvre pas : les missions restent visibles dès l'arrivée.
  if (!ui.planEdit && !P) {
    return `<button class="plan-card plan-mini" data-action="planedit">
      <span class="plan-ico">${ico("compass")}</span>
      <span class="plan-sum"><small>TA JOURNÉE</small><b>Qu'as-tu de prévu aujourd'hui ? Le Système adapte tes quêtes.</b></span>
      <span class="plan-mod">Écrire</span></button>`;
  }
  if (!ui.planEdit) {
    return `<button class="plan-card plan-mini" data-action="planedit">
      <span class="plan-ico">${ico("compass")}</span>
      <span class="plan-sum"><small>TA JOURNÉE${P.rest ? " · REPOS" : ""}</small><b>${items.length ? items.map((q) => esc(q.title)).join(" · ") : P.rest ? "Jour de repos, sans salle" : "Rien de spécial prévu"}</b></span>
      <span class="plan-mod">Modifier</span></button>`;
  }
  return `<section class="plan-card">
    <small class="plan-k">[SYSTÈME] TA JOURNÉE</small>
    <b class="plan-q">Qu'est-ce que tu as de prévu aujourd'hui ?</b>
    <p class="plan-p">Écris tout en vrac ou dicte avec le micro du clavier. Le Système refait tes quêtes du jour, avec un rappel avant chaque heure fixe.</p>
    <div class="plan-chips">
      <button class="plan-chip ${P && P.rest ? "on" : ""}" data-action="planrest">${ico("sleep")} Jour de repos</button>
      ${PLAN_CHIPS.map(([n, v]) => `<button class="plan-chip" data-action="planfill" data-v="${esc(v)}">${n}</button>`).join("")}
    </div>
    <div class="plan-add"><textarea id="planIn" rows="3" enterkeyhint="done" placeholder="En vrac, comme tu le dirais : repos aujourd'hui, je vois Léa, on mange chez elle puis on court, vers 21h hôpital pour les médicaments de ma sœur"></textarea><button class="btn primary" data-action="planadd">Adapter ma journée</button></div>
    ${items.length ? `<div class="plan-list">${items.map((q) => `<div class="plan-it"><span class="plan-it-ico">${ico(planKind(q.title)[4])}</span><span><b>${esc(q.title)}</b><em>${esc(q.sub)}</em></span><button class="plan-x" data-action="plandel" data-v="${esc(q.id.slice(3))}" aria-label="Retirer">×</button></div>`).join("")}</div>` : ""}
    <div class="plan-foot">${P ? `<button class="btn" data-action="plandone">C'est tout pour aujourd'hui</button>` : `<button class="link" data-action="plannone">Rien de spécial aujourd'hui</button>`}</div>
  </section>`;
}
function planEnsure() { state.plan = state.plan || {}; const d = today(); state.plan[d] = state.plan[d] || { rest: false, items: [] }; for (const k of Object.keys(state.plan).sort().slice(0, -30)) delete state.plan[k]; return state.plan[d]; }
actions.planadd = () => {
  const inp = document.getElementById("planIn"), raw = inp ? inp.value : "";
  const D = planDump(raw);
  if (!D.items.length && !D.rest) return toast("Écris ce que tu as prévu, par exemple : 19h courir avec Léa.");
  const P = planEnsure(), room = 8 - P.items.length;
  D.items.slice(0, Math.max(0, room)).forEach((it, k) => P.items.push({ id: Date.now().toString(36) + k, t: it.t, time: it.time }));
  if (D.rest) P.rest = true;
  ui.planEdit = true; vibrate(15); planChanged();
  toast(`${D.items.length ? `${D.items.length} engagement${D.items.length > 1 ? "s" : ""} ajouté${D.items.length > 1 ? "s" : ""}` : ""}${D.rest ? `${D.items.length ? ", " : ""}jour de repos noté` : ""}. Tes quêtes sont à jour.`);
  setTimeout(() => { const i = document.getElementById("planIn"); if (i) i.focus(); }, 50);
};
actions.planfill = (el) => { const i = document.getElementById("planIn"); if (!i) return; i.value = el.dataset.v; i.focus(); i.setSelectionRange(i.value.length, i.value.length); };
actions.planrest = () => { const P = planEnsure(); P.rest = !P.rest; ui.planEdit = true; vibrate(15); planChanged(); toast(P.rest ? "Jour de repos : la salle sort de tes quêtes, 10 min d'étirements à la place." : "Séances remises dans ta journée."); };
actions.plandel = (el) => { const P = planOf(); if (!P) return; const id = el.dataset.v; if (doneOn(today()).includes("pl-" + id)) return toast("Déjà accomplie : elle reste dans ta journée."); P.items = P.items.filter((x) => x.id !== id); ui.planEdit = true; planChanged(); };
actions.plandone = () => { ui.planEdit = false; render(); };
actions.plannone = () => { planEnsure(); ui.planEdit = false; save(); render(); };
actions.planedit = () => { ui.planEdit = true; render(); };
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target && e.target.id === "planIn") { e.preventDefault(); actions.planadd(); } });

// La carte s'affiche en tête des missions, avant les priorités.
const missionBoardPlan = missionBoard;
missionBoard = function (todo) { return planCard() + missionBoardPlan(todo); };

// Missions prioritaires qui pointent vers une quête disparue (programme allégé, jour de repos) : le Système les remplace.
const prioOfPlan = prioOf;
prioOf = function (d) {
  const ids = prioOfPlan(d);
  if (!ids || d !== today()) return ids;
  const L = questsFor(d).filter((q) => !q.event).map((q) => q.id), P = state.prio[d];
  if (ids.every((id) => L.includes(id)) || ids.some((id) => doneOn(d).includes(id) && !L.includes(id))) return ids;
  const keep = ids.map((id, k) => [id, P.why[k], (P.slots || PRIO_SLOTS)[k]]).filter(([id]) => L.includes(id));
  const fill = L.filter((id) => !keep.some(([x]) => x === id)).sort((a, b) => questDone14(a) - questDone14(b));
  while (keep.length < Math.min(3, L.length) && fill.length) keep.push([fill.shift(), "Remplace une mission qui n'est plus dans ta journée.", "CHAPITRE"]);
  state.prio[d] = { ids: keep.map((x) => x[0]), why: keep.map((x) => x[1]), slots: keep.map((x) => x[2]), swapped: P.swapped || [] };
  setTimeout(save, 0);
  return state.prio[d].ids;
};
if (state) setTimeout(planRemind, 3000);
