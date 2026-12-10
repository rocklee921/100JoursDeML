// SOUL LEVELING — contenus complémentaires. Chargé juste après data.js.
"use strict";

Object.assign(ICONS, {
  chat: "M4 5h16v11H9l-5 4z",
  reset: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4",
  mic: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  volume: "M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11",
  mute: "M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6",
});

// ---------- Évaluation : des questions concrètes pour mesurer chaque attribut ----------
// La valeur d'une option est sa note sur 100 pour l'attribut mesuré.
const ATTR_STEPS = [
  { id: "sessions", type: "single", q: "Combien de séances de sport fais-tu par semaine ?", options: [
    { v: 0, label: "Aucune" }, { v: 2, label: "1 ou 2" }, { v: 4, label: "3 ou 4" }, { v: 6, label: "5 ou plus" }] },
  { id: "pushups", type: "single", q: "Combien de pompes d'affilée, sans tricher ?", sub: "Bien descendu, corps gainé. Si tu ne sais pas, essaie maintenant.", options: [
    { v: 15, label: "Moins de 5" }, { v: 35, label: "5 à 15" }, { v: 55, label: "16 à 30" }, { v: 75, label: "31 à 50" }, { v: 90, label: "Plus de 50" }] },
  { id: "pullups", type: "single", q: "Et combien de tractions strictes ?", options: [
    { v: 10, label: "Aucune" }, { v: 35, label: "1 à 4" }, { v: 55, label: "5 à 10" }, { v: 75, label: "11 à 20" }, { v: 90, label: "Plus de 20" }] },
  { id: "bench", type: "single", q: "Ton maximum au développé couché ?", sub: "Rapporté à ton poids de corps, pour une répétition.", showIf: (a) => (a.sports || []).includes("muscu"), options: [
    { v: 25, label: "Moins de 0,75 × mon poids" }, { v: 50, label: "0,75 à 1 × mon poids" }, { v: 72, label: "1 à 1,5 × mon poids" }, { v: 90, label: "Plus de 1,5 × mon poids" }, { v: "na", label: "Je ne sais pas" }] },
  { id: "study", type: "single", q: "Quel est ton niveau d'études ?", sub: "Le dernier diplôme obtenu ou la formation en cours.", showIf: (a) => !["u16", "16"].includes(a.age), options: [
    { v: 30, label: "Sans diplôme" }, { v: 40, label: "Brevet, CAP ou BEP" }, { v: 52, label: "Baccalauréat" }, { v: 66, label: "Bac +2 ou +3" }, { v: 80, label: "Bac +5" }, { v: 90, label: "Doctorat" }] },
  { id: "reading", type: "single", q: "Combien de livres lis-tu par an ?", options: [
    { v: 15, label: "Aucun" }, { v: 40, label: "1 à 3" }, { v: 65, label: "4 à 12" }, { v: 88, label: "Plus de 12" }] },
  { id: "iq", type: "single", q: "As-tu déjà passé un vrai test de QI ?", sub: "Un test fait par un psychologue. Sinon, le petit test qui suit donnera une première idée.", options: [
    { v: "na", label: "Jamais, ou je ne sais plus" }, { v: 40, label: "Moins de 90" }, { v: 58, label: "90 à 109" }, { v: 78, label: "110 à 129" }, { v: 90, label: "130 ou plus" }] },
  { id: "logic1", type: "single", q: "Logique 1/3 · Quel nombre continue la suite ?", sub: "2, 6, 12, 20, 30, …", options: [
    { v: "x1", label: "36" }, { v: "ok", label: "42" }, { v: "x2", label: "40" }, { v: "x3", label: "48" }] },
  { id: "logic2", type: "single", q: "Logique 2/3 · Une batte et une balle coûtent 1,10 € au total.", sub: "La batte coûte 1 € de plus que la balle. Combien coûte la balle ?", options: [
    { v: "x1", label: "10 centimes" }, { v: "ok", label: "5 centimes" }, { v: "x2", label: "1 centime" }, { v: "x3", label: "15 centimes" }] },
  { id: "logic3", type: "single", q: "Logique 3/3 · Tous les A sont des B. Certains B sont des C.", sub: "Que peut-on en conclure ?", options: [
    { v: "x1", label: "Certains A sont des C" }, { v: "x2", label: "Tous les A sont des C" }, { v: "x3", label: "Aucun A n'est un C" }, { v: "ok", label: "Rien de certain sur A et C" }] },
  { id: "practice", type: "single", q: "À quelle fréquence prends-tu un temps de foi ou de recueillement ?", sub: "Prière, méditation, lecture spirituelle, moment pour réfléchir à ce qui compte.", options: [
    { v: 15, label: "Jamais" }, { v: 40, label: "De temps en temps" }, { v: 62, label: "Chaque semaine" }, { v: 88, label: "Chaque jour" }] },
  { id: "meaning", type: "single", q: "As-tu le sentiment que ta vie a un sens ?", options: [
    { v: 18, label: "Pas vraiment" }, { v: 42, label: "Par moments" }, { v: 65, label: "Plutôt oui" }, { v: 88, label: "Oui, clairement" }] },
  { id: "friends", type: "single", q: "Combien de personnes peux-tu appeler en cas de coup dur ?", options: [
    { v: 15, label: "Personne" }, { v: 38, label: "Une" }, { v: 62, label: "2 ou 3" }, { v: 85, label: "4 ou plus" }] },
  { id: "fear", type: "single", q: "Quand as-tu fait pour la dernière fois une chose qui te faisait peur ?", options: [
    { v: 85, label: "Cette semaine" }, { v: 62, label: "Ce mois-ci" }, { v: 40, label: "Cette année" }, { v: 18, label: "Je ne m'en souviens pas" }] },
  { id: "kept", type: "single", q: "As-tu déjà tenu une résolution plus de 30 jours d'affilée ?", options: [
    { v: 85, label: "Oui, plusieurs fois" }, { v: 58, label: "Oui, une fois" }, { v: 35, label: "Presque" }, { v: 15, label: "Jamais" }] },
];
QUIZ.splice(QUIZ.findIndex((s) => s.id === "sportOther") + 1, 0, ...ATTR_STEPS);

// ---------- Tous les sports : ceux qui n'ont pas de programme dédié utilisent une famille ----------
const SPORT_FAMILIES = {
  team: [["Technique", ["Échauffement 10 min", "Gestes techniques de ton sport 20 min", "Travail du geste faible 10 min"]],
    ["Physique", ["Sprints 10×20 m", "Changements de direction 6×", "Squats sautés 4×10", "Gainage 3×45 s"]],
    ["Jeu", ["Échauffement 10 min", "Match ou opposition 30 min", "Note 1 chose réussie, 1 à améliorer"]]],
  fight: [["Technique", ["Corde à sauter 3×3 min", "Répétition des techniques de base 20 min", "Travail avec partenaire 15 min"]],
    ["Cardio", ["Burpees 5×10", "Enchaînements en continu 5×1 min", "Gainage 3×1 min"]],
    ["Force", ["Pompes 4×15", "Squats sautés 4×12", "Tractions 4×max"]]],
  endurance: [["Facile", ["Échauffement 10 min", "Effort léger 30 à 45 min (tu peux parler)", "Étirements 5 min"]],
    ["Intensité", ["Échauffement 10 min", "8 × 1 min fort / 1 min facile", "Retour au calme 10 min"]],
    ["Longue", ["Effort régulier 1 h à 1 h 30", "Boire toutes les 15 min", "Étirements 10 min"]]],
  glide: [["Équilibre", ["Échauffement articulaire 5 min", "Gainage 3×45 s", "Équilibre sur une jambe 3×30 s", "Squats 4×15"]],
    ["Technique", ["Échauffement 10 min", "Travail d'un geste précis 30 min", "Te filmer et corriger"]],
    ["Session", ["Échauffement 10 min", "Session libre 45 min", "Étirements 10 min"]]],
  precision: [["Geste", ["Échauffement 5 min", "Répétition lente du geste 20 min", "Noter ta réussite"]],
    ["Concentration", ["Respiration 3 min", "Série courte sous pression 15 min", "Revoir tes erreurs"]],
    ["Physique", ["Gainage 3×45 s", "Rotations de buste 3×15", "Fentes 3×12 par jambe"]]],
  power: [["Force", ["Échauffement 5 min", "Squat 5×5", "Soulevé de terre roumain 4×8", "Gainage 3×45 s"]],
    ["Explosivité", ["Sauts 5×8", "Burpees 5×10", "Sprints 8×20 m"]],
    ["Métabolique", ["Circuit 5 tours : 10 pompes, 15 squats, 200 m", "Retour au calme 5 min"]]],
};
const MORE_SPORTS = {
  rugby: ["Rugby", "team"], hand: ["Handball", "team"], volley: ["Volley-ball", "team"], hockey: ["Hockey", "team"], baseball: ["Baseball", "team"], americain: ["Football américain", "team"],
  boxe: ["Boxe anglaise", "fight"], thai: ["Boxe thaï", "fight"], mma: ["MMA", "fight"], judo: ["Judo", "fight"], jjb: ["Jiu-jitsu brésilien", "fight"], karate: ["Karaté", "fight"], taekwondo: ["Taekwondo", "fight"], lutte: ["Lutte", "fight"], escrime: ["Escrime", "fight"],
  triathlon: ["Triathlon", "endurance"], athle: ["Athlétisme", "endurance"], trail: ["Trail", "endurance"], aviron: ["Aviron", "endurance"], canoe: ["Canoë-kayak", "endurance"], rameur: ["Rameur et cardio", "endurance"],
  ski: ["Ski", "glide"], snow: ["Snowboard", "glide"], surf: ["Surf", "glide"], skate: ["Skateboard", "glide"], roller: ["Roller", "glide"], patin: ["Patinage", "glide"], voile: ["Voile", "glide"], equit: ["Équitation", "glide"],
  golf: ["Golf", "precision"], tir: ["Tir à l'arc", "precision"], petanque: ["Pétanque", "precision"], billard: ["Billard", "precision"], flechettes: ["Fléchettes", "precision"], ping: ["Tennis de table", "precision"],
  crossfit: ["CrossFit", "power"], halte: ["Haltérophilie", "power"], power: ["Force athlétique", "power"], gym: ["Gymnastique", "power"], hyrox: ["Hyrox", "power"],
};
Object.entries(MORE_SPORTS).forEach(([id, [name, fam]]) => {
  SPORT_NAMES[id] = name;
  SPORT_PLANS[id] = SPORT_FAMILIES[fam];
  SPORT_QUESTS[id] = { id: "sp-" + id, stat: "FOR", xp: 35, days: [1, 3, 5], t: (n) => `${n} min de ${name}`, sub: "Entraînement, match ou technique", amt: [20, 30, 45, 60] };
});
(function extendSportQuestion() {
  const s = QUIZ.find((x) => x.id === "sports");
  s.sub = "Jusqu'à 5. Ton sport n'y est pas ? Choisis « Un autre sport » tout en bas pour l'écrire.";
  s.max = 5;
  const last = s.options.pop();
  s.options.push(...Object.entries(MORE_SPORTS).map(([v, [label]]) => ({ v, label })), last);
  QUIZ.find((x) => x.id === "sportOther").suggestions = ["Parkour", "Paddle", "Ultimate", "Cheerleading", "Pole dance", "Plongée"];
})();

// Icône du bandeau de chaque sport, par grande famille.
const SPORT_ICO = { combat: "swords", yoga: "lotus", run: "wind", walk: "compass", swim: "wind", bike: "wind", climb: "rise", dance: "flame", home: "body", other: "flame" };
Object.entries(MORE_SPORTS).forEach(([id, [, fam]]) => { SPORT_ICO[id] = { fight: "swords", endurance: "wind", glide: "compass", precision: "target", power: "body", team: "people" }[fam]; });

// Technique : la clé est le nom de l'exercice sans ses séries.
const EX_HOW = {
  "échauffement": "Mobilise chevilles, hanches et épaules, puis monte doucement le cardio jusqu'à être légèrement essoufflé.",
  "développé couché": "Omoplates serrées, pieds au sol. Descends la barre au milieu de la poitrine en 2 s, pousse sans décoller les fesses.",
  "rowing haltère": "Dos plat, un genou sur le banc. Tire le coude vers la hanche, garde 1 s en haut.",
  "rowing": "Dos plat, buste penché. Tire vers le nombril en serrant les omoplates.",
  "développé militaire": "Fessiers et abdos contractés. Pousse au-dessus de la tête sans cambrer.",
  "tractions assistées": "Élastique ou machine. Pars bras tendus, menton au-dessus de la barre, descends en 3 s.",
  "tractions": "Pars bras tendus, épaules basses. Monte menton au-dessus de la barre, sans balancer.",
  "gainage": "Coudes sous les épaules, corps droit, fessiers serrés. Respire, ne laisse pas tomber le bassin.",
  "gainage latéral": "Coude sous l'épaule, hanches hautes, corps aligné. Change de côté à chaque série.",
  "squat": "Pieds largeur d'épaules. Descends hanches sous les genoux, dos droit, pousse dans les talons.",
  "squats": "Pieds largeur d'épaules. Descends cuisses parallèles au sol, talons au sol, poitrine haute.",
  "goblet squat": "Haltère contre la poitrine. Descends entre tes genoux, coudes à l'intérieur des cuisses.",
  "soulevé de terre roumain": "Jambes presque tendues. Recule les fesses, barre près des cuisses, dos plat. Remonte en serrant les fessiers.",
  "fentes": "Grand pas, genou arrière proche du sol, genou avant au-dessus de la cheville. Pousse dans le talon avant.",
  "fentes sautées": "Depuis une fente, saute et inverse les jambes. Réceptionne en souplesse.",
  "fentes latérales": "Grand pas sur le côté, fesses en arrière, jambe opposée tendue.",
  "mollets": "Sur le bord d'une marche. Monte haut, garde 1 s, descends sous le niveau de la marche.",
  "pompes": "Mains sous les épaules, corps gainé. Poitrine près du sol, coudes à 45°, pousse jusqu'aux bras tendus.",
  "pompes diamant": "Mains jointes en losange sous la poitrine. Coudes le long du corps.",
  "pike push-ups": "Fesses hautes en V. Descends la tête vers le sol entre tes mains, pousse avec les épaules.",
  "hip thrust": "Haut du dos sur un banc, charge sur le bassin. Monte jusqu'à l'alignement et serre 1 s.",
  "farmer walk": "Une charge lourde dans chaque main. Marche droit, épaules basses, abdos serrés.",
  "suspension": "Accroche-toi à la barre, épaules actives (ne t'affaisse pas). Respire calmement.",
  "australian rows": "Sous une barre basse, corps droit. Tire la poitrine vers la barre.",
  "chin-ups négatives": "Monte en sautant, paumes vers toi, puis descends le plus lentement possible (5 s).",
  "dips": "Buste légèrement penché. Descends jusqu'à 90° au coude, sans hausser les épaules.",
  "hollow hold": "Sur le dos, bas du dos collé au sol. Jambes et épaules décollées, bras tendus.",
  "l-sit": "Mains au sol ou sur des barres. Pousse fort, jambes tendues à l'horizontale.",
  "burpees": "Mains au sol, saut en planche, pompe, retour pieds, saut bras en l'air.",
  "jumping jacks": "Saute jambes écartées en levant les bras, reviens. Rythme régulier.",
  "montées de genoux": "Sur place, genoux à hauteur de hanches. Bras actifs, reste sur l'avant du pied.",
  "corde à sauter": "Sauts bas, coudes près du corps, les poignets font tourner la corde.",
  "shadow": "Boxe dans le vide. Garde haute, bouge entre chaque enchaînement, respire à chaque frappe.",
  "squats sautés": "Descends en squat, saute à fond, réceptionne en douceur sur l'avant du pied.",
  "sauts": "Plie les genoux, saute avec les bras, réceptionne jambes fléchies.",
  "sprints": "Échauffe-toi bien. Accélère à fond sur la distance, marche au retour.",
  "salutation au soleil": "Enchaîne bras en l'air, flexion avant, planche, cobra, chien tête en bas, sur ta respiration.",
  "chien tête en bas": "Mains et pieds au sol, fesses vers le ciel, dos long. Talons vers le sol sans forcer.",
  "posture de l'enfant": "À genoux, fesses sur les talons, front au sol, bras devant. Respire lentement.",
  "pince assise": "Assis jambes tendues, penche-toi depuis les hanches, dos long, sans tirer.",
  "pigeon": "Tibia avant au sol, jambe arrière allongée, buste qui s'abaisse doucement.",
  "torsions": "Assis ou au sol, tourne le buste sur l'expiration, épaules basses.",
  "planche": "Bras tendus sous les épaules, corps droit, regard au sol.",
  "guerrier ii": "Jambes écartées, genou avant à 90°, bras à l'horizontale, regard sur la main avant.",
  "chaise": "Dos au mur ou bras en l'air, cuisses presque parallèles au sol, poids dans les talons.",
};
// Matériel et réglage de la machine pour chaque exercice.
const EX_GEAR = {
  "développé couché": "Banc plat et barre. Yeux sous la barre, mains un peu plus larges que les épaules. Règle les sécurités ou demande une parade.",
  "rowing haltère": "Banc plat et un haltère. Un genou et une main sur le banc.",
  "rowing": "Barre ou poulie basse assise. Sur la poulie, pieds calés, poignée triangle.",
  "développé militaire": "Barre ou deux haltères, debout, ou assis sur un banc dossier vertical.",
  "tractions assistées": "Machine à tractions assistées : plus le contrepoids est lourd, plus c'est facile. Genoux sur le support.",
  "squat": "Cage à squat. Barre posée à hauteur d'épaules, sécurités un peu sous ta position basse.",
  "soulevé de terre roumain": "Barre avec disques ou deux haltères. Commence debout, barre contre les cuisses.",
  "fentes": "Poids du corps, puis deux haltères quand c'est facile.",
  "mollets": "Une marche, ou la machine à mollets debout : épaules sous les coussins.",
  "goblet squat": "Un haltère ou un kettlebell tenu contre la poitrine.",
  "hip thrust": "Banc et barre avec une mousse de protection, ou machine hip thrust.",
  "farmer walk": "Deux haltères ou kettlebells lourds.",
  "gainage": "Tapis de sol.",
  "gainage latéral": "Tapis de sol.",
  "tractions": "Barre de traction, prise un peu plus large que les épaules.",
  "dips": "Barres parallèles, ou un banc pour la version facile.",
  "australian rows": "Barre basse (barre du rack à hauteur de taille) ou anneaux.",
  "suspension": "Barre de traction.",
  "chin-ups négatives": "Barre de traction, paumes tournées vers toi, et une boîte pour monter.",
  "hollow hold": "Tapis de sol.",
  "l-sit": "Le sol, deux haltères ou des parallettes.",
  "pike push-ups": "Aucun matériel. Plus dur : pieds sur un banc.",
};
const exGear = (e) => EX_GEAR[e.replace(/\s+(\d|×).*$/, "").toLowerCase()] || "";
const exArt = (e) => { const k = e.replace(/\s+(\d|×).*$/, "").toLowerCase(); return EX_HOW[k] ? "ex-" + k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : ""; };
const exHow = (e) => EX_HOW[e.replace(/\s+(\d|×).*$/, "").toLowerCase()] || "";

// ---------- Recettes : étapes détaillées et visuel ----------
const RECIPE_DETAILS = {
  "Omelette protéinée": ["food", "omelette", ["Casse les 3 œufs dans un bol, sale, poivre et bats 30 secondes à la fourchette.", "Émiette la feta et rince les épinards.", "Chauffe une poêle antiadhésive à feu moyen avec 1 c. à café d'huile.", "Fais tomber les épinards 1 minute en remuant, jusqu'à ce qu'ils réduisent.", "Verse les œufs. Pendant 1 minute, ramène les bords vers le centre avec une spatule.", "Ajoute la feta, passe à feu doux et laisse 1 à 2 minutes : le dessus doit rester crémeux.", "Plie l'omelette en deux et sers tout de suite."]],
  "Bowl poulet riz légumes": ["food", "bowl", ["Rince le riz, puis cuis-le 10 à 12 minutes dans 2 fois son volume d'eau salée.", "Coupe le poulet en dés de 2 cm et la courgette en demi-rondelles.", "Chauffe 1 c. à soupe d'huile à feu vif et saisis le poulet 5 à 6 minutes jusqu'à ce qu'il soit doré.", "Ajoute la courgette, cuis 4 minutes en remuant.", "Verse 1 c. à soupe de sauce soja, mélange 30 secondes.", "Dresse le riz, ajoute le poulet et les légumes, puis un trait de citron."]],
  "Overnight oats": ["food", "oats", ["Dans un bocal, mets les flocons d'avoine et le skyr.", "Ajoute du lait jusqu'à couvrir, environ 100 ml.", "Mélange bien et ferme le bocal.", "Laisse au frigo au moins 6 heures, ou toute la nuit.", "Le matin, remue. Si c'est trop épais, ajoute un peu de lait.", "Termine avec les fruits rouges."]],
  "Dahl de lentilles corail": ["food", "dahl", ["Émince l'oignon et rince les lentilles jusqu'à ce que l'eau soit claire.", "Fais revenir l'oignon 4 minutes à feu moyen avec 1 c. à soupe d'huile.", "Ajoute 1 c. à café de curry et ½ de cumin, remue 30 secondes.", "Verse les lentilles, le lait de coco et 300 ml d'eau. Sale.", "Laisse mijoter 15 minutes à feu doux en remuant souvent.", "Goûte, ajuste le sel. Les lentilles doivent être fondantes."]],
  "Salade de thon complète": ["food", "thon", ["Égoutte le thon et rince les pois chiches.", "Coupe les tomates en quartiers et le concombre en dés.", "Dans un saladier, mélange 2 c. à soupe d'huile d'olive, le jus d'½ citron, sel et poivre.", "Ajoute les pois chiches et les légumes, mélange.", "Émiette le thon par-dessus et mélange délicatement."]],
  "Saumon au four et patate douce": ["food", "saumon", ["Préchauffe le four à 200 °C.", "Coupe la patate douce en cubes de 2 cm, mélange avec 1 c. à soupe d'huile, du paprika et du sel.", "Enfourne 15 minutes sur une plaque.", "Coupe le brocoli en petits bouquets.", "Ajoute le saumon et le brocoli sur la plaque, avec un filet d'huile et du sel.", "Enfourne encore 12 minutes : le saumon doit se détacher en lamelles."]],
  "Wrap dinde avocat": ["food", "wrap", ["Écrase le demi-avocat à la fourchette avec un peu de sel.", "Étale-le sur la galette en laissant 2 cm sur les bords.", "Coupe la tomate en fines tranches.", "Dispose la salade, la dinde puis la tomate au centre.", "Replie les côtés puis roule bien serré. Coupe en deux."]],
  "Shakshuka": ["food", "shakshuka", ["Coupe le poivron en lanières.", "Fais-le revenir 5 minutes à feu moyen avec 1 c. à soupe d'huile.", "Ajoute 1 c. à café de cumin et 1 de paprika, remue 30 secondes.", "Verse les tomates, sale et laisse réduire 8 minutes.", "Creuse 4 puits avec une cuillère et casse un œuf dans chacun.", "Couvre et cuis 5 minutes à feu doux : le blanc pris, le jaune encore coulant."]],
  "Smoothie récup'": ["food", "smoothie", ["Coupe la banane en morceaux.", "Mets dans le blender le lait, la banane, le beurre de cacahuète et 2 c. à soupe de flocons.", "Mixe 45 secondes jusqu'à ce que ce soit lisse.", "Bois dans l'heure qui suit l'entraînement."]],
  "Poêlée de légumes et œufs": ["food", "poelee", ["Coupe les légumes en morceaux de même taille et hache 1 gousse d'ail.", "Chauffe 1 c. à soupe d'huile à feu moyen-vif.", "Poêle les légumes 8 minutes en remuant de temps en temps.", "Ajoute l'ail et les herbes, remue 30 secondes.", "Casse les œufs dans la poêle et brouille-les 1 à 2 minutes.", "Sale, poivre et sers."]],
};
// Recettes ajoutées au grimoire : mêmes règles (simples, sans porc ni alcool).
RECIPES.push(
  { name: "Curry de poulet coco", time: 25, tags: ["Protéiné", "Prise de masse"], ing: ["150 g de poulet", "200 ml de lait de coco", "1 oignon", "1 c. à soupe de curry", "80 g de riz"] },
  { name: "Pâtes complètes thon tomate", time: 15, tags: ["Pas cher", "Énergie"], ing: ["100 g de pâtes complètes", "1 boîte de thon", "200 g de tomates concassées", "1 gousse d'ail", "Basilic"] },
  { name: "Porridge banane cannelle", time: 8, tags: ["Petit-déj", "Rapide"], ing: ["50 g de flocons d'avoine", "250 ml de lait", "1 banane", "Cannelle", "Quelques noix"] },
  { name: "Chili sin carne", time: 30, tags: ["Végétarien", "Pas cher"], ing: ["1 boîte de haricots rouges", "1 boîte de tomates concassées", "1 petite boîte de maïs", "1 poivron", "1 oignon", "Cumin, paprika"] },
  { name: "Riz sauté aux œufs", time: 15, tags: ["Pas cher", "Rapide"], ing: ["150 g de riz cuit de la veille", "2 œufs", "Petits pois et carottes", "Sauce soja", "1 oignon nouveau"] },
  { name: "Tartines avocat œuf", time: 10, tags: ["Petit-déj", "Rapide"], ing: ["2 tranches de pain complet", "½ avocat", "2 œufs", "Citron, sel, poivre"] },
);
Object.assign(RECIPE_DETAILS, {
  "Curry de poulet coco": ["food", "curry", ["Lance la cuisson du riz : 10 à 12 minutes dans 2 fois son volume d'eau salée.", "Émince l'oignon et coupe le poulet en dés de 2 cm.", "Fais revenir l'oignon 3 minutes à feu moyen avec 1 c. à soupe d'huile.", "Ajoute le poulet et saisis-le 4 minutes en remuant.", "Ajoute le curry, remue 30 secondes, puis verse le lait de coco.", "Laisse mijoter 10 minutes à feu doux, sale, et sers sur le riz."]],
  "Pâtes complètes thon tomate": ["food", "pates", ["Fais bouillir une grande casserole d'eau salée et cuis les pâtes 10 minutes.", "Pendant ce temps, hache l'ail et fais-le revenir 1 minute dans 1 c. à soupe d'huile d'olive.", "Ajoute les tomates concassées, sale, poivre, et laisse réduire 6 minutes.", "Égoutte le thon et ajoute-le à la sauce hors du feu.", "Égoutte les pâtes, mélange avec la sauce et ajoute le basilic."]],
  "Porridge banane cannelle": ["food", "porridge", ["Verse les flocons et le lait dans une casserole.", "Chauffe à feu moyen 5 minutes en remuant, jusqu'à ce que ce soit crémeux.", "Écrase la moitié de la banane et mélange-la dans la casserole.", "Verse dans un bol, ajoute le reste de banane en rondelles, la cannelle et les noix."]],
  "Chili sin carne": ["food", "chili", ["Émince l'oignon et coupe le poivron en dés.", "Fais-les revenir 5 minutes à feu moyen avec 1 c. à soupe d'huile.", "Ajoute 1 c. à café de cumin et 1 de paprika, remue 30 secondes.", "Verse les tomates, les haricots rincés et le maïs égoutté.", "Sale et laisse mijoter 15 minutes à feu doux, en remuant de temps en temps.", "Goûte, ajuste l'assaisonnement et sers bien chaud."]],
  "Riz sauté aux œufs": ["food", "rizsaute", ["Bats les œufs avec une pincée de sel.", "Chauffe 1 c. à soupe d'huile à feu vif et cuis les œufs brouillés 1 minute. Réserve-les.", "Dans la même poêle, fais sauter les petits pois et les carottes 3 minutes.", "Ajoute le riz froid et fais-le sauter 4 minutes en l'égrenant.", "Remets les œufs, verse 1 c. à soupe de sauce soja et mélange 1 minute.", "Parsème d'oignon nouveau émincé."]],
  "Tartines avocat œuf": ["food", "tartines", ["Plonge les œufs dans l'eau bouillante et compte 6 minutes pour des œufs mollets.", "Fais griller le pain.", "Écrase l'avocat avec quelques gouttes de citron, du sel et du poivre.", "Passe les œufs sous l'eau froide 1 minute, puis écale-les.", "Étale l'avocat sur le pain, pose les œufs coupés en deux et poivre."]],
});
// Repères nutritionnels approximatifs par portion : [kcal, protéines en g].
const RECIPE_MACROS = { "Omelette protéinée": [330, 25], "Bowl poulet riz légumes": [520, 45], "Overnight oats": [330, 22], "Dahl de lentilles corail": [480, 22], "Salade de thon complète": [400, 32], "Saumon au four et patate douce": [560, 36], "Wrap dinde avocat": [400, 28], "Shakshuka": [300, 17], "Smoothie récup'": [420, 17], "Poêlée de légumes et œufs": [260, 15], "Curry de poulet coco": [620, 42], "Pâtes complètes thon tomate": [520, 35], "Porridge banane cannelle": [400, 15], "Chili sin carne": [430, 22], "Riz sauté aux œufs": [450, 18], "Tartines avocat œuf": [420, 20] };
// Jauges de carburant du jour : [clé, nom, unité, objectif, bonus obtenu].
const FUEL = [["w", "Eau", "verres", 8, "Hydraté"], ["p", "Protéines", "portions", 3, "Muscles nourris"], ["v", "Fruits et légumes", "portions", 5, "Vitalité"]];
const CHEF_RANKS = [[0, "Apprenti"], [3, "Commis"], [8, "Cuisinier"], [15, "Chef"], [30, "Maître cuisinier"]];
RECIPES.forEach((r) => { const d = RECIPE_DETAILS[r.name]; if (d) { [r.emoji, r.art, r.steps] = d; } });

// ---------- Jeux de l'esprit ----------
const GAME_QUIZ = {
  culture: [
    ["Quelle est la capitale de l'Australie ?", ["Sydney", "Canberra", "Melbourne", "Perth"], 1],
    ["Qui a écrit Les Misérables ?", ["Zola", "Balzac", "Victor Hugo", "Flaubert"], 2],
    ["Quelle planète est la plus proche du Soleil ?", ["Vénus", "Mars", "Mercure", "Terre"], 2],
    ["En quelle année le mur de Berlin est-il tombé ?", ["1985", "1989", "1991", "1993"], 1],
    ["Qui a peint La Joconde ?", ["Michel-Ange", "Raphaël", "Botticelli", "Léonard de Vinci"], 3],
    ["Quel est le plus long fleuve de France ?", ["La Seine", "La Loire", "Le Rhône", "La Garonne"], 1],
    ["Quel est le symbole chimique de l'or ?", ["Ag", "Or", "Au", "Fe"], 2],
    ["Combien d'os compte le corps d'un adulte ?", ["186", "206", "226", "306"], 1],
    ["Quelle scientifique a reçu deux prix Nobel dans deux sciences différentes ?", ["Marie Curie", "Rosalind Franklin", "Ada Lovelace", "Lise Meitner"], 0],
    ["En quelle année commence la Révolution française ?", ["1789", "1776", "1804", "1815"], 0],
    ["Quel est le plus grand océan ?", ["Atlantique", "Indien", "Arctique", "Pacifique"], 3],
    ["Qui a écrit L'Étranger ?", ["Sartre", "Camus", "Malraux", "Céline"], 1],
    ["Quelle est la vitesse de la lumière, environ ?", ["3 000 km/s", "30 000 km/s", "300 000 km/s", "3 millions de km/s"], 2],
    ["Qui a développé l'imprimerie à caractères mobiles en Europe ?", ["Gutenberg", "Galilée", "Newton", "Pascal"], 0],
    ["Quelle est la capitale du Canada ?", ["Toronto", "Montréal", "Ottawa", "Vancouver"], 2],
    ["Gandhi a mené la lutte pour l'indépendance de quel pays ?", ["Pakistan", "Inde", "Sri Lanka", "Bangladesh"], 1],
    ["Qui a composé la Neuvième Symphonie et son Ode à la joie ?", ["Mozart", "Bach", "Beethoven", "Chopin"], 2],
    ["Quel organe produit l'insuline ?", ["Le foie", "Le pancréas", "La rate", "Les reins"], 1],
    ["Qui a marché le premier sur la Lune ?", ["Buzz Aldrin", "Youri Gagarine", "Neil Armstrong", "Michael Collins"], 2],
    ["Qui a écrit « Je pense, donc je suis » ?", ["Platon", "Kant", "Nietzsche", "Descartes"], 3],
    ["Sur quel continent se trouve le Sahara ?", ["Asie", "Afrique", "Australie", "Amérique"], 1],
    ["Quel gaz est le plus abondant dans l'air ?", ["Oxygène", "Azote", "Dioxyde de carbone", "Argon"], 1],
    ["Soliman le Magnifique dirigeait quel empire ?", ["Perse", "Moghol", "Ottoman", "Byzantin"], 2],
    ["Quelle est la monnaie du Japon ?", ["Le won", "Le yuan", "Le yen", "Le baht"], 2],
    ["À qui attribue-t-on L'Art de la guerre ?", ["Confucius", "Sun Tzu", "Lao Tseu", "Miyamoto Musashi"], 1],
  ],
  mots: [
    ["Que veut dire « éphémère » ?", ["Qui dure peu", "Très lumineux", "Sans odeur", "Très ancien"], 0],
    ["Une personne « sagace » est…", ["Très calme", "Perspicace", "Avare", "Timide"], 1],
    ["« Laconique » signifie…", ["Triste", "Exprimé en peu de mots", "Très long", "Venu de Grèce"], 1],
    ["« Prolixe » signifie…", ["Qui parle trop longuement", "Très généreux", "Très fort", "Fidèle"], 0],
    ["Un caractère « opiniâtre » est…", ["Changeant", "Tenace", "Peureux", "Joyeux"], 1],
    ["Un ton « péremptoire »…", ["Hésite", "N'admet pas de réplique", "Est très doux", "Fait rire"], 1],
    ["Un argument « fallacieux » est…", ["Solide", "Trompeur", "Très court", "Ancien"], 1],
    ["Une personne « pugnace » est…", ["Combative", "Paresseuse", "Rêveuse", "Malade"], 0],
    ["Un texte « sibyllin » est…", ["Limpide", "Obscur, difficile à comprendre", "Très drôle", "Traduit"], 1],
    ["L'« alacrité », c'est…", ["Une vive gaieté", "Une forte acidité", "La lenteur", "La rancune"], 0],
    ["L'« ubiquité », c'est…", ["Le don d'être partout à la fois", "La richesse", "La politesse", "L'oubli"], 0],
    ["Être « circonspect », c'est être…", ["Prudent", "Rond", "Bavard", "Pressé"], 0],
  ],
  psycho: [
    ["Tu ne lis que les articles qui confirment ton avis.", 0],
    ["Après 3 cours de boxe, tu te crois prêt à battre un pro.", 1],
    ["Tu finis un film nul parce que tu as déjà payé la place.", 2],
    ["Le premier prix annoncé influence tout ton marchandage.", 3],
    ["Une personne belle te semble aussi plus intelligente.", 4],
    ["Après un reportage sur les crashs, tu as peur de l'avion.", 5],
    ["Sur 20 compliments, tu ne retiens que l'unique critique.", 6],
    ["Dans la foule, personne n'aide le blessé : chacun attend les autres.", 7],
    ["Il est en retard ? « Il est désinvolte. » Toi ? « C'était les bouchons. »", 8],
    ["Tu achètes une crypto parce que tout le monde en achète.", 9],
    ["Une fois le résultat connu, tu dis : « Je le savais depuis le début. »", 10],
    ["Tu prévois 2 jours pour un travail qui en prend toujours 5.", 11],
  ],
};
const BIASES = ["Biais de confirmation", "Effet Dunning-Kruger", "Coûts irrécupérables", "Biais d'ancrage", "Effet de halo", "Biais de disponibilité", "Biais de négativité", "Effet spectateur", "Erreur d'attribution", "Effet de mode", "Biais rétrospectif", "Erreur de planification"];
const SPEECH_TOPICS = ["Défends l'idée que le lundi est le meilleur jour de la semaine.", "Convaincs-moi que les pigeons sont des animaux nobles.", "Vends-moi un stylo sans encre.", "Faut-il dire toute la vérité à ses amis ?", "L'argent fait-il le bonheur ?", "Convaincs un enfant de manger des brocolis.", "Raconte ta journée comme un film d'action.", "Pourquoi l'échec est-il un meilleur professeur que la réussite ?", "Défends le droit de ne rien faire.", "Faut-il interdire les téléphones à table ?", "Présente ton plus grand défaut comme une qualité.", "Rends hommage à ton objet le plus banal.", "La discipline vaut-elle mieux que le talent ?", "Explique Internet à quelqu'un du Moyen Âge.", "Convaincs-moi de me lever à 5 heures du matin."];
const SPEECH_TIPS = ["Commence par une phrase forte, jamais par « euh » ou « alors ».", "Annonce 2 ou 3 idées, pas plus.", "Remplace les « euh » par un silence : il donne du poids.", "Donne un exemple concret par idée.", "Termine par une phrase courte, préparée à l'avance."];

// Couvertures et affiches (catalogue Apple et Wikipédia), affichées depuis leur source.
const COVERS = {"Rocky":"https://upload.wikimedia.org/wikipedia/en/1/18/Rocky_poster.jpg","À la recherche du bonheur":"https://upload.wikimedia.org/wikipedia/en/8/81/Poster-pursuithappyness.jpg","Whiplash":"https://upload.wikimedia.org/wikipedia/en/0/01/Whiplash_poster.jpg","Le Cercle des poètes disparus":"https://upload.wikimedia.org/wikipedia/en/8/86/Dead_poets_society.png","Into the Wild":"https://upload.wikimedia.org/wikipedia/en/d/dc/Into_the_Wild_%282007_film_poster%29.png","Soul":"https://upload.wikimedia.org/wikipedia/en/3/39/Soul_%282020_film%29_poster.jpg","Free Solo":"https://upload.wikimedia.org/wikipedia/en/9/9c/Free_Solo.png","Karaté Kid":"https://upload.wikimedia.org/wikipedia/en/a/a9/Karate_kid.jpg","Le Jeu de la dame":"https://upload.wikimedia.org/wikipedia/en/1/12/The_Queen%27s_Gambit_%28miniseries%29.png","Ted Lasso":"https://upload.wikimedia.org/wikipedia/en/7/73/Tedlassotitlecard.jpg","Hajime no Ippo":"https://upload.wikimedia.org/wikipedia/en/c/c2/Hajime_no_Ippo_1.png","atomic":"https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/0f/a8/21/0fa82145-ed72-d49a-08cf-072ed1aa21c2/9781473537804.jpg/400x600bb.jpg","deepwork":"https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/8f/7e/a4/8f7ea4f0-217d-b4fc-23d5-60d6a5519109/9791028508845.jpg/400x600bb.jpg","frankl":"https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/1a/ce/6d/1ace6dc4-4db3-7f2e-37cb-a6f3c83879af/9782761957724.jpg/400x600bb.jpg","mindset":"https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/6b/75/c8/6b75c8bb-7045-9900-19fe-06b130a56e81/9781472139962.jpg/400x600bb.jpg","goggins":"https://is1-ssl.mzstatic.com/image/thumb/Publication221/v4/67/32/aa/6732aaaa-32c8-f113-9e94-7a987d8191ce/9781544512266.jpg/400x600bb.jpg","power":"https://is1-ssl.mzstatic.com/image/thumb/Publication123/v4/08/f5/7e/08f57e66-99ca-4688-96b0-bf23d4208ac9/9782080296115.jpg/400x600bb.jpg","why":"https://is1-ssl.mzstatic.com/image/thumb/Publication118/v4/75/d2/9d/75d29d28-5dd9-edc1-3261-ee14270750d3/9782348041273.jpg/400x600bb.jpg","carnegie":"https://is1-ssl.mzstatic.com/image/thumb/Publication211/v4/11/6b/36/116b3680-83d5-88f8-0717-c60fd226424b/9782253938637-001-x.jpeg/400x600bb.jpg","Haikyū!!":"https://is1-ssl.mzstatic.com/image/thumb/Video112/v4/44/3c/f0/443cf0d5-f86b-e1fd-da39-8e95b44a5e28/pr_source.jpg/500x500bb.jpg","Vinland Saga":"https://is1-ssl.mzstatic.com/image/thumb/Video123/v4/6d/52/ba/6d52ba3a-63e7-8a58-5402-24deb6d9958c/pr_source.jpg/500x500bb.jpg","Blue Lock":"https://is1-ssl.mzstatic.com/image/thumb/Video221/v4/7e/75/65/7e756549-11c4-bb86-a42e-07cec48ef0ba/873b1727-bda4-42f0-b0c9-5f6acafde9bc_BLUELOCKS1P2_Uncut_EST_1x1.jpeg/500x500bb.jpg"};

// ---------- Missions secrètes : l'indice est visible, l'objectif se révèle une fois accompli ----------
const SECRET_MISSIONS = [
  { id: "dawn", stat: "DIS", hint: "Le Système récompense ceux qui n'attendent pas.", title: "Journée validée avant midi", test: (x) => x.validated && x.hour < 12 },
  { id: "focus", stat: "DIS", hint: "Une seule chose, sans distraction.", title: "Terminer une session de Focus", test: (x) => x.has("focus") },
  { id: "ink", stat: "MEN", hint: "Ce qui est écrit ne s'oublie pas.", title: "Écrire dans ton journal", test: (x) => x.has("journal") },
  { id: "mind", stat: "SAV", hint: "Ton esprit aussi a besoin d'un adversaire.", title: "Gagner à un jeu de l'esprit", test: (x) => x.has("game-") },
  { id: "plate", stat: "ENE", hint: "Le Système veut voir ce que tu manges.", title: "Prendre ton plat en photo", test: (x) => x.has("recipe-photo") },
  { id: "body", stat: "FOR", hint: "Le corps n'attend pas la motivation.", title: "Terminer une séance de sport", test: (x) => x.has("sport-") },
  { id: "clean", stat: "COU", hint: "Ne laisse rien derrière toi.", title: "Terminer toutes les quêtes du jour", test: (x) => x.all },
  { id: "book", stat: "SAV", hint: "D'autres ont déjà fait ce chemin.", title: "Lire les idées d'un livre", test: (x) => x.has("book-") },
  { id: "night", stat: "ENE", hint: "La force se construit quand tu t'arrêtes.", title: "Lancer un rituel de sommeil", test: (x) => x.has("sleep") },
];

// ---------- Foi : un espace adapté à la croyance choisie dans l'évaluation ----------
const FAITH_PACKS = {
  islam: {
    title: "Ta pratique du jour", daily: [["Fajr", "Prière de l'aube"], ["Dhuhr", "Prière du midi"], ["Asr", "Prière de l'après-midi"], ["Maghrib", "Prière du coucher du soleil"], ["Isha", "Prière de la nuit"], ["Coran", "Lire au moins une page, avec la traduction"]],
    prayerTimes: true,
    dhikr: [["SubhanAllah", "Gloire à Allah", 33], ["Alhamdulillah", "Louange à Allah", 33], ["Allahu Akbar", "Allah est le plus grand", 34]],
    duas: [
      ["Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar", "Seigneur, accorde-nous une belle part ici-bas et une belle part dans l'au-delà, et protège-nous du châtiment du Feu.", "Coran 2:201"],
      ["Rabbi zidni 'ilma", "Seigneur, augmente-moi en savoir.", "Coran 20:114"],
      ["Hasbunallahu wa ni'mal wakil", "Allah nous suffit, et quel excellent garant.", "Coran 3:173"],
      ["Rabbi shrah li sadri wa yassir li amri", "Seigneur, ouvre-moi la poitrine et facilite-moi ma tâche.", "Coran 20:25-26"],
    ],
  },
  christian: {
    title: "Ta pratique du jour", daily: [["Prière du matin", "Confier ta journée à Dieu"], ["Lecture", "Un chapitre de la Bible, par exemple un Évangile"], ["Prière du soir", "Relire ta journée et rendre grâce"], ["Un acte de charité", "Aider quelqu'un sans rien attendre"]],
    duas: [["L'Éternel est mon berger : je ne manquerai de rien.", "", "Psaume 23:1"], ["Je puis tout par celui qui me fortifie.", "", "Philippiens 4:13"]],
  },
  jewish: {
    title: "Ta pratique du jour", daily: [["Modé Ani", "Remercier au réveil"], ["Prières du jour", "Selon ta pratique"], ["Étude", "Un passage de la Torah ou de la paracha de la semaine"], ["Tsédaka", "Un geste de justice ou de générosité"]],
    duas: [["Écoute, Israël : l'Éternel est notre Dieu, l'Éternel est Un.", "", "Deutéronome 6:4"]],
  },
  none: {
    title: "Ton temps de sens", daily: [["Méditation", "5 minutes assis, attentif à ta respiration"], ["Gratitude", "Noter 3 choses pour lesquelles tu es reconnaissant"], ["Valeurs", "Une action alignée avec ce qui compte pour toi"], ["Silence", "15 minutes sans écran ni bruit"]],
    duas: [["On peut tout enlever à un homme, sauf la liberté de choisir son attitude.", "", "Viktor Frankl"]],
  },
};
FAITH_PACKS.other = FAITH_PACKS.none;

// ---------- Maîtrise des outils ----------
// Chaque outil a un rang qui monte avec le nombre de jours où tu l'utilises : [types d'activité, titres des rangs F à S].
const TOOL_STEPS = [0, 1, 4, 10, 20, 40, 75];
const TOOL_LETTERS = ["F", "E", "D", "C", "B", "A", "S"];
const TOOL_MASTERY = {
  focus: [["focus"], ["Dispersé", "Attentif", "Concentré", "Appliqué", "Tranchant", "Imperturbable", "Maître du focus"]],
  breath: [["breath"], ["Essoufflé", "Posé", "Régulier", "Serein", "Ancré", "Inébranlable", "Maître du souffle"]],
  journal: [["journal"], ["Page blanche", "Scribe", "Chroniqueur", "Lucide", "Introspectif", "Sage", "Maître de soi"]],
  library: [["book-"], ["Curieux", "Lecteur", "Érudit", "Lettré", "Savant", "Encyclopédie", "Bibliothèque vivante"]],
  revision: [["cards"], ["Débutant", "Élève", "Assidu", "Mémoire vive", "Expert", "Major", "Mémoire absolue"]],
  project: [["project"], ["Rêveur", "Lanceur", "Bâtisseur", "Constant", "Meneur", "Architecte", "Visionnaire"]],
  faith: [["faith-", "dhikr"], ["En chemin", "Fidèle", "Constant", "Recueilli", "Fervent", "Apaisé", "Cœur en paix"]],
  sleep: [["sleep"], ["Insomniaque", "Dormeur", "Régulier", "Reposé", "Récupéré", "Rechargé", "Maître du repos"]],
  look: [["look"], ["Négligé", "Soigné", "Net", "Élégant", "Stylé", "Charismatique", "Icône"]],
  arena: [["arena-"], ["Solitaire", "Invité", "Joueur", "Stratège", "Meneur", "Maître du jeu", "Légende de l'Arène"]],
  games: [["game-"], ["Novice", "Joueur", "Malin", "Fin stratège", "Esprit vif", "Génie", "Grand maître"]],
};
// Défis du jour : trois sont tirés chaque jour. [type d'activité, consigne, outil à ouvrir].
const TOOL_DAILY = [
  ["focus", "Fais une session de focus", "focus"], ["breath", "Fais une séance de respiration", "breath"], ["journal", "Écris ta page de journal", "journal"],
  ["ego", "Vis ton scénario du jour", "ego"], ["cards", "Révise tes cartes mémoire", "revision"], ["look", "Complète ta routine Look", "look"],
  ["game-", "Gagne une partie d'un jeu de l'esprit", "games"], ["sport-", "Termine une séance de sport", "sport"], ["recipe", "Cuisine une recette du grimoire", "nutrition"],
  ["fuel-", "Remplis une jauge de carburant", "nutrition"], ["art", "Valide ton défi de Voie", "path"], ["arena-", "Joue une partie dans l'Arène", "arena"], ["project", "Avance d'une étape sur ton projet", "project"],
];
// ---------- Boss du jour ----------
// Un ennemi par jour de la semaine (0 = dimanche) : [nom, ce qu'il incarne, provocation, quand il faiblit, une fois vaincu].
const BOSSES = [
  ["Ton Ombre", "Celui que tu deviens quand tu abandonnes", "Je te connais par cœur. Tu lâcheras avant ce soir.", "Tu... tu tiens encore debout ?", "Cette semaine, c'est toi qui gagnes. Je reviendrai."],
  ["Le Golem de Flemme", "Il rend chaque début plus lourd", "Reste couché. Tu commenceras demain.", "Arrête de bouger, tu me fatigues...", "Le lundi ne t'a pas eu. La semaine est lancée."],
  ["Le Spectre du Doute", "Il murmure que tu n'y arriveras pas", "À quoi bon ? Tu n'as jamais tenu.", "Tes actes parlent plus fort que moi...", "Tu as répondu par des preuves. Je me tais."],
  ["L'Hydre des Distractions", "Chaque tête veut ton attention", "Juste cinq minutes de vidéos, pour te détendre.", "Regarde-moi ! Regarde-moi encore !", "Tu as gardé le cap. Mes têtes n'ont rien pu faire."],
  ["Le Marchand d'Excuses", "Il a toujours une bonne raison pour toi", "Aujourd'hui c'est spécial, tu as le droit de sauter.", "J'ai encore une excuse en stock, attends...", "Plus aucune excuse à te vendre. Bien joué."],
  ["Le Colosse de Fatigue", "Il pèse sur tes épaules en fin de semaine", "Tu es épuisé. Personne ne t'en voudra.", "Tu avances encore, avec ce poids ?", "Fatigué mais debout. C'est ça, la discipline."],
  ["Le Dragon du Chaos", "Il dévore les journées sans cadre", "C'est le week-end. Plus de règles, plus de plan.", "Ton plan tient... même aujourd'hui ?", "Même sans cadre, tu as tenu le tien."],
];
// Butin des coffres : [XP, poids]. Le coffre légendaire récompense la journée à 100 %.
const LOOT = { tools: [[15, 4], [20, 3], [25, 2], [35, 1]], win: [[15, 4], [20, 4], [25, 3], [30, 2], [40, 1]], perfect: [[40, 4], [50, 3], [60, 2], [80, 1]] };

// ---------- Ta voie : défis concrets et test de lucidité ----------
// Défi à faire dans la journée pour chaque art de l'Ombre (ceux de la Lumière sont déjà des défis).
const SHADOW_DRILLS = {
  "Le regard": "Dans 3 conversations aujourd'hui, tiens le regard 3 à 5 secondes avant de détourner lentement.",
  "Le silence": "Après ta prochaine question importante, compte 5 secondes dans ta tête sans rien ajouter.",
  "La rareté": "Refuse poliment une sollicitation qui n'est pas essentielle pour toi aujourd'hui.",
  "La réciprocité": "Rends un service sans qu'on te le demande, puis observe comment la personne se comporte avec toi.",
  "L'ancrage": "Avant ton prochain achat ou ta prochaine négociation, écris ton prix maximum avant de voir le premier prix.",
  "Le cadrage": "Annonce une même information de deux façons (positive, puis négative) à deux personnes et compare leurs réactions.",
  "Lire les corps": "Observe 3 conversations autour de toi et repère à chaque fois 3 signaux du corps qui vont ensemble.",
  "Le contrôle émotionnel": "La prochaine fois que tu es agacé, respire 4 secondes avant de répondre, et parle plus lentement.",
  "Repérer la manipulation": "Repère une technique de pression aujourd'hui (publicité, vendeur, message) et nomme-la à voix haute.",
};
// Rangs d'un art : [défis réussis nécessaires, lettre, titre].
const ART_RANKS = [[0, "F", "Non classé"], [1, "E", "Initié"], [3, "D", "Apprenti"], [6, "C", "Adepte"], [10, "B", "Expert"], [15, "A", "Maître"], [21, "S", "Légende"]];
// Défis plus durs, débloqués au rang D puis au rang B : [palier 2, palier 3].
const ART_DRILLS_UP = {
  "Le regard": ["Tiens le regard d'une personne qui t'intimide pendant toute une phrase, sans sourire nerveux.", "Dans un désaccord, garde un regard calme et stable pendant que l'autre parle, sans détourner en premier."],
  "Le silence": ["Dans une discussion tendue, laisse 3 silences de 5 secondes et note ce que l'autre ajoute de lui-même.", "Dans une négociation réelle (prix, salaire, délai), annonce ta demande puis tais-toi jusqu'à ce que l'autre réponde."],
  "La rareté": ["Bloque 2 heures injoignables aujourd'hui et tiens-les, même si quelqu'un insiste.", "Dis non à une demande d'une personne importante pour toi, sans te justifier plus d'une phrase."],
  "La réciprocité": ["Aide une personne dont tu auras besoin plus tard, sans rien demander pendant une semaine.", "Refuse calmement une demande faite juste après un cadeau ou un service, en remerciant quand même."],
  "L'ancrage": ["Dans ta prochaine négociation, annonce le premier chiffre, plus ambitieux que ton objectif, et justifie-le.", "Face à un prix annoncé, propose un contre-chiffre préparé à l'avance et tiens-le sur deux relances."],
  "Le cadrage": ["Réécris un message important de trois façons (gain, perte, urgence) et envoie la plus juste.", "Devant une offre, reformule à voix haute ce qu'elle te coûte vraiment avant de répondre."],
  "Lire les corps": ["Pendant une conversation, repère le moment exact où l'autre se ferme, et change de sujet pour vérifier.", "Avant une réunion ou un repas, prédis par écrit qui est tendu et qui est à l'aise, puis vérifie après."],
  "Le contrôle émotionnel": ["Reste calme face à une provocation réelle : voix basse, débit lent, aucune réponse dans les 5 premières secondes.", "Reprends une discussion qui t'avait fait perdre ton calme, et mène-la jusqu'au bout sans hausser le ton."],
  "Repérer la manipulation": ["Repère 3 leviers de pression dans ta journée et écris pour chacun ce qu'on voulait obtenir de toi.", "Dis calmement à quelqu'un : « Je sens de la pression, je vais réfléchir », puis tiens ta position."],
  "L'écoute": ["Tiens une conversation de 10 minutes où tu parles moins de 30 % du temps.", "Écoute quelqu'un avec qui tu es en désaccord, et reformule son avis jusqu'à ce qu'il dise « exactement »."],
  "La gratitude": ["Écris à une personne qui t'a aidé il y a longtemps, en disant précisément ce que ça a changé.", "Remercie en face une personne avec qui c'est compliqué, pour une chose vraie qu'elle a faite."],
  "L'exemple": ["Fais aujourd'hui, sans le dire, la tâche que tout le monde évite.", "Tiens pendant 7 jours une habitude que tu demandes aux autres, sans en parler."],
  "La vulnérabilité": ["Dis « je ne sais pas » ou « j'ai eu tort » dans une conversation qui compte.", "Demande de l'aide à quelqu'un sur un vrai point faible, sans plaisanter pour te protéger."],
  "La générosité": ["Donne une heure de ton temps à quelqu'un, sans rien attendre et sans le raconter.", "Aide quelqu'un qui ne pourra jamais te le rendre, et garde-le pour toi."],
};
const ART_RANK_COLORS = { F: "#64748b", E: "#94a3b8", D: "#4ade80", C: "#38bdf8", B: "#a78bfa", A: "#fbbf24", S: "#f43f5e" };
const artSlug = (n) => "skill-" + n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Épreuves de rang : [situation, [bonne réponse, mauvaise, mauvaise], pourquoi]. La 1re ouvre le rang D, la 2e le rang B.
const ART_TRIALS = {
  "Le regard": [
    ["En entretien, le recruteur te fixe en silence après ta réponse. Que fais-tu ?", ["Je soutiens son regard calmement, puis je détourne lentement", "Je baisse les yeux et j'ajoute des détails", "Je le fixe sans cligner jusqu'à ce qu'il cède"], "Un regard stable puis relâché montre de l'assurance. Fuir trahit le doute, défier crée un bras de fer inutile."],
    ["Quelqu'un te fixe pour t'intimider avant une négociation. Ta meilleure réponse ?", ["Je respire, je regarde entre ses sourcils et je reste neutre", "Je regarde mon téléphone pour montrer que je m'en moque", "Je lui demande sèchement ce qu'il regarde"], "Le point entre les sourcils donne l'effet du contact visuel sans la pression. Fuir ou attaquer lui donne ce qu'il cherche."],
  ],
  "Le silence": [
    ["Tu viens d'annoncer ton prix. Le client ne dit rien pendant 6 secondes. Que fais-tu ?", ["Je me tais et j'attends sa réponse", "Je propose une remise pour débloquer", "Je réexplique pourquoi c'est un bon prix"], "Celui qui comble le silence fait la concession. Attendre laisse l'autre se positionner."],
    ["Tu poses une question délicate à un ami. Il hésite longtemps. Que fais-tu ?", ["Je garde le silence et je le laisse chercher ses mots", "Je reformule aussitôt pour l'aider", "Je change de sujet pour le soulager"], "Le silence donne la place de dire le vrai. Reformuler trop vite lui offre une porte de sortie."],
  ],
  "La rareté": [
    ["On te propose une sortie pour la troisième fois de la semaine, la veille d'une échéance. Que fais-tu ?", ["Je refuse simplement et je propose un autre jour", "J'accepte pour ne pas décevoir", "J'invente une excuse compliquée"], "Un non clair, sans justification en trop, rend ton oui plus précieux. L'excuse inventée te met en dette."],
    ["Un vendeur te dit : « C'est la dernière, une autre personne la veut. » Que fais-tu ?", ["Je prends 24 heures avant de décider", "J'achète tout de suite pour ne pas la perdre", "Je négocie le prix sur-le-champ, dans l'urgence"], "L'urgence est le levier. Reprendre du temps le désamorce, négocier sous pression te garde dans son jeu."],
  ],
  "La réciprocité": [
    ["Tu veux te rapprocher d'un collègue influent. Par quoi commences-tu ?", ["Je lui rends un service utile sans rien demander", "Je lui demande un petit service pour créer le lien", "Je le complimente devant tout le monde"], "Donner en premier, sans condition, installe la relation. Le compliment public sonne comme de la flatterie."],
    ["Un commercial t'offre un cadeau, puis sort le contrat. Que fais-tu ?", ["Je remercie pour le cadeau et je décide comme s'il n'existait pas", "Je signe, ce serait impoli de refuser", "Je rends le cadeau avec agacement"], "Un cadeau n'est pas une dette. Tu peux remercier et refuser, sans te fâcher."],
  ],
  "L'ancrage": [
    ["Tu vends ton vélo. Tu en veux 300 €. Quel premier prix annonces-tu ?", ["380 €, avec deux raisons précises", "300 €, pour être honnête", "Je demande à l'acheteur de proposer d'abord"], "Le premier chiffre oriente la discussion. Ancrer plus haut, en le justifiant, te laisse de la marge."],
    ["Le garagiste annonce 900 € de réparations. Que fais-tu d'abord ?", ["Je cherche le prix habituel ailleurs avant de répondre", "Je propose 800 € pour montrer que je négocie", "J'accepte, il s'y connaît mieux que moi"], "Proposer 800 €, c'est déjà négocier autour de son ancre. Le vrai repère se trouve ailleurs."],
  ],
  "Le cadrage": [
    ["Tu demandes un délai à ton chef. Quelle phrase choisis-tu ?", ["« Avec deux jours de plus, je vous livre un travail sans erreur. »", "« Je n'aurai pas fini à temps. »", "« C'est impossible de tenir ce délai. »"], "Le même fait, présenté comme un gain, est accepté plus facilement que présenté comme un échec."],
    ["Une offre annonce : « 95 % de clients satisfaits. » Quel réflexe as-tu ?", ["Je la retourne : 1 client sur 20 est mécontent, pourquoi ?", "Je me dis que c'est un excellent score", "Je compare avec le slogan d'un concurrent"], "Reformuler dans l'autre sens révèle ce que le cadre voulait cacher."],
  ],
  "Lire les corps": [
    ["Ton interlocuteur croise les bras pendant que tu parles. Que conclus-tu ?", ["Rien encore : je cherche d'autres signaux qui vont dans le même sens", "Il est fermé à mon idée", "Il me ment"], "Un seul signe ne veut rien dire : il a peut-être froid. Ce sont les groupes de signaux qui parlent."],
    ["Il dit « oui, bonne idée » mais recule, pieds vers la porte, sourire figé. Que fais-tu ?", ["Je m'arrête et je lui demande ce qui le gêne dans l'idée", "Je continue, il a dit oui", "Je lui fais remarquer qu'il ment"], "Trois signaux contredisent ses mots. Ouvrir la porte à l'objection vaut mieux que l'accuser."],
  ],
  "Le contrôle émotionnel": [
    ["En réunion, un collègue te coupe et se moque de ton idée. Ta première action ?", ["Je respire, je laisse passer 3 secondes, puis je reprends d'une voix lente", "Je réponds du tac au tac pour ne pas perdre la face", "Je me tais jusqu'à la fin de la réunion"], "Ralentir te rend le contrôle. La riposte immédiate lui donne le rythme, le retrait lui donne le terrain."],
    ["Quelqu'un hausse le ton exprès pour te faire craquer. Que fais-tu ?", ["Je baisse la voix et je ralentis encore mon débit", "Je monte d'un ton pour me faire respecter", "Je quitte la pièce en claquant la porte"], "Il veut ta réaction. Une voix plus basse le force à s'ajuster ou à paraître hors de contrôle."],
  ],
  "Repérer la manipulation": [
    ["« Si tu tenais vraiment à moi, tu le ferais. » Quel levier est utilisé ?", ["La culpabilisation", "La rareté", "L'ancrage"], "Lier ton affection à une obéissance, c'est de la culpabilisation. Ta valeur ne dépend pas de ta réponse."],
    ["Un proche te flatte soudainement, puis demande un gros service urgent. Que réponds-tu ?", ["« Je sens de la pression, je te réponds demain. »", "« D'accord, puisque c'est urgent. »", "« Tu essaies de me manipuler ! »"], "Nommer calmement la pression et reprendre du temps casse le levier. L'accusation ouvre un conflit."],
  ],
  "L'écoute": [
    ["Un ami te raconte un problème au travail. Ta première réponse ?", ["Je pose une question sur ce qu'il vient de dire", "Je lui raconte une histoire semblable qui m'est arrivée", "Je lui donne tout de suite la solution"], "Une deuxième question montre que tu écoutes pour comprendre. Parler de toi ou résoudre trop vite ferme la conversation."],
    ["Quelqu'un défend un avis opposé au tien. Que fais-tu en premier ?", ["Je reformule son avis jusqu'à ce qu'il dise « exactement »", "Je prépare mes arguments pendant qu'il parle", "Je le coupe pour corriger une erreur"], "On n'écoute vraiment que si on peut redire l'idée de l'autre aussi bien que lui."],
  ],
  "La gratitude": [
    ["Un collègue t'a aidé à finir un dossier. Quel remerciement choisis-tu ?", ["« Ta relecture a trouvé l'erreur du tableau 3, ça m'a évité un refus. »", "« Merci pour tout, t'es le meilleur. »", "Un pouce levé dans la messagerie"], "Un merci précis dit ce qui a été fait et ce que ça a changé. C'est lui qui crée le lien."],
    ["Quelqu'un avec qui c'est tendu t'a rendu un vrai service. Que fais-tu ?", ["Je le remercie en face, pour ce fait précis, sans rien ajouter", "Je ne dis rien, il me doit bien ça", "Je le remercie en glissant un reproche"], "Remercier pour un fait vrai, sans arrière-pensée, détend plus qu'une longue discussion."],
  ],
  "L'exemple": [
    ["Tu veux que ton équipe arrive à l'heure. Par quoi commences-tu ?", ["J'arrive le premier chaque jour, sans le faire remarquer", "J'envoie un rappel des règles à tous", "Je fais une remarque aux retardataires"], "On suit ce que tu fais, pas ce que tu dis. L'exemple silencieux pèse plus que la règle."],
    ["Une tâche pénible traîne et personne ne la prend. Que fais-tu ?", ["Je la fais, sans l'annoncer", "Je désigne quelqu'un", "Je la fais en soulignant que c'est encore moi"], "Faire sans le crier construit ton autorité. Le souligner transforme le geste en reproche."],
  ],
  "La vulnérabilité": [
    ["Tu as fait une erreur visible dans un projet. Que dis-tu à l'équipe ?", ["« C'est mon erreur. Voilà ce que je corrige et ce que j'en retiens. »", "« Les consignes n'étaient pas claires. »", "Rien, j'espère que ça passera"], "Avouer avec calme, et dire ce que tu en fais, inspire confiance. L'excuse ou le silence la détruisent."],
    ["Tu bloques sur un point que tu es censé maîtriser. Que fais-tu ?", ["Je demande de l'aide en disant clairement ce que je ne sais pas", "Je fais semblant et je cherche seul en cachette", "Je plaisante sur mon niveau pour éviter la question"], "Demander de l'aide sans te cacher derrière l'humour montre de la solidité, pas de la faiblesse."],
  ],
  "La générosité": [
    ["Tu as une heure libre et un ami déménage. Que fais-tu ?", ["J'y vais une heure, sans rien attendre en retour", "Je lui propose mon aide contre un service plus tard", "Je l'encourage par message"], "Donner de ton temps sans compter attire les bonnes personnes. Le troc n'est pas de la générosité."],
    ["Tu as aidé quelqu'un qui ne pourra jamais te le rendre. Que fais-tu ensuite ?", ["Je le garde pour moi", "Je le raconte pour inspirer les autres", "Je le lui rappelle quand j'ai besoin de lui"], "Un don raconté devient une publicité. Le garder pour toi le laisse entier."],
  ],
};
// Situations du test : [ce qui se passe, technique utilisée].
const LUCID_CASES = [
  ["Un vendeur te dit : « Il ne reste que 2 exemplaires, et une autre cliente hésite. »", "La rareté"],
  ["Un collègue t'offre un café, puis te demande de finir son dossier à sa place.", "La réciprocité"],
  ["Le vendeur annonce 2 000 €, puis « fait un geste » à 1 400 €. Ça te paraît soudain une affaire.", "L'ancrage"],
  ["Une pub dit « 9 clients sur 10 satisfaits » plutôt que « 1 client sur 10 déçu ».", "Le cadrage"],
  ["Après ta question sur le prix, l'autre ne dit plus rien. Mal à l'aise, tu finis par baisser ton offre.", "Le silence"],
  ["« Si tu tenais vraiment à moi, tu viendrais ce soir. »", "Repérer la manipulation"],
  ["Pendant un débat, quelqu'un hausse le ton exprès pour te faire perdre ton calme.", "Le contrôle émotionnel"],
  ["Il te dit « oui, bonne idée » mais recule, bras croisés, les pieds tournés vers la porte.", "Lire les corps"],
  ["Ton interlocuteur te fixe sans ciller pour te mettre la pression avant une décision.", "Le regard"],
];

// ---------- Sommeil ----------
const SLEEP_SCRIPT = ["Installe-toi confortablement. Tu n'as plus rien à faire pour aujourd'hui.", "Ferme les yeux, et laisse ta respiration ralentir d'elle-même.", "À chaque expiration, ton corps devient un peu plus lourd.", "Relâche ton front. Tes sourcils. L'espace entre tes yeux.", "Laisse ta mâchoire se desserrer, ta langue se détendre.", "Tes épaules descendent doucement. Elles n'ont plus rien à porter.", "Une sensation de chaleur coule dans tes bras, jusqu'au bout des doigts.", "Ta poitrine s'ouvre et se referme, lentement, comme une vague.", "Ton ventre se relâche. Ton dos s'enfonce dans le matelas.", "Tes jambes deviennent lourdes, très lourdes, de plus en plus lourdes.", "Imagine un escalier de dix marches, faiblement éclairé.", "À chaque marche descendue, tu t'enfonces un peu plus dans le calme.", "Dix. Neuf. Huit. Chaque marche t'éloigne de la journée.", "Sept. Six. Cinq. Les pensées passent, comme des nuages. Tu les laisses partir.", "Quatre. Trois. Ton corps dort déjà un peu.", "Deux. Un. Tu arrives dans un endroit calme, où rien ne te demande rien.", "Tu es en sécurité. Il fait doux. Tu peux tout lâcher.", "Laisse le sommeil venir. Il sait comment faire."];
const SLEEP_WORDS = ["une plage", "une bougie", "un chat", "une montagne", "un violon", "un arbre", "une tasse", "un nuage", "une lanterne", "un bateau", "une fleur", "un livre", "un renard", "une fontaine", "un pont", "un jardin", "une plume", "un tapis", "une pomme", "un moulin", "une étoile", "une forêt", "un coquillage", "un phare", "une couverture", "un lac", "une cabane", "un papillon", "une horloge", "un panier", "une rivière", "un hibou", "une clé", "un champ", "une colline", "une barque", "une luciole", "un oreiller", "un flocon", "un sentier"];
const SLEEP_SOUNDS = [["rain", "Pluie"], ["waves", "Vagues"], ["brown", "Bruit brun"]];

// ---------- Look ----------
const LOOK_AREAS = [
  ["gem", "Peau", ["Matin : nettoyant doux, crème hydratante, écran solaire.", "Soir : nettoyant, puis crème hydratante.", "Ne perce pas tes boutons : ça laisse des marques.", "Si l'acné s'installe, un dermatologue a de vrais traitements."]],
  ["blade", "Cheveux et barbe", ["Coupe adaptée à la forme de ton visage, retouchée toutes les 3 à 5 semaines.", "Barbe : nette sur les joues et le cou, ou rasée. Pas entre les deux.", "Sourcils propres, sans les redessiner à l'excès.", "Shampoing adapté à ton type de cheveux, sans excès."]],
  ["body", "Posture", ["Debout : oreilles au-dessus des épaules, poitrine ouverte.", "Toutes les heures : 10 rétractions du menton.", "Chaque jour : 2 × 10 « anges au mur », dos collé au mur.", "Marche sans regarder ton téléphone."]],
  ["crown", "Style", ["La bonne taille compte plus que la marque : fais ajuster si besoin.", "Base simple : couleurs neutres, un seul élément fort.", "Chaussures propres, toujours.", "Un parfum léger, deux pulvérisations au maximum."]],
  ["light", "Sourire et hygiène", ["Brossage 2 min, deux fois par jour, plus du fil dentaire.", "Détartrage chez le dentiste une fois par an.", "Ongles courts et propres.", "Beaucoup d'eau, moins de sucre : ça se voit sur la peau."]],
  ["flame", "Physique", ["La musculation et 7 à 9 h de sommeil changent plus ton allure que n'importe quelle astuce.", "Un déficit calorique léger, jamais un régime extrême.", "Dos et épaules : ce sont eux qui dessinent la silhouette."]],
];
// Routine quotidienne : [ce qu'on coche, comment le faire].
const LOOK_DAILY = [
  ["Routine peau du matin", "Visage rincé à l'eau tiède avec un nettoyant doux, séché sans frotter, puis une crème hydratante. 2 minutes."],
  ["Écran solaire", "Une noisette de crème SPF 30 ou plus sur le visage et le cou, même s'il fait gris. C'est le geste anti-âge le plus efficace."],
  ["Dix minutes de posture", "2 séries de 10 « anges au mur » (dos, tête et bras collés au mur, monte et descends les bras), puis 10 rentrées du menton."],
  ["Dents matin et soir", "2 minutes de brossage à chaque fois et un passage de fil dentaire le soir."],
  ["Tenue choisie et propre", "Des vêtements à ta taille, repassés ou sans plis, chaussures propres. Prépare-les la veille au soir."],
];
