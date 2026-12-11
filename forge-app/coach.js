// SOUL LEVELING : le Système en coach. Quêtes concrètes (heures calculées depuis le réveil), conseils précis,
// règles de la journée validées au bilan du soir, et un export lisible du profil pour l'analyser avec le joueur.
const hFmt = (t) => { const [h, m] = t.split(":"); return `${Number(h)}h${m === "00" ? "" : m}`; };
// Règles : ce qui se tient toute la journée, y compris les réflexes (« Silence stratégique : 3 secondes avant de répondre »).
const COACH_RULE = /^(zéro|zero|pas de|pas d'|aucun|aucune|sans |ni |jamais|boire \d|silence)|à chaque|chaque fois|avant de répondre|quand tu|(légumes|protéines).*repas/i;
const COACH_EVENING = /au lit|coucher|avant de dormir|journal|gratitude|réussies|bilan|préparer demain|préparer ton sac|relire tes notes|dépenses/i;
const COACH_EVENING_IDS = ["noscreen", "bedtime", "stretch", "plan", "journal", "gratitude", "expenses", "st-notes", "st-sac", "pl-rest"];
// « rule » : se tient toute la journée, se valide le soir. « evening » : à faire en fin de journée.
function coachKind(q) {
  if (q.id === "wake" || /^pas d'écran la 1/i.test(q.title)) return "";
  if (COACH_RULE.test(q.title)) return "rule";
  if (COACH_EVENING_IDS.includes(q.id) || COACH_EVENING.test(q.title)) return "evening";
  return "";
}

// Conseils de coach pour ce que le joueur a prévu lui-même (à la place du conseil générique « projet »).
const COACH_TIPS = [
  [/tiktok|reel|short|\bposts?\b|poster|publier|vid[ée]o|insta|youtube|marketing|contenu/i, "Filme une vidéo de 30 s et publie-la. Faite vaut mieux que parfaite."],
  [/réfléchir|reflechir|idée|idee|brainstorm/i, "10 minutes, papier et stylo : note 3 idées et garde la meilleure."],
  [/appli|\bapp\b|\bcod(e|er)\b|\bsite\b|projet/i, "Choisis une seule tâche précise, puis 45 min sans téléphone."],
  [/client|business|vendre|vente/i, "Une action qui rapporte : un message, un appel ou une relance."],
];
const PROJECT_SUB = PLAN_KINDS.find((k) => k[0] === "project")[5];

// Les quêtes du jour, rendues concrètes. Les objets du programme ne sont pas modifiés : on renvoie des copies.
const dayAdjustCoach = dayAdjust;
dayAdjust = function (d, L) {
  const bed = typeof bedTime === "function" ? bedTime() : "23:00";
  return dayAdjustCoach(d, L).map((q) => {
    if (/^au lit/i.test(q.title)) return { ...q, title: `Au lit à ${hFmt(bed)}`, sub: `Écrans coupés à ${hFmt(shiftTime(bed, -30))}, pour tenir ton réveil` };
    const ns = q.title.match(/^Pas d'écran (\d+) min avant de dormir/i);
    if (ns) return { ...q, title: `Pas d'écran à partir de ${hFmt(shiftTime(bed, -Number(ns[1])))}`, sub: "Un livre ou de la musique à la place" };
    if (q.sub === PROJECT_SUB) { const tip = COACH_TIPS.find(([re]) => re.test(q.title)); return { ...q, sub: tip ? tip[1] : "La plus petite prochaine étape, maintenant." }; }
    return q;
  });
};

// ---------- Bilan du soir : règles tenues ou pas, réveil de demain ----------
const CRACK_WHY = [["envie", "Une envie"], ["stress", "Stress ou fatigue"], ["social", "Une sortie"], ["imprevu", "Pas prévu"]];
const CRACK_TIP = {
  envie: "Demain, garde une alternative sous la main : fruit, yaourt ou noix.",
  stress: "Quand ça monte, 2 minutes de respiration avant de craquer. Le Souffle est dans Outils.",
  social: "En sortie, décide avant d'arriver ce que tu prendras.",
  imprevu: "Prépare le matin ce dont tu auras besoin dans la journée.",
};
const bilanDone = () => state.bilan === today();
const bilanOpenNow = () => new Date().getHours() >= 19;
function bilanRules() { const done = doneOn(today()); return questsFor(today()).filter((q) => coachKind(q) === "rule" && !done.includes(q.id)); }

function bilanCard() {
  if (bilanDone() || !bilanOpenNow()) return "";
  return `<button class="bilan-card" data-action="bilanopen"><span><small>BILAN DU SOIR · 30 S</small><b>Comment s'est passée ta journée ?</b><em>Le Système prépare demain avec toi.</em></span>${ico("arrow")}</button>`;
}
function bilanSheet() {
  const B = ui.bilan, head = `<div class="sys-tag">[SYSTÈME] BILAN DU SOIR</div>`;
  let body = "";
  if (B.step === "rule") {
    const q = questsFor(B.day || today()).find((x) => x.id === B.ids[B.i]);
    body = `<h2>${esc(q.title)}</h2><p class="sub">Tu as tenu aujourd'hui ?</p>
      <div class="ask-row"><button class="btn ghost" data-action="bilancrack">J'ai craqué</button><button class="btn primary" data-action="bilanheld">Tenu</button></div>`;
  } else if (B.step === "why") {
    body = `<h2>Ce n'est pas grave.</h2><p class="sub">Qu'est-ce qui t'a fait craquer ?</p>
      <div class="miss-why">${CRACK_WHY.map(([k, n]) => `<button class="btn ghost" data-action="bilanwhy" data-v="${k}">${n}</button>`).join("")}</div>`;
  } else if (B.step === "wake") {
    const w = state.answers.wake || "07:00", opts = [...new Set([shiftTime(w, -30), w, shiftTime(w, 30), shiftTime(w, 60)])];
    body = `<h2>Demain, tu te lèves à quelle heure ?</h2><p class="sub">Le Système cale ton réveil, ton coucher et tes quêtes dessus.</p>
      <div class="miss-why">${opts.map((t) => `<button class="btn ghost ${t === w ? "on" : ""}" data-action="bilanwake" data-v="${t}">${hFmt(t)}</button>`).join("")}</div>
      <input class="text-in miss-time" id="bilanTime" type="time" value="${w}"><button class="btn primary" data-action="bilanwake">Cette heure-là</button>`;
  } else {
    const w = state.answers.wake || "07:00", tips = [...new Set(Object.values(B.cracks))].map((k) => CRACK_TIP[k]);
    body = `<h2>Demain est prêt.</h2>
      <div class="bilan-sum"><p><b>Lever</b><span>${hFmt(w)}</span></p><p><b>Au lit ce soir</b><span>${hFmt(shiftTime(w, -8 * 60))}</span></p></div>
      ${tips.length ? `<div class="bilan-tips">${tips.map((t) => `<p>${ico("bolt")} ${esc(t)}</p>`).join("")}</div>` : `<p class="sub">Belle journée. Repose-toi bien.</p>`}
      <button class="btn primary" data-action="bilanclose">Bonne nuit</button>`;
  }
  return `<div class="modal" data-action="bilanclose"><div class="sheet miss-sheet" data-action="noop">${head}${body}</div></div>`;
}
const bilanNext = () => { const B = ui.bilan; B.i++; B.step = B.i < B.ids.length ? "rule" : "wake"; render(); };
actions.bilanopen = () => { const ids = bilanRules().map((q) => q.id); ui.bilan = { ids, i: 0, step: ids.length ? "rule" : "wake", cracks: {}, day: today() }; render(); };
actions.bilanheld = () => {
  // Jour fixé à l'ouverture : un bilan commencé avant minuit compte pour ce jour-là.
  const d = ui.bilan.day || today(), q = questsFor(d).find((x) => x.id === ui.bilan.ids[ui.bilan.i]);
  state.log[d] = state.log[d] || {};
  state.log[d][q.id] = { xp: q.xp, stat: q.stat };
  save(); vibrate(20); toast(`+${q.xp} XP · ${q.title}`);
  bilanNext();
};
actions.bilancrack = () => { ui.bilan.step = "why"; render(); };
actions.bilanwhy = (el) => {
  const id = ui.bilan.ids[ui.bilan.i];
  ui.bilan.cracks[id] = el.dataset.v;
  if (typeof missNote === "function") missNote(id, "crack-" + el.dataset.v);
  bilanNext();
};
actions.bilanwake = (el) => {
  const t = el.dataset.v || (document.getElementById("bilanTime") || {}).value || state.answers.wake;
  delete state.answers.wakeGoal;
  state.asked = { ...(state.asked || {}), wake: 1 };
  setWake(t);
  ui.bilan.step = "done"; render();
};
actions.bilanclose = () => {
  if (ui.bilan && ui.bilan.step === "done") { state.bilan = ui.bilan.day || today(); save(); }
  ui.bilan = null; render(); checkLevelUp();
};

const viewQuestsCoach = viewQuests;
viewQuests = function () {
  const html = viewQuestsCoach();
  if (ui.screen !== "app" || ui.tab !== "quests" || ui.tf || ui.se) return html;
  return html.replace('<div class="hq-sec">', `${bilanCard()}<div class="hq-sec">`) + (ui.bilan ? bilanSheet() : "");
};

// ---------- Mon profil pour le coach : un texte à copier et à envoyer ----------
function coachExport() {
  const a = state.answers, L = levelInfo(totalXp()), d = today(), done = doneOn(d), P = typeof prioOf === "function" ? prioOf(d) || [] : [];
  const val = (v) => (Array.isArray(v) ? v.join(", ") : String(v));
  const lines = [`SOUL LEVELING · profil pour le coach · ${d}`, `${state.name} · jour ${dayNumber()} · niveau ${L.lvl} · rang ${rankFor(L.lvl).letter} · série ${globalStreak()} j`, "", "RÉPONSES"];
  for (const [k, v] of Object.entries(a)) if (v !== "" && v != null && !(Array.isArray(v) && !v.length)) lines.push(`- ${k} : ${val(v)}`);
  lines.push("", "PROGRAMME");
  for (const q of state.quests) lines.push(`- ${q.title} · ${q.sub || ""} · ${q.stat}${q.days ? ` · jours ${q.days.join("")}` : ""}`);
  lines.push("", "AUJOURD'HUI");
  for (const q of questsFor(d)) {
    const st = done.includes(q.id) ? "fait" : typeof missOf === "function" && missOf()[q.id] ? `pas réussi (${missOf()[q.id]})` : typeof hqLaterOf === "function" && hqLaterOf(q.id) ? `plus tard ${hqLaterOf(q.id)}` : "à faire";
    lines.push(`- ${P.includes(q.id) ? "◆ " : ""}${q.title} · ${st}${coachKind(q) ? ` · ${coachKind(q)}` : ""}`);
  }
  const plan = typeof planOf === "function" && planOf(d);
  if (plan) lines.push("", "TA JOURNÉE", ...plan.items.map((it) => `- ${it.time || it.when || ""} ${it.t}`), plan.rest ? "- jour de repos" : "");
  lines.push("", "7 DERNIERS JOURS");
  for (let k = 7; k >= 1; k--) { const x = addDays(d, -k); lines.push(`- ${x} : ${doneOn(x).length} quêtes${dayValidated(x) ? ", validée" : ""}`); }
  const miss = Object.entries(state.miss || {}).flatMap(([x, m]) => Object.entries(m).map(([id, w]) => `- ${x} ${id} : ${w}`));
  if (miss.length) lines.push("", "ÉCHECS NOTÉS", ...miss);
  return lines.join("\n");
}
actions.coachexport = () => { ui.coachText = coachExport(); render(); };
actions.coachclose = () => { ui.coachText = null; render(); };
actions.coachcopy = async () => {
  const t = ui.coachText;
  try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(t); toast("Copié. Colle-le dans ta conversation."); } catch (e) { const x = document.getElementById("coachTxt"); x.select(); toast("Sélectionné : appuie sur Copier."); }
};
function coachSheet() {
  return `<div class="modal" data-action="coachclose"><div class="sheet miss-sheet" data-action="noop"><div class="sys-tag">[SYSTÈME] MON PROFIL</div>
    <h2>Tes réponses et ton programme</h2><p class="sub">Envoie ce texte pour qu'on analyse ton programme ensemble. Il ne part nulle part tout seul.</p>
    <textarea class="coach-txt" id="coachTxt" readonly>${esc(ui.coachText)}</textarea>
    <button class="btn primary" data-action="coachcopy">Partager ou copier</button></div></div>`;
}
const settingsCoach = viewSettings;
viewSettings = function () {
  const row = setRow(ico("chat"), "Envoyer mon profil", "Tes réponses et ton programme en texte, pour les analyser avec le développeur", chevron, 'data-action="coachexport"');
  return settingsCoach().replace('<a class="set-row" href="privacy.html"', `${row}<a class="set-row" href="privacy.html"`) + (ui.coachText ? coachSheet() : "");
};
