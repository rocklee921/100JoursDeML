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
  { id: 4, title: "Les Rêves", place: "La colline aux étoiles", soon: true },
  { id: 5, title: "Le Foyer", place: "La maison du lien", soon: true },
  { id: 6, title: "L'Horizon", place: "Le rivage de l'aube", soon: true },
];
