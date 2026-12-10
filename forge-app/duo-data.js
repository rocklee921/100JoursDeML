// Mode Connexion : l'un répond pour lui-même, l'autre devine sa réponse. [question posée à celui qui répond, 4 réponses possibles courtes]
const DUO_QUESTIONS = [
  // Goûts
  ["Ton moment préféré de la journée ?", ["Le matin au calme", "Le déjeuner", "La fin d'après-midi", "Le soir"]],
  ["Ton petit-déjeuner idéal ?", ["Salé et copieux", "Sucré et gourmand", "Juste une boisson chaude", "Rien, je n'ai pas faim le matin"]],
  ["Pour une soirée parfaite à deux, tu choisis quoi ?", ["Un bon repas à la maison", "Un film sous un plaid", "Une balade de nuit", "Un jeu de société"]],
  ["Quel type de vacances te ressource le plus ?", ["La mer et le soleil", "La montagne et la marche", "Une grande ville à explorer", "Rester à la maison, tranquille"]],
  ["Le plat qui te réconforte toujours ?", ["Un plat de pâtes", "Une soupe bien chaude", "Un plat de mon enfance", "Un dessert au chocolat"]],
  ["Quelle saison te ressemble le plus ?", ["Le printemps", "L'été", "L'automne", "L'hiver"]],
  ["Si tu avais une heure de libre, là, tout de suite ?", ["Je dors", "Je bouge ou je fais du sport", "Je lis ou je regarde quelque chose", "J'appelle quelqu'un que j'aime"]],
  ["Quelle musique te met de bonne humeur ?", ["Des chansons que je connais par cœur", "Quelque chose de calme", "Un rythme qui donne envie de danser", "Je préfère le silence"]],
  ["Ton cadeau idéal ?", ["Un objet utile", "Une surprise faite main", "Une expérience à vivre ensemble", "Un mot écrit avec le cœur"]],
  ["Le matin, tu es plutôt comment ?", ["En forme dès le réveil", "Il me faut du temps et du calme", "De mauvaise humeur, je l'avoue", "Ça dépend de ma nuit"]],

  // Quotidien
  ["La tâche ménagère que tu supportes le moins ?", ["La vaisselle", "Le linge", "Le ménage des sols", "Les courses"]],
  ["Quand tu rentres après une longue journée, tu as besoin de quoi ?", ["Un moment de calme pour moi", "Raconter ma journée", "Un câlin sans parler", "Manger tout de suite"]],
  ["Ton rapport au rangement ?", ["Chaque chose à sa place", "Un désordre organisé", "Je range par grandes vagues", "Je ne vois pas le désordre"]],
  ["Face à une dépense imprévue, ta première réaction ?", ["Je m'inquiète", "Je cherche une solution tout de suite", "Je me dis que ça va s'arranger", "J'ai besoin d'en parler"]],
  ["Pour organiser un week-end, tu es plutôt comment ?", ["Je planifie tout à l'avance", "Je prévois les grandes lignes", "J'improvise sur place", "Je préfère qu'on décide pour moi"]],
  ["Le soir, ton téléphone est où ?", ["Dans ma main jusqu'au coucher", "Pas loin, mais je le regarde peu", "Posé dans une autre pièce", "Ça dépend des jours"]],
  ["Ce qui te fait le plus de bien dans une semaine chargée ?", ["Une bonne nuit de sommeil", "Un moment dehors", "Un repas partagé", "Une soirée sans rien de prévu"]],
  ["À un rendez-vous, tu arrives comment ?", ["En avance", "Pile à l'heure", "Avec quelques minutes de retard", "En retard, c'est plus fort que moi"]],

  // Souvenirs
  ["Ton meilleur souvenir d'enfance ressemble à quoi ?", ["Des vacances en famille", "Des jeux avec des amis", "Un moment avec un grand-parent", "Une fête ou un anniversaire"]],
  ["Enfant, tu étais plutôt comment ?", ["Calme, dans mon coin", "Une vraie pile électrique", "Toujours dans la lune", "Toujours plein de questions"]],
  ["De nos débuts, quel souvenir gardes-tu le plus fort ?", ["Notre première rencontre", "Nos premières longues discussions", "Notre première sortie à deux", "Le jour où j'ai su que c'était toi"]],
  ["Qu'est-ce qui te donne le plus de fierté dans notre couple ?", ["Ce qu'on a traversé ensemble", "Notre façon de rire ensemble", "Les projets qu'on a menés", "Notre façon de nous soutenir"]],
  ["Quel genre de souvenir à deux aimerais-tu revivre ?", ["Un paysage qui m'a coupé le souffle", "Un repas inoubliable", "Un fou rire", "Un moment de calme parfait"]],
  ["À l'école, quelle matière préférais-tu ?", ["Les lettres et les langues", "Les sciences et les maths", "Le sport", "Les arts et la musique"]],

  // Valeurs
  ["La qualité que tu admires le plus chez quelqu'un ?", ["L'honnêteté", "La générosité", "Le courage", "L'humour"]],
  ["Pour toi, réussir sa vie, c'est surtout quoi ?", ["Une famille unie", "Un travail qui a du sens", "La liberté de choisir", "La paix intérieure"]],
  ["L'argent, pour toi, c'est avant tout quoi ?", ["Une sécurité", "Une liberté", "Un moyen de faire plaisir", "Une source de souci"]],
  ["Ce que tu pardonnes le plus difficilement ?", ["Le mensonge", "Le manque de respect", "L'indifférence", "Une promesse non tenue"]],
  ["Ce qui compte le plus pour toi dans une amitié ?", ["La loyauté", "Rire ensemble", "Pouvoir tout se dire", "Être là dans les moments durs"]],
  ["Quand tu dois prendre une grande décision, tu fais comment ?", ["Je suis mon intuition", "Je pèse le pour et le contre", "Je demande conseil", "Je laisse passer du temps"]],

  // Rêves
  ["Si l'argent n'était pas un sujet, tu ferais quoi ?", ["Je voyagerais longtemps", "Je lancerais mon propre projet", "J'aiderais ma famille et les autres", "Je vivrais plus lentement"]],
  ["Où te vois-tu vivre dans dix ans ?", ["Dans une grande ville", "À la campagne", "Près de la mer", "À l'étranger"]],
  ["Quel rêve aimerais-tu réaliser avant tout ?", ["Un grand voyage", "Une maison à nous", "Un métier qui me passionne", "Créer quelque chose de mes mains"]],
  ["Qu'aimerais-tu apprendre un jour ?", ["Une nouvelle langue", "Un instrument de musique", "Un sport ou une discipline", "Un savoir-faire manuel"]],
  ["Notre logement idéal, pour toi ?", ["Un appartement en centre-ville", "Une maison avec un jardin", "Un petit lieu simple et chaleureux", "Peu importe, tant qu'on y est bien"]],
  ["Quel projet à deux te fait le plus envie ?", ["Un beau voyage", "Un lieu de vie à notre image", "Un projet professionnel commun", "Fonder ou agrandir une famille"]],

  // Famille
  ["Dans ta famille, tu te sens le plus proche de qui ?", ["Un de mes parents", "Un frère ou une sœur", "Un grand-parent", "Quelqu'un d'autre"]],
  ["Ce que tu veux garder de l'éducation que tu as reçue ?", ["Le respect des autres", "Le goût de l'effort", "La chaleur et l'affection", "Le sens du partage"]],
  ["Les repas de famille, pour toi, c'est comment ?", ["Un vrai plaisir", "Bien, mais à petite dose", "Un peu fatigant", "Ça dépend de qui est là"]],
  ["À quelle fréquence aimerais-tu voir nos familles ?", ["Chaque semaine", "Une ou deux fois par mois", "Pour les grandes occasions", "Quand l'envie vient, sans règle"]],
  ["Quelle tradition aimerais-tu qu'on crée à nous deux ?", ["Un repas spécial chaque semaine", "Un voyage chaque année", "Une soirée jeux ou film régulière", "Un bilan de l'année, ensemble"]],
  ["Si on a des enfants un jour, que veux-tu leur transmettre d'abord ?", ["La confiance en soi", "La bonté", "La curiosité", "Le courage"]],

  // Émotions
  ["Quand tu es triste, tu as besoin de quoi ?", ["Qu'on m'écoute", "Qu'on me serre dans les bras", "D'un moment de solitude", "Qu'on me change les idées"]],
  ["Quelle émotion as-tu le plus de mal à montrer ?", ["La tristesse", "La colère", "La peur", "La tendresse"]],
  ["Qu'est-ce qui te fait rire à coup sûr ?", ["Les situations absurdes", "Les jeux de mots", "Les imitations", "Nos blagues rien qu'à nous"]],
  ["Qu'est-ce qui te touche le plus facilement ?", ["Un geste gentil inattendu", "Un film ou une musique", "Un souvenir qui remonte", "Voir quelqu'un heureux"]],
  ["Ta plus grande peur, c'est plutôt quoi ?", ["Perdre ceux que j'aime", "Échouer", "La solitude", "Passer à côté de ma vie"]],
  ["Quand la joie déborde, tu fais quoi ?", ["Je le dis à tout le monde", "Je souris en silence", "Je chante ou je danse", "J'ai envie de fêter ça à table"]],

  // Stress et disputes
  ["Quand le stress monte, comment réagis-tu ?", ["Je me renferme", "Je parle beaucoup", "Je m'agite et je fais mille choses", "Je deviens irritable"]],
  ["Ce qui t'apaise le plus vite ?", ["Marcher ou bouger", "Respirer et rester au calme", "Parler à quelqu'un", "Dormir un peu"]],
  ["Pendant une dispute, tu as tendance à faire quoi ?", ["Hausser le ton", "Me taire", "Vouloir tout régler tout de suite", "Quitter la pièce pour souffler"]],
  ["Après une dispute, de quoi as-tu besoin ?", ["De temps pour me calmer", "D'en reparler vite", "D'un geste tendre", "D'entendre des excuses"]],
  ["Quand tu as un souci, tu préfères que l'autre fasse quoi ?", ["M'écoute sans donner de conseil", "Me propose des solutions", "Me rassure", "Me fasse penser à autre chose"]],
  ["Qu'est-ce qui te stresse le plus au quotidien ?", ["Le travail", "L'argent", "Le manque de temps", "Les conflits"]],

  // Aimer et se sentir aimé
  ["Qu'est-ce qui te fait le plus sentir que je t'aime ?", ["Des mots doux", "Du temps rien que pour nous", "Des gestes d'affection", "Des petites attentions"]],
  ["Et toi, comment montres-tu le plus ton amour ?", ["Par des mots", "Par des services rendus", "Par des cadeaux", "Par ma présence"]],
  ["Le compliment qui te fait le plus plaisir ?", ["Sur ce que je fais bien", "Sur mon apparence", "Sur ma façon d'être", "Sur mes idées"]],
  ["Ce qui te manque le plus quand on est loin, toi et moi ?", ["Ta voix", "Tes bras", "Nos discussions", "Nos petites habitudes"]],
  ["Pour toi, la confiance se construit surtout comment ?", ["En tenant ses promesses", "En se disant tout", "En étant là quand ça compte", "Avec le temps"]],
  ["Ce que tu aimerais qu'on fasse plus souvent ensemble ?", ["Sortir", "Parler vraiment", "Rire", "Ne rien faire, juste être là"]]
];

// Mode Dilemme : chacun choisit en secret, puis on compare. [situation de couple, option A, option B, question à se poser ensemble après]
const DUO_DILEMMAS = [
  // Argent
  ["Vous avez un week-end libre et un budget serré.", "On part quand même, quitte à se serrer la ceinture après", "On reste et on met l'argent de côté pour un vrai voyage", "Qu'est-ce qui compte le plus pour chacun : le moment présent ou le projet ?"],
  ["Une rentrée d'argent inattendue arrive ce mois-ci.", "On la met entièrement de côté", "On s'offre tout de suite quelque chose qui nous fait plaisir", "Qu'est-ce que l'argent doit d'abord vous apporter : de la sécurité ou des souvenirs ?"],
  ["L'un de vous gagne nettement plus que l'autre.", "On partage les dépenses communes moitié-moitié", "Chacun contribue selon ses revenus", "Qu'est-ce qui vous semble juste, et pourquoi ?"],
  ["L'un de vous veut se faire plaisir avec un achat important.", "Chacun est libre de ses achats avec son propre argent", "Au-delà d'un certain montant, on en parle avant", "À partir de quel montant aimeriez-vous en parler ensemble ?"],

  // Temps
  ["Vous avez une soirée libre : l'un a envie de sortir, l'autre de rester à la maison.", "On sort ensemble, quitte à rentrer tôt", "On reste ensemble, et on sortira une autre fois", "Comment décidez-vous quand vos envies ne tombent pas le même soir ?"],
  ["L'un de vous a besoin d'une journée en solitaire ce week-end.", "On lui laisse cette journée sans discuter, c'est un vrai besoin", "On en parle d'abord, pour que personne ne se sente à l'écart", "Comment dire son besoin de solitude sans que ce soit vécu comme un rejet ?"],
  ["Vous avez une semaine de vacances et des envies différentes.", "On coupe en deux : quelques jours pour l'envie de chacun", "Cette année l'un choisit, l'année prochaine ce sera l'autre", "De quoi chacun a-t-il le plus besoin en vacances : bouger ou se reposer ?"],

  // Familles
  ["Vos deux familles vous invitent le même jour pour une fête.", "On se sépare ce jour-là : chacun va dans sa famille", "On choisit une famille cette fois, l'autre la fois suivante", "Qu'est-ce qui serait le plus difficile à vivre pour chacun dans ce choix ?"],
  ["Un parent de l'un de vous donne souvent son avis sur votre vie de couple.", "On laisse dire, pour garder la paix", "On pose une limite claire, avec douceur", "Qui devrait en parler à ce parent, et avec quels mots ?"],
  ["Un proche de la famille demande à être hébergé chez vous pendant un mois.", "On accueille, la famille passe avant le confort", "On aide autrement, pour protéger notre espace à deux", "Jusqu'où va votre porte ouverte, et où commence votre besoin d'être seuls à deux ?"],

  // Amis
  ["L'un de vous n'apprécie pas beaucoup un ami proche de l'autre.", "On fait l'effort de le voir ensemble de temps en temps", "Chacun voit ses amis de son côté, sans obligation", "Est-ce important pour vous d'aimer les amis de l'autre ?"],
  ["Des amis proposent une sortie le soir que vous aviez réservé pour vous deux.", "On garde notre soirée, les amis comprendront", "On y va, et on trouve un autre soir pour nous", "Quelle place voulez-vous donner à vos moments à deux dans la semaine ?"],
  ["L'un de vous traverse une période difficile et se confie surtout à un ami.", "C'est sain d'avoir aussi du soutien en dehors du couple", "Les choses importantes, on aimerait les entendre en premier", "Qu'attendez-vous l'un de l'autre quand ça ne va pas ?"],

  // Tâches
  ["L'un de vous a le sentiment d'en faire plus que l'autre à la maison.", "On liste toutes les tâches et on les répartit noir sur blanc", "On reste souples, mais on se le dit dès que ça pèse", "Quelle tâche chacun aimerait-il ne plus jamais avoir à faire ?"],
  ["L'un fait une tâche, mais pas comme l'autre l'aurait faite.", "La personne qui s'en charge choisit sa manière, on n'y touche pas", "On se met d'accord sur une façon de faire commune", "Sur quoi pouvez-vous lâcher prise, et sur quoi est-ce vraiment important pour vous ?"],

  // Projets
  ["L'un de vous reçoit une belle offre de travail dans une autre ville.", "On déménage, c'est une chance à saisir ensemble", "On reste, notre vie ici compte plus que ce poste", "Qu'est-ce que chacun accepterait de quitter, et qu'est-ce qui n'est pas négociable ?"],
  ["L'un de vous rêve de changer de métier, avec une baisse de revenus pendant un temps.", "On se lance maintenant, et on adapte notre budget", "On attend d'avoir une épargne solide avant de sauter le pas", "De quoi chacun aurait-il besoin pour se sentir en sécurité dans ce changement ?"],
  ["Vous rêvez d'un logement à vous, mais cela demande de gros efforts pendant des années.", "On s'y met dès que possible, quitte à se priver", "On prend notre temps et on profite de la vie maintenant", "Que représente un chez-vous pour chacun ?"],

  // Disputes
  ["Une dispute éclate tard le soir et la fatigue est là.", "On règle ça avant de dormir, même si c'est long", "On fait une pause et on en reparle demain, à tête reposée", "Qu'est-ce qui aide vraiment chacun de vous à se calmer ?"],
  ["Après une dispute, personne ne veut faire le premier pas.", "La personne qui a le plus blessé l'autre revient en premier", "Dès que l'un de nous se sent prêt, il revient, peu importe qui a tort", "Que représente pour vous le fait de faire le premier pas ?"],
  ["L'un de vous a dit une phrase blessante sous le coup de la colère.", "On passe à autre chose, les mots ont dépassé la pensée", "On prend le temps d'en reparler, même une fois la colère retombée", "Quels mots voulez-vous vous interdire, même en pleine dispute ?"],
  ["Un sujet revient sans cesse dans vos disputes sans jamais se régler.", "On accepte de ne pas être d'accord et on le laisse de côté", "On s'assoit une bonne fois pour trouver un vrai accord", "Ce sujet cache-t-il un besoin plus profond chez l'un de vous ?"],

  // Enfants plus tard
  ["Vous imaginez qu'un enfant puisse arriver dans votre vie, plus tard.", "D'abord nos projets à deux, l'enfant viendra ensuite", "Il n'y a pas de moment parfait, on n'attend pas que tout soit prêt", "Qu'aimeriez-vous avoir vécu ou construit ensemble avant ?"],
  ["Si vous avez un enfant un jour, il faudra s'organiser les premières années.", "L'un de nous réduit son travail pour être très présent", "On garde nos deux activités et on se fait aider", "Quelle présence chacun imagine-t-il auprès d'un enfant ?"],
  ["Si vous avez un enfant un jour, vous ne serez pas toujours d'accord sur les règles.", "On se met d'accord en privé et on parle d'une seule voix", "Chacun garde son style, l'enfant apprendra des deux", "Quelle règle de votre enfance voulez-vous garder, et laquelle voulez-vous laisser ?"],

  // Travail
  ["L'un de vous rentre souvent tard à cause d'une période chargée au travail.", "On l'accepte, c'est temporaire et c'est pour nous deux", "On fixe au moins deux soirs protégés par semaine", "À partir de quand une période chargée devient-elle une habitude ?"],
  ["L'un de vous ramène souvent ses soucis de travail à la maison.", "On en parle librement, la maison sert aussi à ça", "On se donne un temps limité pour en parler, puis on coupe", "Comment aider l'autre sans porter ce poids à son tour ?"],

  // Téléphone
  ["Pendant le dîner, un téléphone vibre plusieurs fois.", "On regarde, ça peut être important", "Les téléphones restent loin de la table, on verra après", "Quels moments de la journée voulez-vous garder sans écran ?"],
  ["L'un de vous aimerait que vous partagiez les codes de vos téléphones.", "On les partage, on n'a rien à se cacher", "Chacun garde son jardin secret, la confiance n'a pas besoin de preuve", "Pour vous, où s'arrête la transparence et où commence la vie privée ?"],
  ["L'un de vous aime publier des photos de votre couple, l'autre moins.", "On publie seulement ce que nous validons tous les deux", "Chacun gère ses publications comme il le souhaite", "Que voulez-vous garder rien que pour vous deux ?"]
];

// Missions de couple à faire dans la semaine. [titre court, consigne concrète]
const DUO_MISSIONS = [
  ["Vingt minutes sans écran", "Ce soir, posez vos téléphones dans une autre pièce et parlez de votre semaine."],
  ["Trois mercis", "Chaque soir pendant trois jours, dites-vous chacun un merci précis pour quelque chose que l'autre a fait dans la journée."],
  ["La balade sans but", "Sortez marcher trente minutes à deux, sans destination et sans téléphone à la main. Laissez la conversation aller où elle veut."],
  ["Cuisiner à quatre mains", "Choisissez une recette que vous n'avez jamais faite et préparez-la ensemble, du début à la fin."],
  ["Le mot caché", "Écrivez chacun un petit mot gentil et cachez-le là où l'autre le trouvera dans la semaine."],
  ["Cinq minutes d'écoute", "Chacun parle cinq minutes d'un sujet qui lui tient à cœur. L'autre écoute sans couper, puis résume ce qu'il a compris."],
  ["L'album des souvenirs", "Regardez ensemble vos anciennes photos et racontez chacun le souvenir que vous préférez."],
  ["Les rêves de l'année", "Écrivez chacun trois choses que vous aimeriez vivre à deux cette année, puis comparez vos listes."],
  ["Le service surprise", "Faites chacun, sans prévenir, une tâche que l'autre fait d'habitude. Ne dites rien, laissez-lui le plaisir de le découvrir."],
  ["Le compliment du matin", "Pendant trois matins, commencez la journée par un compliment sincère à l'autre, avant de partir."],
  ["Le point budget", "Prenez vingt minutes pour regarder ensemble vos dépenses du mois et choisir un objectif d'épargne commun, même petit."],
  ["Le goût de l'enfance", "Préparez chacun un plat ou un goûter de votre enfance et racontez le souvenir qui va avec."],
  ["La soirée jeu", "Sortez un jeu de société ou un jeu de cartes et jouez une heure ensemble, sans écran allumé autour de vous."],
  ["La question du soir", "Chaque soir pendant trois jours, demandez-vous : quel a été ton meilleur moment aujourd'hui, et le plus difficile ?"],
  ["Le ciel à deux", "Trouvez un endroit pour regarder ensemble le soleil se lever ou se coucher, au moins une fois cette semaine."],
  ["La lettre à dans un an", "Écrivez ensemble une courte lettre à votre couple dans un an. Rangez-la et notez la date pour la relire."],
  ["Apprendre de l'autre", "Chacun apprend à l'autre une chose qu'il sait faire : une recette, un geste, un jeu, quelques mots d'une langue."],
  ["Le bilan en douceur", "Dites-vous chacun une chose qui vous a fait du bien cette semaine dans votre couple, et une chose à améliorer ensemble."],
  ["Un geste pour un proche", "Choisissez ensemble une personne de votre entourage et faites-lui plaisir : un appel, une visite, un petit plat."],
  ["Le rendez-vous fixé", "Réservez une heure la semaine prochaine, rien que pour vous deux, et notez-la comme un vrai rendez-vous."]
];

// Mode Synchronisation : sans se parler, les deux choisissent la même réponse. [thème, 4 réponses]
const DUO_SYNC = [
  ["Un dessert", ["Tiramisu", "Fondant au chocolat", "Tarte aux fruits", "Glace"]],
  ["Une saison", ["Printemps", "Été", "Automne", "Hiver"]],
  ["Un animal", ["Chat", "Chien", "Loup", "Dauphin"]],
  ["Une couleur", ["Bleu", "Noir", "Rouge", "Vert"]],
  ["Un voyage", ["Japon", "Italie", "Maroc", "Islande"]],
  ["Un moment de la journée", ["Lever du soleil", "Midi", "Coucher du soleil", "Minuit"]],
  ["Un super-pouvoir", ["Voler", "Lire les pensées", "Se téléporter", "Arrêter le temps"]],
  ["Une boisson chaude", ["Café", "Thé", "Chocolat chaud", "Infusion"]],
  ["Un endroit pour se détendre", ["La plage", "La montagne", "Un spa", "Le canapé"]],
  ["Un plat à partager", ["Pizza", "Sushis", "Couscous", "Raclette"]],
  ["Une soirée", ["Restaurant", "Cinéma", "Concert", "Soirée à la maison"]],
  ["Un sport à deux", ["Vélo", "Randonnée", "Natation", "Danse"]],
  ["Un élément", ["Feu", "Eau", "Terre", "Air"]],
  ["Un fruit", ["Fraise", "Mangue", "Pomme", "Pastèque"]],
  ["Une ville", ["Paris", "New York", "Tokyo", "Marrakech"]],
  ["Un cadeau", ["Un voyage surprise", "Une lettre écrite à la main", "Un bijou", "Une expérience à vivre"]],
  ["Un film à revoir", ["Une comédie", "Un film d'action", "Un dessin animé", "Un film d'amour"]],
  ["Un week-end idéal", ["Grasse matinée", "Sortie en pleine nature", "Visite d'une ville", "Voir des amis"]],
  ["Une fleur", ["Rose", "Tournesol", "Tulipe", "Lavande"]],
  ["Un instrument", ["Piano", "Guitare", "Violon", "Batterie"]],
  ["Une odeur", ["Pain chaud", "Pluie", "Café", "Mer"]],
  ["Un jeu", ["Cartes", "Jeu vidéo", "Jeu de société", "Échecs"]],
  ["Un petit-déjeuner", ["Croissants", "Pancakes", "Œufs et pain", "Fruits"]],
  ["Une maison de rêve", ["Au bord de la mer", "À la montagne", "En pleine ville", "À la campagne"]],
  ["Un mot pour vous deux", ["Complices", "Aventuriers", "Rêveurs", "Solides"]],
];
// Mode Souvenirs : chacun raconte, puis vous comparez vos versions.
const DUO_MEMORIES = [
  "Le premier endroit où vous êtes sortis ensemble.",
  "Le premier message ou la première phrase échangée.",
  "Le fou rire dont vous vous souvenez le mieux.",
  "Le plat que vous avez partagé le plus souvent.",
  "Le moment où vous vous êtes sentis vraiment proches.",
  "Un voyage ou une sortie qui ne s'est pas passé comme prévu.",
  "La chanson qui vous fait penser l'un à l'autre.",
  "La première dispute, et comment elle s'est terminée.",
  "Un cadeau qui vous a marqués.",
  "Le jour où l'un a impressionné l'autre.",
  "Une habitude que vous avez prise ensemble.",
  "Le meilleur anniversaire passé à deux.",
  "Un endroit où vous aimeriez retourner ensemble.",
  "Le moment où l'un a soutenu l'autre dans une épreuve.",
  "Votre première photo ensemble.",
  "Un surnom et son origine.",
  "Une soirée simple qui est devenue un beau souvenir.",
  "Le premier projet que vous avez mené à deux.",
  "Une phrase de l'autre que vous n'avez jamais oubliée.",
  "Le jour où vous avez le plus ri de vous-mêmes.",
];
