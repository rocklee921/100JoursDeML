// ---------- Ton point de départ : journal de transformation en photos ----------
// Les photos restent sur ce téléphone (base IndexedDB de l'appli), hors de la sauvegarde envoyée au serveur.
// Aucun filtre, aucune retouche, aucune note : uniquement tes images, comparées entre elles.
const TF_ANGLES = [["face", "Visage"], ["front", "Corps de face"], ["side", "Profil"], ["back", "Dos"]];
const TF_DAYS = [0, 30, 60, 100];
let tfDb = null;
const tfUrls = {};
function tfOpen() {
  if (tfDb) return Promise.resolve(tfDb);
  return new Promise((ok, ko) => {
    const r = indexedDB.open("soul-transformation", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id" });
    r.onsuccess = () => ok((tfDb = r.result));
    r.onerror = () => ko(r.error);
  });
}
const tfStore = async (mode) => (await tfOpen()).transaction("photos", mode).objectStore("photos");
const tfReq = (req) => new Promise((ok, ko) => { req.onsuccess = () => ok(req.result); req.onerror = () => ko(req.error); });
let tfList = null;
async function tfLoad() {
  try { tfList = (await tfReq((await tfStore("readonly")).getAll())).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at)); }
  catch { tfList = []; }
  for (const p of tfList) if (!tfUrls[p.id]) tfUrls[p.id] = URL.createObjectURL(p.blob);
  render();
}
// Réduite à 1280 px pour la place, sans aucune autre modification de l'image.
function tfShrink(file) {
  return new Promise((ok, ko) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? ok(b) : ko(new Error("image"))), "image/jpeg", 0.88);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error("image")); };
    img.src = url;
  });
}
const tfCam = pickerInput(true), tfLib = pickerInput(false);
async function tfPicked(inp) {
  const f = inp.files && inp.files[0]; if (!f || !ui.tf) return;
  try { const blob = await tfShrink(f); ui.tf.preview = { blob, url: URL.createObjectURL(blob) }; }
  catch { toast("Impossible de lire cette image. Essaie une autre photo."); }
  render();
}
tfCam.addEventListener("change", () => tfPicked(tfCam));
tfLib.addEventListener("change", () => tfPicked(tfLib));

const tfMinor = () => ["u16", "16"].includes((state.answers || {}).age);
const tfBodyGoal = () => (state.answers.focus || []).some((f) => ["body", "food"].includes(f));
const tfDayNow = () => (state.startDate ? Math.max(0, diffDays(state.startDate, today())) : 0);
const tfTips = (angle) => {
  const base = ["Même endroit, même lumière à chaque fois : une fenêtre face à toi, pas derrière.", "Pose le téléphone à hauteur de poitrine, ou demande à quelqu'un de confiance."];
  if (angle === "face") return ["Visage de face, expression neutre, à environ 50 cm.", ...base];
  const outfit = tfMinor() ? "Tenue de sport confortable : t-shirt et short." : "Tenue de sport confortable : t-shirt et short. Torse nu possible si tu le souhaites, jamais obligatoire.";
  return [`Recule d'environ 2 mètres pour que tout le corps tienne dans le cadre.`, outfit, angle === "side" ? "Bras le long du corps, posture naturelle, sans rentrer le ventre." : "Debout, posture naturelle. Aucune position inconfortable.", ...base];
};
// Silhouettes de cadrage dessinées en traits, sans aucune personne réelle.
const TF_GUIDE = {
  face: `<svg viewBox="0 0 100 130"><ellipse cx="50" cy="55" rx="27" ry="35"/><path d="M18 128c4-22 18-32 32-32s28 10 32 32"/></svg>`,
  front: `<svg viewBox="0 0 100 130"><circle cx="50" cy="16" r="10"/><path d="M32 32h36l6 40-8 2-4-30v84h-10l-2-46-2 46h-10v-84l-4 30-8-2z"/></svg>`,
  side: `<svg viewBox="0 0 100 130"><circle cx="52" cy="16" r="10"/><path d="M44 30h14l6 30-4 2 0 64h-12l-2-46-2 46h-6l2-64-4-2z"/></svg>`,
  back: `<svg viewBox="0 0 100 130"><circle cx="50" cy="16" r="10"/><path d="M32 32h36l6 40-8 2-4-30v84h-10l-2-46-2 46h-10v-84l-4 30-8-2z"/><path d="M50 32v40" class="spine"/></svg>`,
};

actions.tfopen = () => { ui.tf = { view: "home" }; if (tfList === null) tfLoad(); render(); window.scrollTo(0, 0); };
actions.tfclose = () => { ui.tf = null; render(); };
actions.tfskip = () => { ui.tf = null; toast("Tu pourras le faire plus tard depuis ton profil."); render(); };
actions.tfangle = (el) => { ui.tf = { view: "shoot", angle: el.dataset.v }; render(); window.scrollTo(0, 0); };
actions.tfcam = () => { tfCam.value = ""; tfCam.click(); };
actions.tflib = () => { tfLib.value = ""; tfLib.click(); };
actions.tfretake = () => { if (ui.tf.preview) URL.revokeObjectURL(ui.tf.preview.url); ui.tf.preview = null; render(); };
actions.tfkeep = async () => {
  const T = ui.tf, P = T.preview; if (!P) return;
  const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: today(), day: tfDayNow(), angle: T.angle, at: Date.now(), blob: P.blob };
  try { await tfReq((await tfStore("readwrite")).put(rec)); } catch { return toast("Enregistrement impossible : la mémoire du téléphone est peut-être pleine."); }
  tfUrls[rec.id] = P.url; tfList = [...(tfList || []), rec];
  state.tf = { count: tfList.length, last: today() }; save();
  vibrate(20); play("select");
  ui.tf = { view: "home" }; render(); window.scrollTo(0, 0);
};
actions.tfdel = async (el) => {
  if (!confirm("Supprimer définitivement cette photo de ton téléphone ?")) return;
  try { await tfReq((await tfStore("readwrite")).delete(el.dataset.v)); } catch {}
  if (tfUrls[el.dataset.v]) URL.revokeObjectURL(tfUrls[el.dataset.v]);
  tfList = tfList.filter((p) => p.id !== el.dataset.v); state.tf = { count: tfList.length, last: state.tf && state.tf.last }; save();
  ui.tf = { view: "home" }; render();
};
actions.tfdelall = async () => {
  if (!confirm("Supprimer définitivement toutes tes photos de transformation ? C'est irréversible.")) return;
  try { await tfReq((await tfStore("readwrite")).clear()); } catch {}
  Object.values(tfUrls).forEach((u) => URL.revokeObjectURL(u)); for (const k in tfUrls) delete tfUrls[k];
  tfList = []; state.tf = { count: 0 }; save(); toast("Toutes les photos ont été supprimées."); ui.tf = ui.tf ? { view: "home" } : null; render();
};
actions.tfview = (el) => { ui.tf = { view: "photo", id: el.dataset.v }; render(); window.scrollTo(0, 0); };
actions.tfcompare = (el) => { ui.tf = { view: "compare", angle: el.dataset.v, mode: "slide", pos: 50 }; render(); window.scrollTo(0, 0); };
actions.tfmode = (el) => { ui.tf.mode = el.dataset.v; render(); };
actions.tfafter = (el) => { ui.tf.after = el.dataset.v; render(); };
actions.tflater = () => { state.tfLater = today(); save(); render(); };

function tfHome() {
  const L = tfList || [], byDate = {};
  L.forEach((p) => (byDate[p.date] = byDate[p.date] || []).push(p));
  const anglesWithTwo = TF_ANGLES.filter(([a]) => L.filter((p) => p.angle === a).length >= 2);
  const first = !L.length;
  return `<button class="back-link" data-action="tfclose">${BACK} Retour</button>
    <div class="sys-tag">[SYSTÈME] TON POINT DE DÉPART</div>
    ${first ? `<div class="tf-hero"><img src="assets/art/hero-e.png" alt=""><div class="tf-hero-glow"></div></div>
      <h2 class="big-title">Chaque évolution commence quelque part. Voici ton point de départ.</h2>
      <p class="sub">${tfBodyGoal() ? "Tu veux transformer ton corps : des photos aux jours 0, 30, 60 et 100 te montreront ce que le miroir du quotidien ne voit pas." : "C'est facultatif. Tes objectifs ne dépendent pas de ton apparence : ces photos sont seulement un souvenir de ton parcours, si tu le souhaites."}</p>`
      : `<h2 class="big-title">Ton journal de transformation.</h2><p class="sub">${L.length} photo${L.length > 1 ? "s" : ""} · rappels facultatifs aux jours 30, 60 et 100.</p>`}
    <ul class="tf-safe"><li>${ico("lock")} Les photos restent sur ce téléphone, jamais envoyées au serveur ni à une IA.</li><li>${ico("eye")} Jamais visibles dans la Guilde, jamais partagées automatiquement.</li><li>${ico("check")} Aucun filtre, aucune retouche, aucune note sur ton apparence.</li></ul>
    <h3 class="j-past-title">Prendre une photo · jour ${tfDayNow()}</h3>
    <div class="tf-angles">${TF_ANGLES.map(([a, n]) => { const has = L.some((p) => p.angle === a && p.date === today()); return `<button class="tf-angle ${has ? "done" : ""}" data-action="tfangle" data-v="${a}">${TF_GUIDE[a]}<b>${n}</b><small>${has ? "Faite aujourd'hui" : "Facultatif"}</small></button>`; }).join("")}</div>
    ${anglesWithTwo.length ? `<h3 class="j-past-title">Comparer</h3><div class="tf-cmp-btns">${anglesWithTwo.map(([a, n]) => `<button class="btn ghost" data-action="tfcompare" data-v="${a}">${n} : avant / après</button>`).join("")}</div>` : ""}
    ${Object.keys(byDate).length ? `<h3 class="j-past-title">Tes séances</h3>${Object.entries(byDate).reverse().map(([d, ps]) => `<div class="tf-session"><small>JOUR ${ps[0].day} · ${parseYmd(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</small><div class="tf-thumbs">${ps.map((p) => `<button data-action="tfview" data-v="${p.id}"><img src="${tfUrls[p.id] || ""}" alt=""><i>${TF_ANGLES.find((x) => x[0] === p.angle)[1]}</i></button>`).join("")}</div></div>`).join("")}` : ""}
    ${first ? `<button class="btn ghost" data-action="tfskip">Passer cette étape</button>` : `<button class="link danger-link" data-action="tfdelall">Supprimer toutes mes photos</button>`}`;
}
function tfShoot() {
  const T = ui.tf, n = TF_ANGLES.find((x) => x[0] === T.angle)[1];
  if (T.preview) return `<button class="back-link" data-action="tfretake">${BACK} Reprendre</button><div class="sys-tag">APERÇU · ${esc(n).toUpperCase()}</div>
    <div class="tf-preview"><img src="${T.preview.url}" alt=""><div class="tf-guide-over">${TF_GUIDE[T.angle]}</div></div>
    <p class="sub small">L'image est gardée telle quelle, sans retouche.</p>
    <div class="cook-nav"><button class="btn ghost" data-action="tfretake">Recommencer</button><button class="btn primary" data-action="tfkeep">Garder cette photo</button></div>`;
  return `<button class="back-link" data-action="tfopen">${BACK} Journal</button><div class="sys-tag">CAPTURE GUIDÉE · ${esc(n).toUpperCase()}</div>
    <div class="tf-frame">${TF_GUIDE[T.angle]}<span>Place-toi dans la silhouette</span></div>
    <ul class="tf-tips">${tfTips(T.angle).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    <div class="cook-nav"><button class="btn ghost" data-action="tflib">Importer</button><button class="btn primary" data-action="tfcam">${ico("camera")} Prendre la photo</button></div>
    <p class="sub small">Si l'appareil photo est refusé, tu peux autoriser l'accès dans Réglages, Soul Leveling, ou importer une photo existante.</p>`;
}
function tfPhoto() {
  const p = (tfList || []).find((x) => x.id === ui.tf.id); if (!p) return tfHome();
  return `<button class="back-link" data-action="tfopen">${BACK} Journal</button><div class="sys-tag">JOUR ${p.day} · ${esc(TF_ANGLES.find((x) => x[0] === p.angle)[1]).toUpperCase()}</div>
    <div class="tf-preview"><img src="${tfUrls[p.id]}" alt=""></div><button class="link danger-link" data-action="tfdel" data-v="${p.id}">Supprimer cette photo</button>`;
}
function tfCompare() {
  const T = ui.tf, list = (tfList || []).filter((p) => p.angle === T.angle), before = list[0], after = list.find((p) => p.id === T.after) || list[list.length - 1];
  const n = TF_ANGLES.find((x) => x[0] === T.angle)[1];
  const pick = list.slice(1).map((p) => `<button class="${p === after ? "on" : ""}" data-action="tfafter" data-v="${p.id}">Jour ${p.day}</button>`).join("");
  const view = T.mode === "side" ? `<div class="tf-side"><figure><img src="${tfUrls[before.id]}" alt=""><figcaption>Jour ${before.day}</figcaption></figure><figure><img src="${tfUrls[after.id]}" alt=""><figcaption>Jour ${after.day}</figcaption></figure></div>`
    : `<div class="tf-slider" style="--pos:${T.pos}%"><img src="${tfUrls[after.id]}" alt=""><img class="tf-before" src="${tfUrls[before.id]}" alt=""><i class="tf-handle"></i><span class="tf-l">Jour ${before.day}</span><span class="tf-r">Jour ${after.day}</span>
      <input type="range" min="0" max="100" value="${T.pos}" aria-label="Avant après" oninput="ui.tf.pos=this.value;this.parentNode.style.setProperty('--pos',this.value+'%')"></div>`;
  return `<button class="back-link" data-action="tfopen">${BACK} Journal</button><div class="sys-tag">COMPARER · ${esc(n).toUpperCase()}</div>
    <div class="seg"><button class="${T.mode !== "side" ? "on" : ""}" data-action="tfmode" data-v="slide">Curseur</button><button class="${T.mode === "side" ? "on" : ""}" data-action="tfmode" data-v="side">Côte à côte</button></div>
    ${view}<div class="tf-after">${pick}</div><p class="sub small">Les deux images sont affichées telles qu'elles ont été prises. Seul toi les vois.</p>`;
}
function tfView() {
  if (tfList === null) { tfLoad(); return `<div class="tool-view left tf"><p class="sub">Chargement de ton journal…</p></div>`; }
  const v = ui.tf.view;
  return `<div class="tool-view left tf">${v === "shoot" ? tfShoot() : v === "photo" ? tfPhoto() : v === "compare" ? tfCompare() : tfHome()}</div>`;
}
// Le journal s'affiche par-dessus l'onglet en cours, comme un outil.
for (const name of ["viewQuests", "viewTools", "viewProfile"]) {
  const flat = window[name];
  window[name] = function () { return ui.tf ? `${hud()}${tfView()}` : flat(); };
}
// Juste après l'inscription : on propose le point de départ, une seule fois.
const launchFlat = actions.launch;
actions.launch = (el) => { launchFlat(el); if (state && !state.tfAsked) { state.tfAsked = today(); save(); actions.tfopen(); } };
// Rappels facultatifs aux jours 30, 60 et 100, seulement si le journal a déjà été commencé.
function tfReminder() {
  const n = dayInCycle(), due = TF_DAYS.includes(n) && n > 0;
  if (!due || !(state.tf && state.tf.count) || state.tfLater === today() || (state.tf.last === today())) return "";
  return `<section class="tf-remind"><div><small>JOUR ${n} · JOURNAL DE TRANSFORMATION</small><b>Une nouvelle photo pour comparer avec ton point de départ ?</b></div>
    <div class="cook-nav"><button class="btn ghost" data-action="tflater">Plus tard</button><button class="btn primary" data-action="tfopen">Ouvrir</button></div></section>`;
}
const mentorFlat = mentorCard;
mentorCard = function () { return mentorFlat() + tfReminder(); };
// Profil : accès au journal ; Réglages : suppression totale.
const heroCardTf = heroCard;
heroCard = function (compact = false) {
  const html = heroCardTf(compact);
  return compact ? html : html + `<button class="program" data-action="tfopen"><span class="pg-ico">${ico("camera")}</span><b>Journal de transformation</b><small>${state.tf && state.tf.count ? `${state.tf.count} photo${state.tf.count > 1 ? "s" : ""}, privées, sur ce téléphone` : "Ton point de départ en photos, facultatif et privé"}</small></button>`;
};
const viewSettingsTf = viewSettings;
viewSettings = function () {
  const html = viewSettingsTf();
  return state.tf && state.tf.count ? html.replace('<h3 class="set-title">Compte et données</h3>\n    <div class="set-group">', `<h3 class="set-title">Compte et données</h3>\n    <div class="set-group">${setRow(ico("camera"), "Supprimer mes photos de transformation", `${state.tf.count} photo${state.tf.count > 1 ? "s" : ""} sur ce téléphone`, chevron, 'data-action="tfdelall"').replace('class="set-row"', 'class="set-row danger"')}`) : html;
};
