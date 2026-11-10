// SOUL LEVELING — outils complémentaires : écoute, sommeil, jeux, look, partage, visuels.
// Chargé après app.js et avant sound.js.
"use strict";

// ---------- Visuels et liens ----------
const WATCH_SITES = [["Netflix", "https://www.netflix.com/search?q="], ["Prime Video", "https://www.primevideo.com/search/ref=atv_sr_sug?phrase="], ["Disney+", "https://www.disneyplus.com/search?q="], ["Apple TV", "https://tv.apple.com/fr/search?term="]];
const BOOK_SHOPS = [["Fnac", "https://www.fnac.com/SearchResult/ResultList.aspx?Search="], ["Amazon", "https://www.amazon.fr/s?k="], ["Audible", "https://www.audible.fr/search?keywords="]];
const whereToFind = (sites, q, label) => `<div class="where"><small>${label}</small>${sites.map(([n, u]) => `<a href="${u}${encodeURIComponent(q)}" target="_blank" rel="noopener">${n}</a>`).join("")}</div>`;
const cover = (key, alt) => `<span class="cover"><i>${esc(alt[0])}</i>${COVERS[key] ? `<img loading="lazy" src="${COVERS[key]}" alt="" onerror="this.remove()">` : ""}</span>`;
// Le visuel généré s'affiche dès que le fichier existe. Sinon, on garde le bandeau illustré.
const visual = (name, emoji, cls = "") => `<div class="visual ${cls}"><span>${emoji}</span><img src="assets/art/${name}.webp" alt="" onerror="this.remove()"></div>`;
const shuffled = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [x[i], x[j]] = [x[j], x[i]]; } return x; };

function pickerInput(capture) {
  const inp = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", hidden: true });
  if (capture) inp.setAttribute("capture", "environment");
  document.body.appendChild(inp);
  return inp;
}

// ---------- Photo du plat ----------
const dishInput = pickerInput(true);
actions.dishphoto = () => { dishInput.value = ""; dishInput.click(); };
dishInput.addEventListener("change", async () => {
  const file = dishInput.files && dishInput.files[0];
  const r = RECIPES[ui.recipe];
  if (!file || !r) return;
  try {
    const photo = await shrinkPhoto(file);
    state.dishes = [{ name: r.name, photo, date: today() }, ...(state.dishes || [])].slice(0, 12);
    save();
    const cooked = awardExtra("recipe", 20, "ENE", 1);
    const bonus = awardExtra("recipe-photo", 10, "ENE", 1);
    if (!cooked && !bonus) toast("Photo ajoutée. L'XP est déjà comptée aujourd'hui.");
    ui.recipe = null;
    render();
  } catch { toast("Impossible de lire cette photo. Réessaie."); }
});

// ---------- Écoute ----------
const DISTRESS = /suicid|me tuer|en finir|plus envie de vivre|envie de mourir|me faire du mal|me scarif|disparaître pour toujours/i;
function viewListen() {
  ui.coachMode = "ecoute";
  const msgs = ((ui.chat = ui.chat || {}).ecoute = ui.chat.ecoute || []);
  const help = `<div class="help-line ${msgs.some((m) => m.role === "user" && DISTRESS.test(m.content)) ? "alert" : ""}"><b>Tu ne vas pas bien ?</b> Appelle le <a href="tel:3114">3114</a>, gratuit et disponible 24 h/24. En cas de danger immédiat : <a href="tel:112">112</a>.</div>`;
  if (!cloud.enabled || !cloud.user) return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ÉCOUTE</div><h2 class="big-title">Un espace pour parler.</h2>${help}
    ${mangaCard({ kicker: "Écoute", title: "Connecte-toi d'abord.", text: "Cet espace répond grâce à l'IA sur le serveur. Crée ton compte dans l'onglet Guilde.", seal: false })}</div>`;
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] ÉCOUTE</div><h2 class="big-title">Un espace pour parler.</h2>${help}
    <div class="chat" id="chat">${msgs.length ? msgs.map((m) => `<div class="bubble ${m.role}">${esc(m.content).replace(/\n/g, "<br>")}</div>`).join("") : `<div class="bubble assistant">Je t'écoute, sans jugement. Qu'est-ce qui occupe ta tête en ce moment ?</div>`}
      ${ui.coachBusy ? `<div class="bubble assistant typing">En train d'écrire…</div>` : ""}</div>
    ${ui.coachError ? `<p class="auth-err">${esc(ui.coachError)}</p>` : ""}
    <form class="g-add" id="coach-form"><label class="text-wrap">${ico("pen")}<input class="text-in" name="m" maxlength="800" placeholder="Écris ce que tu ressens…" autocomplete="off" required></label><button class="btn small" type="submit" ${ui.coachBusy ? "disabled" : ""}>Envoyer</button></form>
    <p class="sub small">Une IA, pas un psychologue : elle ne pose pas de diagnostic et ne remplace pas un professionnel. Tes messages sont traités par OpenAI pour générer la réponse et ne sont pas enregistrés dans l'appli.</p></div>`;
}

// ---------- Sommeil ----------
const sleepRun = { kind: null, token: 0, stopAudio: null, end: 0 };
function noiseBed(type, level = 0.5) {
  if (!audioInit()) return () => {};
  const c = snd.ctx, len = c.sampleRate * 8, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "rain") d[i] = w * 0.5;
      else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = buf; s.loop = true;
  f.type = "lowpass"; f.frequency.value = type === "rain" ? 6500 : 900;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 3);
  s.connect(f).connect(g).connect(snd.master);
  let lfo = null;
  if (type === "waves") {
    lfo = c.createOscillator(); lfo.frequency.value = 0.1;
    const depth = c.createGain(); depth.gain.value = level * 0.7;
    lfo.connect(depth).connect(g.gain); lfo.start();
  }
  s.start();
  return () => {
    const e = c.currentTime;
    g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), e); g.gain.exponentialRampToValueAtTime(0.0001, e + 2);
    s.stop(e + 2.1);
    if (lfo) lfo.stop(e + 2.1);
  };
}
function speakSoft(text) {
  return new Promise((done) => {
    const fallback = setTimeout(done, text.length * 95 + 2500);
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR"; u.rate = 0.72; u.pitch = 0.85; u.volume = 0.9;
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("fr"));
    if (v) u.voice = v;
    u.onend = () => { clearTimeout(fallback); done(); };
    speechSynthesis.speak(u);
  });
}
function stopSleep() {
  if (!sleepRun.kind) return;
  sleepRun.kind = null;
  sleepRun.token++;
  if (window.speechSynthesis) speechSynthesis.cancel();
  if (sleepRun.stopAudio) sleepRun.stopAudio();
  sleepRun.stopAudio = null;
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sleepLine = (t) => { const el = document.getElementById("sl-line"); if (el) el.textContent = t; };
async function runHypnosis(token) {
  for (const line of SLEEP_SCRIPT) {
    if (token !== sleepRun.token) return;
    sleepLine(line);
    await speakSoft(line);
    await pause(3800);
  }
  if (token === sleepRun.token) { stopSleep(); render(); }
}
async function runShuffle(token) {
  for (const word of shuffled(SLEEP_WORDS)) {
    if (token !== sleepRun.token) return;
    sleepLine(word);
    speakSoft(word);
    await pause(14000);
  }
  if (token === sleepRun.token) { stopSleep(); render(); }
}
actions.sleeptab = (el) => { ui.sleepTab = el.dataset.v; render(); };
actions.sleepmin = (el) => { ui.sleepMin = Number(el.dataset.v); render(); };
actions.sleepstart = (el) => {
  stopSleep();
  const kind = el.dataset.v, token = ++sleepRun.token;
  sleepRun.kind = kind;
  if (kind === "hypno" || kind === "shuffle") sleepRun.stopAudio = noiseBed("brown", 0.22);
  else {
    sleepRun.stopAudio = noiseBed(kind, 0.55);
    setTimeout(() => { if (token === sleepRun.token) { stopSleep(); render(); } }, (ui.sleepMin || 30) * 60000);
  }
  awardExtra("sleep", 10, "ENE", 1);
  render();
  if (kind === "hypno") runHypnosis(token);
  if (kind === "shuffle") runShuffle(token);
};
actions.sleepstop = () => { stopSleep(); render(); };
function viewSleep() {
  if (sleepRun.kind) {
    const name = { hypno: "Hypnose", shuffle: "Mélange d'images" }[sleepRun.kind] || SLEEP_SOUNDS.find(([k]) => k === sleepRun.kind)[1];
    return `<div class="tool-view sleep-stage"><div class="moon"></div><small>${esc(name)}</small>
      <p id="sl-line">${sleepRun.kind === "hypno" || sleepRun.kind === "shuffle" ? "Installe-toi…" : "Ferme les yeux. Le son s'arrêtera tout seul."}</p>
      <button class="btn ghost" data-action="sleepstop">Arrêter</button><p class="sub small">Garde l'appli ouverte et baisse la luminosité.</p></div>`;
  }
  const tab = ui.sleepTab || "hypno";
  const body = {
    hypno: `<section class="card"><h3>Hypnose du soir · 6 min</h3><p class="sub">Une voix douce relâche ton corps de la tête aux pieds, puis te fait descendre dix marches. Allonge-toi et mets des écouteurs.</p></section><button class="btn primary" data-action="sleepstart" data-v="hypno">Commencer</button>`,
    shuffle: `<section class="card"><h3>Le jeu du sommeil</h3><p class="sub">Un mot toutes les 14 secondes. Imagine-le en détail : sa couleur, sa forme, l'endroit où il se trouve. Ces images sans lien occupent l'esprit et empêchent les pensées de tourner.</p></section><button class="btn primary" data-action="sleepstart" data-v="shuffle">Jouer</button>`,
    sound: `<div class="seg wide">${[15, 30, 60].map((n) => `<button class="${(ui.sleepMin || 30) === n ? "on" : ""}" data-action="sleepmin" data-v="${n}">${n} min</button>`).join("")}</div>
      <div class="sessions">${SLEEP_SOUNDS.map(([k, n]) => `<button class="session" data-action="sleepstart" data-v="${k}"><b>${n}</b><small>S'arrête en douceur après ${ui.sleepMin || 30} minutes</small></button>`).join("")}</div>`,
  }[tab];
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] SOMMEIL</div><h2 class="big-title">Éteins la journée.</h2>
    <div class="seg wide">${[["hypno", "Hypnose"], ["shuffle", "Jeu"], ["sound", "Sons"]].map(([k, n]) => `<button class="${tab === k ? "on" : ""}" data-action="sleeptab" data-v="${k}">${n}</button>`).join("")}</div>${body}
    <p class="sub small">Une détente, pas un soin. Si tu dors mal depuis plusieurs semaines, parles-en à un médecin. Ne l'écoute pas en conduisant.</p></div>`;
}

// ---------- Jeux de l'esprit ----------
const GAME_TABS = [["culture", "Culture", "SAV"], ["mots", "Mots", "SAV"], ["psycho", "Psycho", "MEN"], ["speech", "Éloquence", "SOC"]];
function gameItems(cat) {
  if (cat !== "psycho") return shuffled(GAME_QUIZ[cat]).slice(0, 5).map(([q, o, a]) => ({ q, o, a: o[a] }));
  return shuffled(GAME_QUIZ.psycho).slice(0, 5).map(([q, a]) => ({ q, o: shuffled([BIASES[a], ...shuffled(BIASES.filter((b) => b !== BIASES[a])).slice(0, 3)]), a: BIASES[a] }));
}
let speechTimer = null;
function stopSpeech() { clearInterval(speechTimer); speechTimer = null; ui.speechOn = false; }
actions.gametab = (el) => { stopSpeech(); ui.gameTab = el.dataset.v; ui.game = null; ui.speechDone = false; render(); };
actions.gamestart = () => { const cat = ui.gameTab || "culture"; ui.game = { cat, items: gameItems(cat), i: 0, score: 0, pick: null }; render(); };
actions.gamepick = (el) => {
  const g = ui.game;
  if (g.pick !== null) return;
  g.pick = el.dataset.v;
  if (g.pick === g.items[g.i].a) { g.score++; play("select"); } else play("error");
  render();
};
actions.gamenext = () => {
  const g = ui.game;
  g.i++; g.pick = null;
  if (g.i === g.items.length && g.score >= 3) awardExtra("game-" + g.cat, 15, GAME_TABS.find(([k]) => k === g.cat)[2], 1);
  render();
};
actions.speechnew = () => { stopSpeech(); ui.speechDone = false; ui.speech = SPEECH_TOPICS[(Math.random() * SPEECH_TOPICS.length) | 0]; render(); };
actions.speechgo = () => {
  ui.speechOn = true; ui.speechEnd = Date.now() + 60000;
  play("system");
  render();
  speechTimer = setInterval(() => {
    const left = Math.max(0, Math.ceil((ui.speechEnd - Date.now()) / 1000));
    const el = document.getElementById("sp-left");
    if (el) el.textContent = left;
    if (!left) { stopSpeech(); ui.speechDone = true; play("levelup"); render(); }
  }, 250);
};
actions.speechdone = () => { awardExtra("game-speech", 15, "SOC", 1); ui.speechDone = false; ui.speech = null; render(); };
function viewGames() {
  const tab = ui.gameTab || "culture";
  const tabs = `<div class="seg wide game-tabs">${GAME_TABS.map(([k, n]) => `<button class="${tab === k ? "on" : ""}" data-action="gametab" data-v="${k}">${n}</button>`).join("")}</div>`;
  const head = `<div class="sys-tag">[SYSTÈME] JEUX DE L'ESPRIT</div>`;
  if (tab === "speech") {
    const topic = (ui.speech = ui.speech || SPEECH_TOPICS[(Math.random() * SPEECH_TOPICS.length) | 0]);
    return `<div class="tool-view left">${head}<h2 class="big-title">Une minute. Un sujet.</h2>${tabs}
      <div class="flash frame"><small>Ton sujet</small><p>${esc(topic)}</p></div>
      ${ui.speechOn ? `<div class="speech-count"><b id="sp-left">60</b><small>secondes. Parle à voix haute.</small></div>`
        : ui.speechDone ? `<button class="btn primary" data-action="speechdone">J'ai parlé une minute (+15 XP)</button>`
        : `<button class="btn primary" data-action="speechgo">Lancer le chrono</button><button class="btn ghost" data-action="speechnew">Autre sujet</button>`}
      <section class="card"><h3>5 règles d'éloquence</h3><ol class="ideas">${SPEECH_TIPS.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></section></div>`;
  }
  const g = ui.game;
  if (g && g.i < g.items.length) {
    const it = g.items[g.i];
    return `<div class="tool-view left">${head}<div class="xpbar"><div style="width:${(g.i / g.items.length) * 100}%"></div></div>
      <small class="game-count">Question ${g.i + 1}/${g.items.length} · ${g.score} bonne${g.score > 1 ? "s" : ""} réponse${g.score > 1 ? "s" : ""}</small>
      ${g.cat === "psycho" ? `<small class="game-count">Quel biais se cache ici ?</small>` : ""}<h2 class="j-prompt">${esc(it.q)}</h2>
      <div class="options">${it.o.map((o) => `<button class="opt ${g.pick === null ? "" : o === it.a ? "right" : o === g.pick ? "wrong" : ""}" data-action="gamepick" data-v="${esc(o)}"><span>${esc(o)}</span></button>`).join("")}</div>
      ${g.pick !== null ? `<button class="btn primary" data-action="gamenext">${g.i + 1 === g.items.length ? "Voir mon score" : "Suivante"}</button>` : ""}</div>`;
  }
  if (g) return `<div class="tool-view">${head}<h2 class="big-title">${g.score}/5</h2><p class="sub">${g.score >= 4 ? "Esprit affûté." : g.score >= 3 ? "Bien joué." : "Rejoue : c'est en se trompant qu'on retient. 3 bonnes réponses pour gagner de l'XP."}</p>
      <button class="btn primary" data-action="gamestart">Rejouer</button></div>`;
  const intro = { culture: ["Teste ta culture.", "5 questions d'histoire, de science, d'art et de géographie."], mots: ["Muscle ton vocabulaire.", "5 mots rares à maîtriser pour mieux t'exprimer."], psycho: ["Repère les biais.", "5 situations du quotidien : trouve le piège de ton cerveau."] }[tab];
  return `<div class="tool-view left">${head}<h2 class="big-title">${intro[0]}</h2>${tabs}<p class="sub">${intro[1]} 3 bonnes réponses : +15 XP, une fois par jour.</p><button class="btn primary" data-action="gamestart">Jouer</button></div>`;
}

// ---------- Look ----------
actions.lookdo = (el) => {
  const d = today();
  if (!state.look || state.look.date !== d) state.look = { date: d, done: [] };
  const k = Number(el.dataset.v);
  state.look.done = state.look.done.includes(k) ? state.look.done.filter((x) => x !== k) : [...state.look.done, k];
  save();
  if (state.look.done.length === LOOK_DAILY.length) awardExtra("look", 15, "SOC", 1);
  render();
};
function viewLook() {
  const done = state.look && state.look.date === today() ? state.look.done : [];
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] LOOK</div><h2 class="big-title">Soigne ton image.</h2>
    <section class="card"><h3>Routine du jour · ${done.length}/${LOOK_DAILY.length}</h3><div class="checklist">${LOOK_DAILY.map((t, k) => `<button class="chk ${done.includes(k) ? "on" : ""}" data-action="lookdo" data-v="${k}"><span class="q-check">${CHECK}</span>${esc(t)}</button>`).join("")}</div></section>
    <div class="arts">${LOOK_AREAS.map(([e, n, tips]) => `<details class="art"><summary>${e} ${esc(n)}</summary><ul class="plain">${tips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`).join("")}</div>
    <p class="sub small">Le but : te sentir bien, pas ressembler à quelqu'un d'autre. Pas de régime extrême, de produit dopant ni de technique douloureuse pour changer ton visage. Si ton apparence te fait souffrir, parles-en à un médecin.</p></div>`;
}

// ---------- Carte à partager ----------
const shareInput = pickerInput(false);
let shareImage = null;
shareInput.addEventListener("change", () => {
  const f = shareInput.files && shareInput.files[0];
  if (!f) return;
  const img = new Image();
  img.onload = () => { shareImage = img; ui.shareMode = "photo"; render(); };
  img.src = URL.createObjectURL(f);
});
actions.sharemode = (el) => { ui.shareMode = el.dataset.v; if (el.dataset.v === "photo" && !shareImage) { shareInput.value = ""; shareInput.click(); return; } render(); };
actions.sharepick = () => { shareInput.value = ""; shareInput.click(); };
function xpToday() {
  const d = today();
  let xp = Object.values(state.log[d] || {}).reduce((n, q) => n + q.xp, 0);
  if (dayValidated(d)) xp += DAY_BONUS;
  return xp + (state.extra || []).filter((e) => e.date === d).reduce((n, e) => n + e.xp, 0);
}
async function drawShare() {
  const prev = document.getElementById("share-img");
  if (!prev) return;
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const W = 1080, H = 1920, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d"), mode = ui.shareMode || "dark";
  const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#5ee1ff";
  if (mode === "photo" && shareImage) {
    const k = Math.max(W / shareImage.width, H / shareImage.height), w = shareImage.width * k, h = shareImage.height * k;
    x.drawImage(shareImage, (W - w) / 2, (H - h) / 2, w, h);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0000"); g.addColorStop(0.3, "#00000059"); g.addColorStop(1, "#000000b8");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  } else if (mode === "dark") {
    const g = x.createRadialGradient(W / 2, H * 0.32, 80, W / 2, H * 0.4, H * 0.8);
    g.addColorStop(0, "#0d2b66"); g.addColorStop(0.55, "#050914"); g.addColorStop(1, "#000");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  const L = levelInfo(totalXp()), r = rankFor(L.lvl), mono = '"JetBrains Mono", ui-monospace, monospace', disp = '"Unbounded", system-ui, sans-serif';
  x.textAlign = "center"; x.textBaseline = "alphabetic"; x.shadowColor = "#000a"; x.shadowBlur = 18;
  [["XP AUJOURD'HUI", "+" + xpToday()], ["NIVEAU", String(L.lvl)], ["RANG", `${r.letter} · ${r.name}`], ["JOUR", `${Math.min(dayNumber(), CHALLENGE_DAYS)} / ${CHALLENGE_DAYS}`]].forEach(([k, v], i) => {
    const y = 470 + i * 270;
    x.fillStyle = gold; x.font = `600 38px ${mono}`; x.fillText(k.split("").join(" "), W / 2, y);
    x.fillStyle = "#fff"; x.font = `800 ${v.length > 12 ? 74 : 112}px ${disp}`; x.fillText(v, W / 2, y + 125);
  });
  x.save();
  x.translate(W / 2, 1640); x.strokeStyle = gold; x.lineWidth = 8; x.lineJoin = "round"; x.lineCap = "round";
  x.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; x[i ? "lineTo" : "moveTo"](Math.cos(a) * 62, Math.sin(a) * 62); }
  x.closePath(); x.stroke();
  [-8, 18].forEach((y) => { x.beginPath(); x.moveTo(-32, y + 14); x.lineTo(0, y - 12); x.lineTo(32, y + 14); x.stroke(); });
  x.restore();
  x.fillStyle = "#fff"; x.font = `800 44px ${disp}`; x.fillText("SOUL LEVELING", W / 2, 1775);
  drawShare.canvas = c;
  prev.src = c.toDataURL("image/png");
}
actions.shareexport = () => {
  const c = drawShare.canvas;
  if (!c) return;
  c.toBlob(async (blob) => {
    const file = new File([blob], "soul-leveling.png", { type: "image/png" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else toast("Appuie longuement sur l'image pour l'enregistrer.");
    } catch (err) { if (err.name !== "AbortError") toast("Appuie longuement sur l'image pour l'enregistrer."); }
  }, "image/png");
};
function viewShare() {
  const mode = ui.shareMode || "dark";
  return `<div class="tool-view left"><div class="sys-tag">[SYSTÈME] PARTAGER</div><h2 class="big-title">Montre ta progression.</h2>
    <div class="seg wide">${[["dark", "Fond"], ["photo", "Ma photo"], ["clear", "Transparent"]].map(([k, n]) => `<button class="${mode === k ? "on" : ""}" data-action="sharemode" data-v="${k}">${n}</button>`).join("")}</div>
    <div class="share-frame ${mode === "clear" ? "clear" : ""}"><img id="share-img" alt="Carte de progression à partager"></div>
    ${mode === "photo" ? `<button class="btn ghost" data-action="sharepick">Changer de photo</button>` : ""}
    <button class="btn primary" data-action="shareexport">Partager ou enregistrer</button>
    <p class="sub small">« Transparent » crée un calque à poser sur ta propre photo dans ta story.</p></div>`;
}

// Arrête les sons quand on quitte l'outil et dessine la carte quand elle est affichée.
(function hookRender() {
  const base = window.render;
  window.render = function () {
    const r = base.apply(this, arguments);
    if (sleepRun.kind && (ui.tool !== "sleep" || ui.tab !== "tools")) stopSleep();
    if (speechTimer && ui.tool !== "games") stopSpeech();
    if (ui.screen === "app" && ui.tab === "tools" && ui.tool === "share") drawShare();
    return r;
  };
})();
