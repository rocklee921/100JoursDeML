// Pilote partagé par smoke.html et shots.html : charge l'appli dans l'iframe #app et fait l'inscription comme une joueuse.
const frame = document.getElementById("app"), errors = [];
const STORAGE = "forge.v1"; // STORAGE_KEY dans app.js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function boot(clear) {
  if (clear) localStorage.clear();
  return new Promise((res) => {
    frame.onload = () => {
      const w = frame.contentWindow;
      w.addEventListener("error", (e) => errors.push(`${e.message} (${(e.filename || "").split("/").pop()}:${e.lineno})`));
      w.navigator.vibrate = () => true;
      // ui, state et actions sont des variables du script de l'appli, pas des propriétés de window : on les expose.
      w.eval("window.__t = () => ({ ui, state, actions })");
      // L'accueil change la nuit (« Cette nuit », quêtes du soir) : l'horloge des tests est calée à 14 h, quelle que soit l'heure réelle.
      w.eval(`{ const R = Date, n = new R(), gap = new R(n.getFullYear(), n.getMonth(), n.getDate(), 14) - n; window.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + gap); } static now() { return R.now() + gap; } }; }`);
      setTimeout(() => res(w), 900);
    };
    frame.src = "../index.html?t=" + Date.now();
  });
}
// Avance dans l'inscription comme une joueuse : un choix par écran, puis le pacte.
async function signup(w, o = {}) {
  w.__t().actions.start(); await wait(150);
  const pickFor = { gender: o.gender || "woman", age: "18", life: "ok", time: "30" };
  for (let k = 0; k < 20 && w.__t().ui.screen === "quiz"; k++) {
    const s = w.quizSteps()[w.__t().ui.quiz.step], a = w.__t().ui.quiz.answers;
    if (s.type === "text") a[s.id] = o.name || "Léa";
    else if (s.type === "multi") a[s.id] = o.focus || ["body", "mind"];
    else if (s.type === "slider") a[s.id] = a[s.id] || s.min;
    else { const opts = s.options || []; const o = opts.find((x) => x.v === pickFor[s.id]) || opts.find((x) => x.v !== "u16" && x.v !== "crisis"); a[s.id] = o.v; }
    w.nextStep(); await wait(120);
  }
  // L'écran « analyse » attend quelques secondes avant le programme : on patiente, puis on valide le pacte.
  for (let k = 0; k < 40 && !w.__t().state; k++) {
    const b = w.document.querySelector('[data-action="launch"]') || w.document.querySelector(".btn.primary:not([disabled])");
    // Sans fenêtre, Chrome ne joue pas les animations (requestAnimationFrame) : on saute celle de l'analyse.
    if (w.__t().ui.screen === "analyzing") { w.__t().ui.screen = "baseline"; w.eval("render()"); }
    // Le pacte se scelle en maintenant le doigt 1,3 s : on pose l'empreinte comme le fait setupPact, puis on lance.
    else if (w.__t().ui.screen === "pact") { w.__t().ui.quiz.answers.seal = 1234; w.__t().actions.launch(); }
    else if (b) b.click();
    await wait(400);
  }
}
