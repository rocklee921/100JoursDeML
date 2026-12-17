# Refonte RPG : décisions et limites

## Fait (lot 1 : tout le P0, une partie du P1)
- Accueil : jour, chapitre, héros, XP restante, boss du jour, une action principale, trois priorités avec XP et attribut, reste de la journée, quêtes secondaires repliées.
- Ordre réel : heure choisie, sinon heure reportée, sinon moment de la journée.
- Validation : immédiate, double touche ignorée (600 ms), annulation pendant 6 s, photo facultative et gardée sur le téléphone.
- Boss : un coup n'est annoncé que si une mission prioritaire retire vraiment un point de vie.
- Parcours en quatre parties : Carte, Combat, Programmes, Bilan. Chaque chapitre ouvre ses 20 jours et le détail d'une journée.
- Profil : le héros d'un côté, les réglages de l'autre.
- Victoire : XP, boss, prochain titre, coffre, partage facultatif. Changement de rang : nouvelle forme du héros.
- Lisibilité : palette du brief, aucune police déclarée sous 11 px, couleurs de texte principales à 4,5:1 au moins.
- Coucher : l'heure au lit et le rappel, 30 minutes avant, sont nommés séparément.

## Décisions
- Les chapitres de 20 jours et les seuils de rang E1 D5 C10 B18 A28 S40 ne changent pas.
- Une journée sans mission s'appelle « Sans mission » ; elle ne retire jamais de niveau ni de rang.
- Les thèmes existants restent disponibles ; la palette du brief est celle du thème Système.

## Limites connues
- Rang S : hors d'atteinte en 100 jours avec les quêtes seules (niveau 29 environ, 37 avec tous les bonus).
- Pas essayé sur un vrai iPhone : VoiceOver, taille de texte d'iOS, vibrations, notifications, appareil photo.
- Restent à faire : classes et arbre de compétences, abonnement.
- Décision : l'inscription actuelle, le pacte de sang et la mise en scène façon Solo Leveling restent. C'est un point fort du produit : on ne raccourcit pas, même si le brief le demandait.
- Reste à vérifier : conflits entre deux appareils.

## Direction artistique V2 (17 décembre 2026)
La V2 prévaut sur le premier brief en cas de contradiction.

### Décisions
- **Calendrier des 100 jours** : première chose affichée dans Parcours, 100 cases, 10 colonnes. Il remplace la carte des chapitres. Chaque état a une couleur et un signe (✓ – ×). Un test bloque la livraison si les 100 cases ne sont plus là.
- **Taille des cases** : 10 colonnes sur un iPhone donnent des cases d'environ 32 × 38 points, sous les 44 demandés. Compensation : grand bouton « Aujourd'hui », et grandes flèches jour précédent / jour suivant dans le détail.
- **Chapitres** : repères repliés sous le calendrier, sans aucun bouton de navigation.
- **Jours écoulés et jours validés** : toujours affichés séparément.
- **Combat** : une mission prioritaire = 1 PV, une seule fois. La liste « Tes coups du jour » relie chaque action réelle au boss.
- **Profil** : quatre parties, Héros, Titres, Journal, Réglages. Le MBTI est dans Journal, avec la mention « pas un diagnostic ».
- **Collection** : condition, progression, récompense et date. Les badges gagnés avant cette version affichent « Obtenu » sans date, car elle n'a jamais été enregistrée.
- **Vie privée** : sur les widgets et l'écran verrouillé, la foi, les addictions et la santé deviennent « Quête privée ». Un réglage permet de les montrer.
- **Bestiaire** : aucun nouveau boss. Le Spectre du Doute, le Gardien de la Constance et l'Ancien Toi existent déjà, le Golem de Flemme joue le rôle du Titan de l'Inertie. Seul le Dévoreur du Temps serait nouveau.
- **Partage** : format carré 1:1 en plus du 9:16.

### Corrections
- Le jour pouvait passer à 0 et casser l'écran en voyageant vers l'ouest le premier jour.
- Contrastes trop faibles en Samouraï (jour validé) et en Zen (mission en cours).
- Les tests échouaient la nuit, car l'accueil change après minuit.

### Vérifié
- Navigateur : 108 contrôles de parcours, 51 de niveaux, 8 tests unitaires.
- Passage de minuit, horloge reculée, 200 jours de suite dans 7 fuseaux horaires.
- Rechargement et début d'inscription avec le serveur coupé.
- Contraste d'au moins 4,5 sur Parcours, Titres, Journal et Accueil dans les quatre thèmes.

### Non vérifié
- Vrai iPhone : widgets, écran verrouillé, alarmes, VoiceOver, taille de texte iOS, vibrations.

### Fichiers modifiés par ce lot
aventure.js, titres.js, app.js, accueil.js, extras.js, data.js, transformation.js, admin.js, styles.css, sw.js, tests/smoke.html, tests/drive.js, tests/unit.test.mjs
