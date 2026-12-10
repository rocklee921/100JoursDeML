# Soul Leveling : plan stratégique

État au 11 novembre 2026, après le build 22.

## 1. Diagnostic honnête

**Ce qui est déjà fort**
- Une vraie progression qui dure : rangs F à S, boss du jour, coffres, maîtrise des outils, 100 scénarios de Comportement, défi de 100 jours.
- Une identité visuelle à part : manga « Système », héros aux cheveux blancs, un peu plus de 300 illustrations.
- Des outils qu'un simple chat ne remplace pas : réveil natif, widgets, programme de la journée, scanner d'assiette, jeux en ligne.

**Ce qui empêche encore de dire « appli révolutionnaire »**
1. **L'univers est éclaté.** Chaque section a ses idées, mais on navigue dans des listes et des cartes. Il n'y a pas de monde où l'on sent qu'on avance.
2. **Le coaching ne prend pas encore la main.** Le sport a des séries et un repos chronométré, mais on reste dans l'appli. Rien ne guide pas à pas, écran verrouillé, comme un Thermomix.
3. **Les jeux ressemblent à des formulaires.** Les Ombres et Duo fonctionnent, mais sans décor, sans personnages, sans mise en scène.
4. **Le code est massif.** `app.js` fait 2 550 lignes et `extras.js` 1 325. Chaque nouveauté coûte plus cher et casse plus facilement.
5. **On n'a presque rien testé sur un vrai iPhone** : réveil, widgets, scanner, jeu en ligne.

## 2. Principes directeurs

- **Un monde, pas un menu.** L'accueil devient une carte du royaume, et chaque section est un lieu : la Forge (Focus), la Cuisine (Nutrition), le Dojo (Sport), le Temple (Foi), la Bibliothèque, l'Arène, la Taverne des Ombres, le Jardin du Lien (couple).
- **Le héros évolue à l'écran.** Son apparence change avec le rang : tenue, aura, arme. C'est la récompense la plus visible et elle donne envie de payer pour les tenues.
- **L'appli prend la main.** Chaque activité guidée suit le même moteur : étape, minuteur, repos, bouton « Terminé », visible aussi sur l'écran verrouillé.
- **La DA ne bouge pas** : manga encre et trames, couleur légère seulement pour la nourriture et les décors de jeu, pas d'émoji, pas de tiret, pas de texte anglais.

## 3. Les chantiers

### A. Coaching guidé « façon Thermomix » (priorité 1)

Un moteur unique de **Séance** qu'utilisent toutes les sections :
- Une suite d'étapes, chacune avec son illustration, sa consigne courte, sa voix (Florian) et sa durée ou son nombre de répétitions.
- **Repos automatiques** entre séries et exercices, avec le bouton « +20 s » ou « Passer ».
- Une **Live Activity** iOS : l'étape en cours et le chrono restent visibles sur l'écran verrouillé et dans la Dynamic Island, avec des boutons **« Terminé »** et **« Passer le repos »** qui marchent sans ouvrir l'appli (App Intents).
- Le **widget de l'écran d'accueil** devient interactif : cocher une quête, lancer la séance du jour, valider l'étape en cours.
- Vibration et son à la fin de chaque repos, même téléphone verrouillé.

Les sections qui l'utilisent :
- **Sport** : échauffement, séries, repos, retour au calme, avec une illustration par exercice.
- **Cuisine** : les 89 étapes illustrées, avec un minuteur à chaque cuisson (« Laisse dorer 4 min »).
- **Respiration et méditation** : cycles guidés.
- **Routine du matin et du soir** : la suite de micro-étapes du Programme.
- **Look** : routine soin de peau étape par étape.
- **Focus** : blocs de travail et pauses en Pomodoro.

### B. Moteur de jeu 2D et Arène refondue (priorité 2)

- Un **moteur 2D embarqué** (PixiJS, intégré dans l'appli, donc utilisable hors ligne) : décors en couches avec parallaxe, personnages animés (respiration, expressions, gestes), lumière jour et nuit, particules, transitions de scène.
- **Personnages** : une galerie de 12 à 16 personnages manga originaux, chacun avec 4 à 6 expressions sur fond transparent, réutilisés dans tous les jeux.
- **Les Ombres** refait : un vrai village la nuit, les joueurs assis autour d'un feu sous forme de leurs personnages, la nuit qui tombe à l'écran, les éliminations mises en scène, les bulles de dialogue des bots. Les modes bots, même téléphone et en ligne sont conservés.

### C. Échecs : « L'Échiquier du Système » (nouveau)

- Un plateau dessiné, avec des pièces manga sur le thème Lumière contre Ombre.
- Un moteur d'échecs écrit maison avec recherche alpha-bêta. Stockfish est exclu à cause de sa licence GPL, incompatible avec l'App Store.
- **Six adversaires boss**, de E à S, chacun avec son style de jeu, son portrait et ses répliques.
- Un **problème d'échecs par jour** qui compte dans le défi de 100 jours, un classement Elo personnel, des leçons courtes (ouvertures, mats de base).
- Modes : contre un boss, à deux sur le même téléphone, en ligne avec un code de salon (même technique que Les Ombres).

### D. Jeu de couple : « Le Lien » (nouveau, remplace Duo)

Une vraie aventure 2D à deux :
- Deux personnages personnalisables, un pour chaque partenaire, qui voyagent sur une carte en chapitres : la Rencontre, la Confiance, la Tempête, les Rêves, etc.
- Chaque chapitre propose des scènes avec décor, des choix à faire **ensemble** (chacun vote en secret, puis on révèle), des mini-jeux coopératifs (deviner la réponse de l'autre, énigmes à deux, défi dans la vraie vie) et une conséquence sur la jauge du Lien.
- Les questions, dilemmes et missions de Duo s'intègrent dans les chapitres.
- Modes : un téléphone qu'on se passe, ou deux téléphones en ligne.
- Fin de chapitre : une illustration souvenir et un « bilan du couple » à garder.

### E. Univers et design (en parallèle de tout)

- **Carte du royaume** en accueil, où chaque lieu s'illumine quand sa quête du jour est faite.
- **Héros évolutif** : 6 apparences, une par rang, plus des tenues à débloquer.
- Un système de design rangé : couleurs, typographie, boutons, animations d'apparition, sons d'interface cohérents.
- **Récits de saison** : le défi de 100 jours raconté en 10 chapitres manga qui se débloquent tous les 10 jours.

### F. Approfondir les autres sections

- **Quêtes** : enchaînements (combo de 3 quêtes donne un bonus) et quêtes « rares » surprises.
- **Nutrition** : liste de courses automatique depuis les recettes de la semaine, minuteurs de cuisson.
- **Sommeil** : bilan du matin relié au réveil natif.
- **Révisions** : création de cartes à partir d'une photo de cours.
- **Bibliothèque** : fiches de lecture illustrées et citations à collectionner.
- **Coach IA** : il connaît toute la partie (rangs, séances, humeur) et propose la séance du jour. Il dépend du crédit OpenAI, voir plus bas.
- **Partage** : carte de story animée avec le héros et le rang.

### G. Ce qui fera payer (préparation, rien à activer avant Mo Labs)

- **Gratuit** : quêtes, Séance guidée de base, Les Ombres contre bots, 30 premiers scénarios.
- **Premium** : tous les boss d'échecs, Le Lien complet, tenues du héros, coach IA, scanner d'assiette, saisons suivantes.
- Un passe de saison sur les 100 jours, avec une voie gratuite et une voie premium.

### H. Fondations techniques

- Découper `app.js` et `extras.js` en modules par section.
- Des tests automatiques des parcours clés (quêtes, séance, jeux contre bots) à lancer avant chaque build.
- Images en format plus léger pour garder l'appli rapide.

## 4. Ordre des builds

| Build | Contenu |
|---|---|
| 23 | Moteur Séance commun, Sport et Cuisine dessus, Live Activity avec « Terminé » et « Passer le repos » |
| 24 | Widget interactif, Respiration, Routine du matin et du soir, Look et Focus sur le moteur Séance |
| 25 | Moteur 2D, galerie de personnages, Les Ombres avec décor et mise en scène |
| 26 | Échecs : plateau, moteur, 6 boss, deux joueurs sur un téléphone |
| 27 | Échecs : problème du jour, leçons, mode en ligne |
| 28 | Le Lien : chapitres 1 à 3, carte et mini-jeux |
| 29 | Le Lien : chapitres 4 à 6, mode deux téléphones |
| 30 | Carte du royaume en accueil, héros évolutif, système de design |
| 31 | Approfondissement des autres sections, saison de 100 jours en récit |
| 32 | Découpage du code, tests, allègement des images |

## 5. Ce dont j'ai besoin de toi

- **Idées de design avec ChatGPT** : les images passent déjà par le modèle d'images d'OpenAI via ElevenLabs, ça ne change rien. Pour utiliser l'API ChatGPT directement (coach, idées), il faut recharger le crédit OpenAI du projet. C'est toi qui saisis la clé ou le paiement, jamais moi.
- **Xcode** : rester connecté à ton compte Apple pour les envois.
- **Ton iPhone** : tester à chaque build le réveil, les widgets, la Live Activity et les jeux en ligne, et m'envoyer des captures.

## 6. Limites à connaître

- Les personnages générés par image ne sont pas toujours identiques d'une image à l'autre. Je ferai des planches de référence et je trierai, mais une cohérence parfaite demanderait un illustrateur.
- La Live Activity et les boutons interactifs demandent iOS 17 ou plus, et ne se vérifient vraiment que sur un iPhone.
- Les jeux en ligne restent prévus pour des amis. Ils ne sont pas protégés contre la triche.
