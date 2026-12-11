// ---------- Le Royaume : chaque outil est un lieu, il s'illumine quand on y a agi aujourd'hui ----------
// [outil, nom du lieu, x %, y % sur la carte, préfixes des récompenses du jour qui l'allument]
const KINGDOM = [
  ["project", "Le Sommet", 23, 14, ["project"]],
  ["faith", "Le Temple", 52, 15, ["faith", "dhikr"]],
  ["library", "La Tour des Livres", 83, 15, ["book"]],
  ["focus", "La Forge", 25, 45, ["focus"]],
  ["arena", "L'Arène", 51, 43, ["arena", "chess"]],
  ["nutrition", "L'Auberge", 77, 46, ["recipe", "fuel", "plate"]],
  ["sport", "Le Dojo", 19, 68, ["sport"]],
  ["look", "Le Lac-Miroir", 51, 68, ["look"]],
  ["sleep", "La Tour de Lune", 85, 71, ["sleep", "lucid"]],
];
const placeLit = (pre) => (state.extra || []).some((e) => e.date === today() && pre.some((p) => e.kind.startsWith(p)));
function kingdomMap() {
  const lit = KINGDOM.filter((k) => placeLit(k[4])).length;
  return `<section class="kingdom"><div class="kg-head"><small>LE ROYAUME</small><b>${lit}/${KINGDOM.length} lieux illuminés aujourd'hui</b></div>
    <div class="kg-map"><div class="kg-inner"><img src="assets/art/kingdom-map.jpg" alt="" onerror="this.parentNode.classList.add('noimg')">
      ${KINGDOM.map(([id, name, x, y, pre]) => { const on = placeLit(pre); return `<button class="kg-place ${on ? "lit" : ""}" style="left:${x}%;top:${y}%" data-action="tool" data-v="${id}"><i></i><span>${esc(name)}</span></button>`; }).join("")}</div></div>
    <p class="sub small">Fais glisser la carte pour explorer. Agis dans un lieu pour l'illuminer. Le royaume entier allumé : ta journée rayonne.</p></section>`;
}

// ---------- Le héros évolue avec le rang : une forme par rang, de E à S ----------
const HERO_FORMS = { E: "Le Dormeur", D: "L'Apprenti", C: "Le Combattant", B: "Le Vétéran", A: "Le Maître", S: "La Légende" };
const HERO_LINES = {
  E: "Il vient de se réveiller. Tout reste à construire.",
  D: "Les poings bandés, il a commencé à s'entraîner.",
  C: "Une armure légère, une écharpe au vent : il ne recule plus.",
  B: "Le long manteau du chasseur. Son calme impressionne.",
  A: "Épaulières d'argent, aura visible. Les autres le suivent.",
  S: "Les runes brillent sur son manteau. Une légende vivante.",
};
function heroCard(compact = false) {
  const L = levelInfo(totalXp()), r = rankFor(L.lvl), i = RANKS.indexOf(r), next = RANKS[i + 1], letter = r.letter.toLowerCase();
  const fresh = state.heroSeen !== r.letter;
  if (compact) return `<button class="hero-mini ${fresh ? "fresh" : ""}" data-action="tab" data-v="profile" style="--rc:${r.color}"><img src="assets/art/hero-${letter}.png" alt=""><span><small>TON HÉROS · RANG ${r.letter}</small><b>${HERO_FORMS[r.letter]}</b><em>${next ? `Nouvelle forme au niveau ${next.min}` : "Forme ultime atteinte"}</em></span></button>`;
  if (fresh) { state.heroSeen = r.letter; setTimeout(save, 0); }
  const mine = state.avatar, redraw = mine && state.avatarRank && RANKS.findIndex((x) => x.letter === state.avatarRank) < i;
  return `<section class="hero-card ${fresh ? "fresh" : ""} ${mine ? "mine" : ""}" style="--rc:${r.color}"><div class="hc-stage"><div class="hc-aura"></div>${mine ? `<img class="hc-me" src="${safeImg(mine)}" alt="Ton chasseur">` : `<img src="assets/art/hero-${letter}.png" alt="">`}</div>
    <div class="hc-info"><small>FORME ${r.letter} · ${esc(r.name.toUpperCase())}</small><b>${mine ? esc(state.name) : HERO_FORMS[r.letter]}</b><p>${mine ? `Ton chasseur, au rang ${r.letter}. Son aura change à chaque nouveau rang.` : HERO_LINES[r.letter]}</p>
      ${redraw ? `<button class="hc-redraw" data-action="creator" data-v="1">Redessine-le au rang ${r.letter}</button>` : ""}
      ${next ? `<i class="pg-bar"><em style="width:${Math.round(((L.lvl - r.min) / (next.min - r.min)) * 100)}%"></em></i><em class="hc-next">Niveau ${L.lvl} · prochaine forme, ${HERO_FORMS[next.letter]}, au niveau ${next.min}</em>` : `<em class="hc-next">Tu as atteint la forme ultime.</em>`}</div>
    <div class="hc-forms">${RANKS.map((x, k) => `<span class="${k < i ? "past" : k === i ? "now" : "locked"}${k === i && mine ? " me" : ""}" style="--fc:${x.color}"><img src="${k === i && mine ? safeImg(mine) : `assets/art/hero-${x.letter.toLowerCase()}.png`}" alt=""><i>${x.letter}</i></span>`).join("")}</div></section>`;
}

// La carte s'ouvre centrée sur l'Arène.
const kgRenderFlat = window.render;
window.render = function (...a) { const r = kgRenderFlat.apply(this, a); const m = document.querySelector(".kg-map"); if (m && !m.dataset.c) { m.dataset.c = 1; m.scrollLeft = (m.scrollWidth - m.clientWidth) / 2; } return r; };
