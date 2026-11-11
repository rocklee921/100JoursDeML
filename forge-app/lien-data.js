// SOUL LEVELING — Le Lien : aventure de couple en chapitres.
// Scènes : story (récit), guess (l'un répond en secret, l'autre devine, puis on inverse),
// vote (chacun choisit en secret, puis révélation), riddle (chacun voit un indice, on répond ensemble),
// real (défi à faire pour de vrai, avec minuteur si sec > 0).
const LIEN_CHAPTERS = [
  { id: 1, title: "La Rencontre", place: "Le village aux lanternes", bg: "lien-bg-1", mood: "dusk",
    scenes: [
      { k: "story", text: "Le soir tombe sur le village. Les lanternes s'allument une à une. C'est ici que votre histoire commence, ou recommence." },
      { k: "guess", q: "Ce qui m'a attiré chez toi en premier", opts: ["Ton sourire", "Ta façon de parler", "Ton calme", "Ton énergie"] },
      { k: "real", title: "Le premier souvenir", text: "Chacun raconte, en une minute, le souvenir le plus précis de votre première rencontre : un détail, une odeur, un mot. L'autre écoute sans corriger.", sec: 120 },
      { k: "vote", q: "Un marchand vous offre une lanterne magique. Elle montre un seul souvenir commun, pour toujours. Lequel choisissez-vous ?", opts: [
        ["Notre premier rendez-vous", "La lanterne s'allume sur vos débuts. On oublie vite que tout a commencé par un pari."],
        ["Notre plus grand fou rire", "La lanterne s'allume sur un fou rire. Rire ensemble est un ciment plus solide qu'il n'en a l'air."],
        ["Un moment difficile traversé à deux", "La lanterne s'allume sur une épreuve. Les couples qui se souviennent de ce qu'ils ont surmonté se sentent plus forts."]] },
      { k: "riddle", a: "La fontaine murmure : « Il se garde et il se donne, mais il ne se vend pas. »", b: "La fontaine murmure : « Il a cinq lettres et finit par un R. »", opts: ["Temps", "Cœur", "Secret", "Parole"], answer: 1,
        win: "La fontaine s'illumine. Le passage s'ouvre." },
      { k: "real", title: "La qualité cachée", text: "Chacun dit à l'autre une qualité qu'il a découverte chez lui ou chez elle ce mois-ci. Une vraie, précise, pas « t'es gentil ».", sec: 0 },
    ] },
  { id: 2, title: "La Confiance", place: "Le pont de la forêt", bg: "lien-bg-2", mood: "day",
    scenes: [
      { k: "story", text: "Un pont de corde au-dessus du vide. Il ne tient que si vous avancez au même rythme." },
      { k: "real", title: "Le guide aveugle", text: "L'un ferme les yeux. L'autre le guide dans la pièce uniquement à la voix, sans le toucher. Au bout d'une minute, on échange les rôles.", sec: 120 },
      { k: "guess", q: "Quand je suis stressé ou stressée, ce qui m'aide le plus", opts: ["Qu'on m'écoute, sans conseil", "Un câlin", "Qu'on m'aide concrètement", "Un peu de solitude"] },
      { k: "vote", q: "Une planche du pont craque sous vos pieds. Que faites-vous ?", opts: [
        ["On avance ensemble en se tenant la main", "Vous avancez pas à pas. Le pont tremble, mais vous ne lâchez rien."],
        ["On fait demi-tour pour chercher un autre chemin", "Vous prenez le temps de chercher. Savoir renoncer ensemble, c'est aussi de la confiance."],
        ["Le plus léger passe d'abord et rassure l'autre", "L'un ouvre la voie, l'autre suit sa voix. Chacun son rôle, la même direction."]] },
      { k: "riddle", a: "Le gardien du pont dit : « Je suis plus fort quand on me partage. »", b: "Le gardien du pont dit : « Je me perds en un instant et je me reconstruis en des années. »", opts: ["Pouvoir", "Argent", "Confiance", "Silence"], answer: 2,
        win: "Le gardien s'écarte. Le pont se stabilise sous vos pas." },
      { k: "real", title: "La petite peur", text: "Chacun partage une petite peur que l'autre ne connaît pas encore. L'autre répond seulement : « Merci de me le dire. » Rien d'autre.", sec: 0 },
    ] },
  { id: 3, title: "La Tempête", place: "La falaise du phare", bg: "lien-bg-3", mood: "storm",
    scenes: [
      { k: "story", text: "L'orage gronde au-dessus du phare. Toutes les histoires traversent des tempêtes. Ce qui compte, c'est la façon de se parler quand il pleut." },
      { k: "guess", q: "Pendant une dispute, ce que j'aimerais que tu fasses", opts: ["Que tu restes calme", "Que tu me laisses finir", "Qu'on fasse une pause", "Que tu reconnaisses ce que je ressens"] },
      { k: "vote", q: "La tempête vous sépare. Chacun aperçoit un abri différent. Que faites-vous ?", opts: [
        ["On se crie un point de rendez-vous et on s'y retrouve", "Vous vous retrouvez trempés mais sereins. Un plan simple vaut mieux qu'une panique à deux."],
        ["Chacun s'abrite et on attend la fin de l'orage", "Chacun reprend son souffle de son côté. Parfois, une pause évite des mots qu'on regretterait."],
        ["On brave la pluie pour se rejoindre tout de suite", "Vous courez l'un vers l'autre sous l'averse. L'élan est beau, gardez-le aussi pour les jours calmes."]] },
      { k: "real", title: "La règle des deux minutes", text: "Chacun parle deux minutes d'un petit agacement, sans être interrompu. Ensuite, l'autre le reformule en une seule phrase, sans se défendre.", sec: 240 },
      { k: "riddle", a: "Le phare clignote : « On me donne après une dispute. »", b: "Le phare clignote : « Je ne coûte rien, mais je demande du courage. »", opts: ["Un cadeau", "Le pardon", "Le silence", "Un conseil"], answer: 1,
        win: "Le phare se rallume. La mer se calme." },
      { k: "vote", pact: true, q: "Le phare vous offre une règle à graver pour vos prochaines tempêtes. Laquelle ?", opts: [
        ["Jamais d'insulte, même en colère", "Votre pacte est gravé : jamais d'insulte. Les mots durs laissent des marques plus longues que la dispute."],
        ["Pas de dispute importante après 23 h", "Votre pacte est gravé : pas de grande discussion la nuit. La fatigue grossit tout."],
        ["On se dit « je t'aime » même fâchés", "Votre pacte est gravé : on reste un « nous », même en désaccord."]] },
    ] },
  { id: 4, title: "Les Rêves", place: "La colline aux étoiles", bg: "lien-bg-4", mood: "night",
    scenes: [
      { k: "story", text: "Sur la colline, le ciel est si clair qu'on pourrait y écrire. Ici, on parle de demain." },
      { k: "guess", q: "Dans cinq ans, ce dont je serais le plus fier ou la plus fière", opts: ["Un projet professionnel accompli", "Notre couple, plus fort qu'aujourd'hui", "Une santé et un corps en forme", "Avoir voyagé, vécu des aventures"] },
      { k: "real", title: "Le ciel des envies", text: "Chacun cite trois choses qu'il aimerait vivre avec l'autre avant la fin de l'année. Choisissez-en une ensemble et donnez-lui une date.", sec: 180 },
      { k: "vote", q: "Une étoile filante traverse le ciel. Un seul vœu pour vous deux :", opts: [
        ["Un voyage ensemble", "Le vœu est fait. Un voyage se prépare à deux : choisissez la destination cette semaine."],
        ["Un projet à construire à deux", "Le vœu est fait. Un projet commun donne un cap aux jours ordinaires."],
        ["Plus de temps rien que pour nous", "Le vœu est fait. Le temps ne se trouve pas, il se réserve : bloquez une soirée."]] },
      { k: "riddle", a: "La constellation dit : « Sans moi, un rêve reste un rêve. »", b: "La constellation dit : « J'ai une date, sinon je n'existe pas. »", opts: ["Un souhait", "Un objectif", "Un souvenir", "Une promesse"], answer: 1,
        win: "Les étoiles s'alignent. Un rêve avec une date devient un objectif." },
      { k: "real", title: "Le soutien", text: "Chacun dit à l'autre : « Pour ton rêve, je peux t'aider en… » et propose une action concrète pour cette semaine.", sec: 0 },
    ] },
  { id: 5, title: "Le Foyer", place: "La maison du lien", bg: "lien-bg-5", mood: "dusk",
    scenes: [
      { k: "story", text: "Une maison chaude, une table, deux chaises. Ce sont les petits gestes du quotidien qui construisent un foyer." },
      { k: "guess", q: "Le petit geste du quotidien qui me touche le plus", opts: ["Un message dans la journée", "Un café ou un plat préparé pour moi", "Un compliment sincère", "Que les tâches soient partagées sans que je demande"] },
      { k: "vote", q: "Ce soir, une soirée rien que pour vous. Laquelle choisissez-vous ?", opts: [
        ["Cuisiner ensemble", "Vous cuisinez à quatre mains. Le résultat compte moins que les rires en chemin."],
        ["Un film sous une couverture", "Lumières éteintes, téléphones loin. Être ensemble sans rien faire, c'est déjà beaucoup."],
        ["Une balade et une longue discussion", "Vous marchez sans but. Les meilleures conversations naissent en marchant côte à côte."]] },
      { k: "real", title: "La tâche échangée", text: "Choisissez chacun une tâche que l'autre fait d'habitude. Cette semaine, vous les échangez. Dites-le à voix haute pour vous engager.", sec: 0 },
      { k: "riddle", a: "La porte demande : « Plus on me partage, plus je pèse léger. »", b: "La porte demande : « Je finis par la lettre L. »", opts: ["L'argent", "Le travail", "Le silence", "Le bonheur"], answer: 1,
        win: "La porte s'ouvre. À deux, le travail de la maison pèse moitié moins." },
      { k: "vote", pact: true, q: "La maison vous propose un rituel à garder chaque semaine :", opts: [
        ["Un repas sans téléphone", "Votre rituel est gravé : un repas par semaine sans écran, les yeux dans les yeux."],
        ["Un moment pour parler de la semaine", "Votre rituel est gravé : un point chaque semaine, ce qui a été dur, ce qui a été beau."],
        ["Une petite surprise pour l'autre", "Votre rituel est gravé : une surprise par semaine, même minuscule."]] },
    ] },
  { id: 6, title: "L'Horizon", place: "Le rivage de l'aube", bg: "lien-bg-6", mood: "day",
    scenes: [
      { k: "story", text: "Le soleil se lève sur la mer. Vous avez traversé tout le royaume. Ce dernier chapitre ne se termine pas ici : il continue chez vous." },
      { k: "guess", q: "Ce que j'aime le plus dans notre couple", opts: ["Notre complicité", "On se soutient", "On rit beaucoup", "On grandit ensemble"] },
      { k: "real", title: "La lettre de l'aube", text: "Chacun écrit trois phrases à l'autre : un merci, un souvenir, une promesse. Lisez-les à voix haute, face à face.", sec: 300 },
      { k: "vote", q: "Sur le sable, vous pouvez graver un seul mot pour votre avenir :", opts: [
        ["Ensemble", "Le mot « Ensemble » brille sur le sable. La marée ne l'efface pas."],
        ["Aventure", "Le mot « Aventure » brille sur le sable. La suite reste à écrire, à deux."],
        ["Confiance", "Le mot « Confiance » brille sur le sable. C'est la fondation de tout le reste."]] },
      { k: "riddle", a: "La mer chuchote : « On ne me voit pas, mais tout le royaume tient grâce à moi. »", b: "La mer chuchote : « Je porte le nom de votre aventure. »", opts: ["Le vent", "Le lien", "Le temps", "Le hasard"], answer: 1,
        win: "Le soleil est levé. Le lien, c'est vous." },
      { k: "real", title: "Le défi des sept jours", text: "Choisissez un geste à faire chaque jour pendant sept jours, l'un pour l'autre. Dites-le à voix haute, puis serrez-vous la main comme pour un vrai pacte.", sec: 0 },
    ] },
];
