// SOUL LEVELING — démarrage façon jeu vidéo : logo sur noir, puis éveil du Système.
// Chargé après sound.js. Première ouverture : séquence complète. Ensuite : version courte.
"use strict";

(function bootSequence() {
  const box = document.getElementById("boot");
  if (!box) return;
  box.classList.add("live");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const logo = box.querySelector("img");
  let over = false, stopRain = () => {}, stopHum = () => {};

  // Toute attente en cours s'interrompt dès que la séquence est passée.
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)).then(() => { if (over) throw new Error("passé"); });
  const add = (cls, html = "", tag = "div") => {
    const el = document.createElement(tag);
    el.className = cls;
    el.innerHTML = html;
    box.append(el);
    return el;
  };

  function finish() {
    if (over) return;
    over = true;
    stopRain();
    stopHum();
    box.classList.add("gone");
    setTimeout(() => box.remove(), 650);
    if (snd.ctx) syncMusic();
  }

  async function audioReady() {
    if (!audioInit()) return false;
    await Promise.race([snd.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 350))]);
    return snd.ctx.state === "running";
  }

  // Grondement sourd qui monte pendant l'initialisation.
  function hum() {
    if (!snd.prefs.sfx || !snd.ctx || snd.ctx.state !== "running") return () => {};
    const c = snd.ctx, t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = "sawtooth"; o.frequency.value = 41;
    f.type = "lowpass"; f.frequency.setValueAtTime(90, t); f.frequency.linearRampToValueAtTime(420, t + 6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 1.5);
    o.connect(f).connect(g).connect(snd.sfx);
    o.start();
    return () => {
      const e = c.currentTime;
      g.gain.cancelScheduledValues(e);
      g.gain.setValueAtTime(Math.max(g.gain.value, 0.0001), e);
      g.gain.exponentialRampToValueAtTime(0.0001, e + 0.5);
      o.stop(e + 0.55);
    };
  }

  // Pluie de signes aux couleurs du thème.
  function startRain() {
    const cv = add("boot-rain", "", "canvas");
    const x = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), size = 15;
    const w = innerWidth, h = innerHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    x.scale(dpr, dpr);
    x.font = `${size}px monospace`;
    const color = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#5ee1ff";
    const signs = "01ΛΣΞΩ◆<>/+=*";
    const drops = Array.from({ length: Math.ceil(w / size) }, () => -Math.random() * 40);
    let raf, frame = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      if (frame++ % 3) return;
      x.globalAlpha = 1;
      x.fillStyle = "rgba(0,0,0,.12)";
      x.fillRect(0, 0, w, h);
      x.fillStyle = color;
      drops.forEach((y, i) => {
        x.globalAlpha = 0.3 + Math.random() * 0.7;
        x.fillText(signs[(Math.random() * signs.length) | 0], i * size, y * size);
        drops[i] = y * size > h && Math.random() > 0.97 ? 0 : y + 1;
      });
    };
    step();
    requestAnimationFrame(() => cv.classList.add("on"));
    stopRain = () => cancelAnimationFrame(raf);
    return cv;
  }

  async function typeInto(el, text, delay = 20) {
    if (calm) { el.textContent = text; return; }
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i) + (i < text.length ? "▌" : "");
      if (i % 2) play("type");
      await wait(delay);
    }
  }

  async function terminal() {
    const term = add("boot-term");
    const line = async (text, cls = "") => {
      const p = document.createElement("p");
      if (cls) p.className = cls;
      term.append(p);
      await typeInto(p, text);
      return p;
    };
    await line("> SYSTÈME EN VEILLE");
    await wait(260);
    await line("> ACTIVATION DU NOYAU");
    await wait(260);
    await line("> RECHERCHE D'UNE ÂME…");
    await wait(320);
    const sync = await line("> SYNCHRONISATION");
    for (let n = 0; n <= 12; n++) {
      sync.textContent = `> SYNCHRO ${"▰".repeat(n)}${"▱".repeat(12 - n)} ${String(Math.round((n / 12) * 100)).padStart(3)}%`;
      play("type");
      await wait(85);
    }
    await wait(200);
    play("glitch");
    vibrate(20);
    await line("> ÂME DÉTECTÉE", "hit");
    await wait(650);
    term.classList.add("out");
    await wait(260);
    term.remove();
  }

  async function awakening(sound) {
    const bar = add("boot-bar", "<i></i>");
    await wait(calm ? 400 : 1700);
    if (!sound && snd.prefs.sfx) {
      // Navigateur : le son n'est autorisé qu'après un geste.
      bar.remove();
      const tap = add("boot-tap", "TOUCHE L'ÉCRAN");
      await new Promise((r) => box.addEventListener("pointerdown", r, { once: true }));
      tap.remove();
      await wait(120);
    } else bar.remove();
    play("glitch");
    logo.classList.add("out");
    await wait(380);
    logo.remove();

    add("boot-skip", "Passer ›", "button").addEventListener("click", finish);
    let rain = null;
    if (!calm) {
      rain = startRain();
      stopHum = hum();
      await terminal();
      rain.classList.add("dim");
    }

    const win = add("boot-win frame", `<span class="boot-tag">◆ SYSTÈME ◆</span><h2></h2>
      <p>${CHALLENGE_DAYS} jours. Des quêtes. Des rangs à conquérir.<br>Le Système attend ta réponse.</p>
      <button class="btn primary">S'éveiller</button>`);
    play("system");
    vibrate(15);
    await wait(calm ? 0 : 320);
    await typeInto(win.querySelector("h2"), "Une âme a répondu.", 42);
    await wait(180);
    win.classList.add("ready");
    await new Promise((r) => win.querySelector("button").addEventListener("click", r, { once: true }));

    play("awaken");
    vibrate([40, 60, 120]);
    stopHum();
    add("boot-flash");
    win.classList.add("out");
    await wait(460);
    finish();
  }

  async function welcomeBack() {
    await wait(calm ? 300 : 1200);
    add("boot-back", "[ SYSTÈME ] Bon retour.");
    play("system");
    await wait(950);
    finish();
  }

  (async () => {
    const sound = await audioReady().catch(() => false);
    if (sound) play("power");
    await (ui.screen === "welcome" ? awakening(sound) : welcomeBack());
  })().catch(finish);
})();
