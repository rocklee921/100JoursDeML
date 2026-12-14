// SOUL LEVELING : contenus du Cercle et des Guildes (souhaits, petites quêtes, idées cadeaux, défis).
"use strict";

const KINDS = { couple: ["Couple", "flame"], famille: ["Famille", "people"], fratrie: ["Frère ou sœur", "shield"], ami: ["Ami", "people"] };

// Un souhait : n = bouton, line = ce que lit l'autre (« Sam aimerait… »), re = mots reconnus dans la phrase libre, q = 7 petites quêtes, une par jour.
const WISHES = {
  temps: { n: "Plus de temps ensemble", ico: "hourglass", line: "passer plus de temps avec toi", re: /temps|ensemble|sortir|sortie|voir plus|absent|jamais l[àa]/i,
    q: ["Propose un moment à deux cette semaine", "Passe 20 minutes ensemble, sans rien d'autre à faire", "Partage un repas sans écran", "Demande ce qui lui ferait plaisir de faire", "Faites une petite marche ensemble", "Cale une date fixe pour vous voir", "Refaites une chose que vous aimiez avant"] },
  ecoute: { n: "Mieux écouter", ico: "mind", line: "se sentir davantage écouté par toi", re: /[ée]cout|comprend|coupe|parole|attention/i,
    q: ["Pose une question et écoute jusqu'au bout", "Laisse finir sans couper, une conversation entière", "Reformule ce que l'autre vient de dire", "Demande « tu veux un conseil ou juste parler ? »", "Reparle d'un détail qu'on t'a confié", "Pose ton téléphone dès qu'on te parle", "Demande comment s'est vraiment passée sa journée"] },
  nouvelles: { n: "Donner des nouvelles", ico: "chat", line: "avoir plus souvent de tes nouvelles", re: /nouvelle|appel|message|r[ée]pond|t[ée]l[ée]phoner|[ée]cri/i,
    q: ["Envoie un vrai message, pas juste un emoji", "Appelle 5 minutes", "Réponds à un message resté en attente", "Envoie une photo de ta journée", "Prends des nouvelles d'un sujet important pour l'autre", "Laisse un message vocal", "Choisis un jour d'appel fixe dans la semaine"] },
  maison: { n: "Aider à la maison", ico: "shield", line: "pouvoir compter davantage sur toi à la maison", re: /maison|m[ée]nage|vaisselle|rang|cuisine|poubelle|aide/i,
    q: ["Fais une tâche avant qu'on te la demande", "Range une pièce commune 10 minutes", "Occupe-toi du repas ou de la vaisselle", "Demande « je peux prendre quoi aujourd'hui ? »", "Sors les poubelles ou lance une machine", "Prends en charge une course", "Choisis une tâche qui devient la tienne"] },
  mots: { n: "Plus de mots gentils", ico: "light", line: "entendre plus de mots gentils de ta part", re: /mot|compliment|gentil|merci|reconnais|encourag/i,
    q: ["Dis merci pour une chose précise", "Fais un compliment sincère", "Écris ce que tu admires chez l'autre", "Encourage un de ses projets", "Dis du bien de l'autre devant quelqu'un", "Rappelle un bon souvenir commun", "Commence la journée par un mot gentil"] },
  romance: { n: "Plus de romantisme", ico: "flame", line: "retrouver plus de romantisme avec toi", only: "couple", re: /romant|amour|tendre|surprise|rendez-vous|c[âa]lin/i,
    q: ["Laisse un petit mot où l'autre le trouvera", "Prépare une surprise simple", "Propose une soirée rien que vous deux", "Dis ce qui t'a fait tomber amoureux", "Mets votre chanson et dansez un instant", "Prends 10 minutes pour parler de vos envies", "Organise votre prochain rendez-vous"] },
  calme: { n: "Plus de calme", ico: "lotus", line: "vivre des échanges plus calmes avec toi", re: /calme|[ée]nerv|crie|col[èe]re|patien|dispute|ton\b/i,
    q: ["Respire 3 fois avant de répondre", "Baisse d'un ton dans un moment tendu", "Dis « je ressens » au lieu de « tu fais toujours »", "Fais une pause de 10 minutes si ça monte", "Présente des excuses pour une petite chose", "Cherche un point d'accord avant de répondre", "Passe une journée sans reproche"] },
  ecran: { n: "Moins de téléphone", ico: "lock", line: "te voir moins souvent sur ton téléphone", re: /t[ée]l[ée]phone|[ée]cran|r[ée]seau|scroll|tiktok|insta|jeu/i,
    q: ["Pas de téléphone à table", "Pose-le dans une autre pièce 1 heure", "Pas d'écran la dernière demi-heure du soir", "Coupe les notifications d'une appli", "Ne le sors pas pendant une conversation", "Remplace 15 minutes d'écran par un moment à deux", "Une soirée entière sans réseaux"] },
  ponctuel: { n: "Être à l'heure", ico: "timer", line: "pouvoir compter sur toi à l'heure dite", re: /heure|retard|ponctu|attendre|promesse|parole/i,
    q: ["Arrive 5 minutes en avance", "Préviens dès que tu sens un retard", "Prépare tes affaires la veille", "Tiens une petite promesse aujourd'hui", "Mets une alarme de départ", "Confirme un rendez-vous à l'avance", "Dis non à ce que tu ne pourras pas tenir"] },
  forme: { n: "Prendre soin de toi", ico: "body", line: "te voir prendre soin de toi", re: /sport|sant[ée]|dorm|sommeil|bouge|fatigu|repos|fum|stress/i,
    q: ["Marche 20 minutes dehors", "Couche-toi 30 minutes plus tôt", "Bois un grand verre d'eau à chaque repas", "Fais 10 minutes d'étirements", "Prépare un vrai repas", "Accorde-toi une pause sans rien faire", "Prends le rendez-vous que tu repousses"] },
  projet: { n: "Croire en toi", ico: "rise", line: "te voir avancer sur ce qui compte pour toi", re: /projet|confiance|crois|[ée]tude|travail|r[êe]ve|ose|permis/i,
    q: ["Écris ton objectif en une phrase", "Avance 15 minutes sur ton projet", "Fais la démarche que tu repousses", "Note trois choses que tu sais bien faire", "Parle de ton projet à quelqu'un", "Apprends une chose utile pour ton projet", "Fête un progrès, même petit"] },
  autre: { n: "Autre chose", ico: "compass", line: "te confier un souhait", re: /$^/,
    q: ["Demande ce que ça changerait pour l'autre", "Trouve un premier pas de 5 minutes et fais-le", "Refais ce petit pas, un peu mieux", "Demande si l'autre voit une différence", "Choisis un moment fixe pour t'y tenir", "Fais-le sans attendre de rappel", "Faites le point ensemble, calmement"] },
};
// Le thème deviné dans la phrase écrite librement (rien n'est envoyé ailleurs : tout se passe dans l'appli).
const guessWish = (t) => Object.keys(WISHES).find((k) => WISHES[k].re.test(t)) || "";

// Goûts : loisirs → idées cadeaux [idée, budget] ; budget 0 = offrir du temps, sinon plafond en euros.
const HOBBIES = {
  sport: ["Sport", [["Une séance à deux que tu organises", 0], ["Une belle gourde isotherme", 20], ["Un cours d'essai dans un sport nouveau", 50], ["Des places pour un match", 100]]],
  lecture: ["Lecture", [["Ton livre préféré, avec un mot dedans", 0], ["Un roman choisi par son libraire", 20], ["Trois livres d'une même série", 50], ["Une liseuse", 100]]],
  manga: ["Manga et animé", [["Une soirée animé avec ses épisodes préférés", 0], ["Le premier tome d'une série que tu aimes", 20], ["Une figurine de son personnage préféré", 50], ["Un coffret collector", 100]]],
  musique: ["Musique", [["Une playlist faite pour l'occasion", 0], ["Un vinyle ou un album", 20], ["Une petite enceinte", 50], ["Des places de concert", 100]]],
  cuisine: ["Cuisine", [["Un repas préparé par toi", 0], ["Des épices ou un bon chocolat", 20], ["Un atelier de cuisine", 50], ["Un bel ustensile qui dure", 100]]],
  jeux: ["Jeux", [["Une soirée jeux chez toi", 0], ["Un jeu de cartes à deux", 20], ["Un jeu de société pour le groupe", 50], ["Le jeu vidéo qui lui fait envie", 100]]],
  cine: ["Films et séries", [["Une soirée film avec pop-corn maison", 0], ["Deux places de cinéma", 20], ["Une belle affiche encadrée", 50], ["Un abonnement cinéma", 100]]],
  nature: ["Nature", [["Une balade dans un endroit choisi par toi", 0], ["Une plante facile à vivre", 20], ["Un pique-nique tout prêt", 50], ["Une nuit dans un lieu insolite", 100]]],
  mode: ["Mode", [["Une après-midi à trier et essayer ensemble", 0], ["Des chaussettes ou un bonnet de qualité", 20], ["Un accessoire dans ses couleurs", 50], ["Une belle pièce repérée ensemble", 100]]],
  bienetre: ["Bien-être", [["Une soirée au calme où tu t'occupes de tout", 0], ["Une bougie ou un bon thé", 20], ["Un massage", 50], ["Une journée au spa", 100]]],
  creation: ["Création", [["Un cadeau fait de tes mains", 0], ["Un beau carnet et des feutres", 20], ["Un atelier poterie ou dessin", 50], ["Du matériel de qualité", 100]]],
  voyage: ["Voyage", [["Un itinéraire d'une journée, préparé par toi", 0], ["Un guide de sa prochaine destination", 20], ["Une journée en train dans une ville proche", 50], ["Un week-end surprise", 100]]],
  tech: ["Tech", [["Une heure pour réparer ou ranger son ordi", 0], ["Un support ou un bon câble", 20], ["Un clavier ou une souris confortable", 50], ["Un casque audio", 100]]],
};
const ANY_GIFTS = [["Une lettre écrite à la main", 0], ["Un bon pour un service de ton choix", 0], ["Sa gourmandise préférée", 20], ["Un album photo de vos souvenirs", 50], ["Une activité à vivre à deux", 100]];

// Défis et rendez-vous d'une guilde : [thème, titre, attribut]
const CHALLENGES = [["sport", "Bouger 20 minutes", "FOR"], ["lecture", "Lire 10 pages", "SAV"], ["calme", "Méditer 10 minutes", "MEN"], ["ecran", "Une soirée sans réseaux", "DIS"], ["marche", "Marcher 30 minutes", "ENE"],
  ["sommeil", "Au lit avant 23h", "ENE"], ["focus", "1 h de travail profond", "DIS"], ["gratitude", "Noter 3 bonnes choses", "MEN"], ["entraide", "Rendre service à quelqu'un", "SOC"], ["courage", "Faire une chose qui fait peur", "COU"]];
const MEETUPS = [["sport", "Séance de sport ensemble", "FOR"], ["marche", "Marche en groupe", "ENE"], ["lecture", "Soirée lecture", "SAV"], ["focus", "Session de travail en commun", "DIS"], ["calme", "Méditation à la même heure", "MEN"], ["bilan", "Bilan de la semaine en groupe", "SOC"]];
const EMBLEMS = ["shield", "swords", "flame", "crown", "bolt", "phoenix", "gem", "lotus"];
