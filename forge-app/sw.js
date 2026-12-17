// Cache hors-ligne minimal : l'appli fonctionne sans réseau après la 1re visite.
const CACHE = "forge-v95";
const FILES = ["./", "index.html", "styles.css", "data.js", "content.js", "extras.js", "seance.js", "tools.js", "ego-data.js", "ego.js", "duo-data.js", "games.js", "stage.js", "ombres-ui.js", "chess.js", "chess-data.js", "echecs.js", "lien-data.js", "lien.js", "minijeux.js", "royaume.js", "parcours.js", "priorites.js", "journee.js", "manque.js", "accueil.js", "prieres.js", "coach.js", "titres.js", "transformation.js", "pro.js", "decouverte.js", "simple.js", "art.js", "config.js", "vendor/supabase.js", "cloud.js", "app.js", "sound.js", "intro.js", "mesure.js", "conformite.js", "cercle-data.js", "cercle.js", "organisation.js", "aventure.js", "admin.js", "privacy.html", "assets/logo-boot.png", "icon-512.png", "apple-touch-icon.png", "manifest.webmanifest", "assets/logo-flame.webp", "assets/logo.webp", "assets/hero.webp", "assets/emblem-hero.webp", "assets/hero-soul.webp", "assets/welcome-scene.webp", "assets/art/pact.webp", "assets/art/system.webp", "assets/art/training.webp", "assets/art/study.webp", "assets/art/summit.webp", "assets/art/awakening.webp", "assets/art/rest.webp", "assets/art/friends.webp"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))))
);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});
