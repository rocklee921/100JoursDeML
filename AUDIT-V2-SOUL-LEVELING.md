# Soul Leveling V2 : audit et plan

Rédigé le 11 novembre 2026, après le build 30. Aucun code n'a été modifié pour ce document.
Il couvre tes trois demandes : la refonte V2, le défi personnalisé, et le module « Ton point de départ ».

---

## 1. Ce qui existe vraiment

### La technique
- **Appli** : pages web en JavaScript simple, sans framework ni étape de compilation (dossier `forge-app`, environ 13 000 lignes).
- **Mobile** : Capacitor 8. Le projet iOS est actif (TestFlight). Un dossier Android existe mais n'a jamais été construit ni testé dans cette refonte.
- **Natif iOS** : widget, réveil AlarmKit, Live Activity des séances.
- **Serveur** : Supabase (comptes, amis, sauvegarde, trois fonctions : coach, image, héros).
- **Données** : tout l'état du joueur tient dans un seul bloc enregistré sur le téléphone (`forge.v1`), copié tel quel sur le serveur quand on est connecté.
- **Tests automatiques** : aucun. Tout a été vérifié à la main dans le navigateur ou le simulateur.
- **Images** : 352 fichiers, 45 Mo.

### État de chaque module

| Module | État réel | Problèmes | Rôle dans les 100 jours | Priorité | Risque |
|---|---|---|---|---|---|
| Inscription (27 questions, pacte, radar) | Fonctionne, soignée | Les réponses servent une seule fois, au jour 1 | Source du parcours personnalisé | À conserver telle quelle | Faible |
| Compteur de jours | Fonctionne, basé sur la date de départ | Dépend de l'heure du téléphone, pas de notion de chapitre | Colonne vertébrale | Haute | Moyen |
| Quêtes du jour | Fonctionne : 4 à 8 quêtes fixées à l'inscription | Ne s'adaptent jamais ensuite, pas de « 3 prioritaires », pas de remplacement | Cœur du quotidien | Haute | Moyen |
| XP, niveaux, rangs E à S | Fonctionne | Le rang dépend seulement de l'XP, barèmes dispersés dans le code | Progression visible | Haute | Moyen |
| Caractéristiques | 8 existent (Force, Mental, Discipline, Savoir, Lien, Énergie, Courage, Foi) | Tu en demandes 6 | Profil du héros | Moyenne | Moyen (données existantes) |
| Boss du jour, coffres, bestiaire | Fonctionne | Pas de boss de semaine ni de chapitre, pas liés aux objectifs | Rythme de l'aventure | Haute | Faible |
| Épreuves du mois, trophées | Fonctionne | Indépendantes du défi | À relier aux chapitres | Basse | Faible |
| Héros évolutif (6 formes) | Fonctionne, vu seulement au rang E | Lié au niveau seul | Récompense visuelle | Moyenne | Faible |
| Rituels matin et soir | Fonctionne | Hors du calcul des quêtes | Discipline | Moyenne | Faible |
| Sport (séances guidées, charges) | Fonctionne | Pas d'historique de progression lisible | Objectifs physiques | Moyenne | Faible |
| Nutrition (jauges, grimoire, cuisine) | Fonctionne | Scanner d'assiette jamais testé avec une vraie photo | Énergie | Moyenne | Moyen |
| Sommeil | Fonctionne | Réveil réel jamais vu sonner sur iPhone | Énergie | Moyenne | Moyen |
| Look | Fonctionne, sans note de beauté | Rien à signaler | Habitudes | Basse | Faible |
| Foi | Fonctionne, facultatif | Horaires de prière à confirmer sur iPhone | Âme | Basse | Faible |
| Projet | Fonctionne | Pas de délais | Ambitions | Moyenne | Faible |
| Révisions | Fonctionne (cartes, duel) | Pas de vraie répétition espacée | Savoir | Moyenne | Faible |
| Bibliothèque, Journal, Focus, Respiration | Fonctionnent | Journal stocké en clair | Savoir, Âme, Discipline | Basse | Faible |
| Comportement (100 scénarios) | Fonctionne | Rien à signaler | Âme | Basse | Faible |
| Arène (Ombres, Échecs, Le Lien) | Fonctionne dans le navigateur | Jamais joué sur de vrais téléphones | Lien social | Basse | Moyen |
| Guilde (amis) | Fonctionne si connecté | Peu de contenu commun | Fidélisation | Basse | Moyen |
| Coach IA | En panne | Crédit OpenAI vide depuis le 10 novembre | Futur mentor | Moyenne | Coût |
| Widgets, Live Activity | Construits | Jamais confirmés sur ton iPhone | Rappel quotidien | Moyenne | Moyen |
| Abonnement | Inexistant | Rien n'est codé | Revenus | Après Mo Labs | Élevé (règles Apple) |

### Trois faiblesses de fond
1. **Récompenses** : chaque module donne de l'XP à sa façon, limitée par un plafond par jour. Il n'y a pas d'identifiant unique par récompense, donc rien ne garantit l'absence de doublon entre deux appareils.
2. **Sauvegarde** : un seul gros bloc. Si deux appareils modifient en même temps, le plus récent écrase l'autre. Les photos de preuve sont dans ce bloc et sont effacées après 14 jours pour ne pas le saturer.
3. **Code** : ces derniers builds, j'ai ajouté des fonctions par-dessus les anciennes (plusieurs couches autour de l'affichage et de l'Arène). Ça marche, mais c'est fragile. Il faut le ranger avant d'empiler la V2.

---

## 2. L'inscription actuelle et ce qu'elle sait déjà

Elle reste telle quelle. Voici ce qu'elle enregistre (dans `state.answers`) :

| Sujet | Réponses disponibles |
|---|---|
| Identité | prénom, âge, situation (lycée, études, travail…), domaine |
| Objectifs | domaines prioritaires (jusqu'à 4), un objectif précis par domaine, objectif principal écrit, rêve |
| Difficultés | ennemi principal, ce qu'on veut arrêter, souci mental, sa durée, façon d'y faire face |
| Niveau de départ | pas par jour, sommeil, sports pratiqués, matériel, confiance |
| Contraintes | temps par jour, heure de réveil |
| Préférences | voie (Lumière ou Ombre), thème, type MBTI, foi (facultatif) |

**Ce qui en est fait aujourd'hui** : une liste de quêtes construite une fois, à l'inscription. Elle est déjà différente d'une personne à l'autre.
**Ce qui manque** : elle ne change plus jamais, ne suit pas les chapitres, et rien n'explique pourquoi telle quête est proposée.

Conclusion : **aucune nouvelle question n'est nécessaire** pour personnaliser le défi. Une seule étape s'ajoute, facultative : « Ton point de départ ».

---

## 3. Ce qu'on garde, ce qu'on change

**À conserver absolument** : l'inscription, la direction artistique, toutes les illustrations, les outils, les jeux, les comptes et les sauvegardes existantes.

**À modifier**
- Les quêtes : passer d'une liste fixe à un parcours qui évolue sur 100 jours.
- L'accueil : répondre d'abord à « où j'en suis, quoi faire, mon héros, ma prochaine récompense ».
- Les récompenses : un seul moteur pour tous les modules.
- Le rang : ne plus dépendre uniquement de l'XP.

**À créer**
- Les 5 chapitres et leurs boss (jours 20, 40, 60, 80, 100).
- Le moteur d'adaptation et le mentor à règles.
- Les bilans (semaine, chapitre, jour 100) et les saisons.
- Le journal de transformation en photos.
- Les tests automatiques.

---

## 4. Architecture proposée

Quatre briques nouvelles, sans toucher aux écrans existants au départ.

1. **Journal des événements** : chaque action validée devient une ligne avec un identifiant unique (jour, action, catégorie, récompense, état d'envoi). L'XP se recalcule à partir de ce journal. Une même ligne ne peut pas compter deux fois.
2. **Profil de progression** : construit à partir des réponses d'inscription. Il contient l'objectif principal, les objectifs secondaires, le niveau de départ, le temps disponible. Modifiable dans les réglages.
3. **Parcours** : pour chaque chapitre, des paliers par objectif. Chaque jour, le moteur choisit **3 missions prioritaires** (plus des missions bonus), selon le profil, le jour, et les 7 derniers jours.
4. **Fichier de réglages du jeu** : tous les barèmes (XP, rangs, seuils) au même endroit, hors du code.

**Règles d'adaptation, volontairement simples et bornées**
- 5 journées réussies sur 7 : la difficulté monte d'un cran, jamais de plus d'un cran par semaine.
- Moins de 3 sur 7 : elle descend d'un cran.
- Retour après 3 jours d'absence ou plus : une « mission de reprise » courte, sans reproche.
- Changement d'objectif : le reste du parcours est recalculé, le passé est conservé.
- L'utilisateur peut remplacer une mission, une fois par jour et par mission.

**Statut d'une journée** : réussie (3 missions sur 3), partielle (1 ou 2), sans mission validée (0). Le compteur de jours avance dans tous les cas.

**Interrupteurs** : chaque nouveauté majeure s'active par un interrupteur. Si un problème apparaît, on revient à l'ancien comportement sans nouveau build de secours.

**Migration des joueurs actuels** : copie de sauvegarde avant tout, conversion de l'historique en événements, vérification que l'XP total est identique avant et après. Sinon, on annule.

---

## 5. Les 100 jours personnalisés

Le récit est commun, les actions sont personnelles.

| Chapitre | Jours | Thème | Boss de chapitre, selon l'objectif principal |
|---|---|---|---|
| I. L'Éveil | 1 à 20 | Installer les premières habitudes | Sport : un test adapté au niveau. Études : un examen blanc. Projet : une première étape livrée |
| II. La Discipline | 21 à 40 | Tenir le rythme, défis de la semaine | Un palier mesurable de l'objectif |
| III. La Résistance | 41 à 60 | Persévérer, bilan de mi-parcours | Refaire le test du jour 20 et comparer |
| IV. L'Ascension | 61 à 80 | Viser plus haut | Un défi choisi parmi trois propositions |
| V. La Transformation | 81 à 100 | Consolider, préparer la suite | Bilan final et cérémonie |

- **Boss de la semaine** : par exemple « Le Gardien de la Constance », 15 missions en 7 jours.
- **Boss du jour** : ceux qui existent, inchangés.
- Aucun boss ne demande un effort dangereux. Les défis sportifs restent dans les niveaux de l'inscription.
- **Le rang S n'est pas promis au jour 100.**

**Jour 100** : comparaison entre les objectifs écrits au jour 1 et ce qui a été réellement enregistré. L'appli n'affirme jamais qu'un objectif est atteint sans donnée pour le prouver. Elle pose la question à l'utilisateur.
**Après** : Saison 2 construite à partir de nouveaux objectifs, en gardant personnage, niveaux et historique. Un mode libre existe déjà sous forme de cycles : il devient le mode sans défi.

---

## 6. Module « Ton point de départ »

- **Où** : une étape facultative après les objectifs, dans le style actuel. Un bouton « Passer » sans conséquence. Proposée en priorité si un objectif est physique. Jamais présentée comme une condition de réussite pour les autres.
- **Photos** : visage, face, profil, dos, ou import. Tenue de sport conseillée.
- **Capture guidée** : silhouette de cadrage, conseils de distance et de lumière, aperçu, recommencer.
- **Journal de transformation** : rappels facultatifs aux jours 0, 30, 60 et 100, photos libres à tout moment.
- **Comparaison** : curseur avant/après et côte à côte. Aucun filtre, aucune retouche, aucun score.

**Stockage et confidentialité**
- Les photos restent **sur le téléphone**, dans le dossier privé de l'appli, en dehors de la sauvegarde envoyée au serveur. Cela demande deux composants officiels de Capacitor (appareil photo et fichiers).
- Pas de synchronisation en ligne dans la première version. Conséquence : si on change de téléphone, les photos ne suivent pas. Une copie chiffrée pourra venir plus tard, sur demande explicite.
- Jamais visibles dans la Guilde, jamais partagées automatiquement, jamais envoyées à une IA.
- Suppression photo par photo ou totale.
- Verrouillage du journal par Face ID proposé.
- **Mineurs** : l'âge est déjà demandé. En dessous de 18 ans, l'option torse nu n'est pas proposée, et les photos restent strictement locales.
- Permission refusée : l'étape propose l'import ou de passer, sans bloquer.

---

## 7. Plan par phases

Une phase correspond à un ou deux builds TestFlight. Je ne passe à la suivante qu'après ta validation.

| Phase | Contenu | Validé quand |
|---|---|---|
| 0. Audit | Ce document | Tu valides le plan |
| 1. Fondations | Tests automatiques, journal des événements, fichier de réglages, interrupteurs, rangement du code, migration avec copie de sauvegarde | Les tests passent, l'XP est identique avant et après migration, aucun écran ne change |
| 2. Défi 100 jours | Chapitres, statuts de journée, boss de semaine et de chapitre, reprise après absence, bilans | Un parcours simulé de 100 jours se déroule sans erreur, avec absences et changement de fuseau |
| 3. Personnalisation | Profil, parcours, 3 missions du jour, adaptation, remplacement, mentor à règles | Trois profils tests (étudiant, sportif, entrepreneur) reçoivent des missions différentes et justifiées |
| 4. RPG | 6 caractéristiques, nouvelles règles de rang, héros lié aux accomplissements | Un profil études et un profil sport progressent au même rythme |
| 5. Accueil et design | Nouvel écran d'accueil, cohérence visuelle, accessibilité, petits écrans | Les 4 questions de l'accueil ont leur réponse sans faire défiler |
| 6. Point de départ | Photos, journal de transformation, comparaison | Testé sur ton iPhone, y compris permission refusée et suppression |
| 7. Saisons et partage | Jour 100, saison 2, cartes de partage | Cérémonie jouée de bout en bout sur un compte test |
| 8. Premium | Abonnement, droits, quotas IA | Après la création de Mo Labs, achats testés en bac à sable |
| 9. Lancement | Android, optimisation des images, mesure d'usage, fiche App Store | Bêta sans bug bloquant |

**Premières modifications concrètes (phase 1)**
1. Ajouter un banc de tests qui tourne sans téléphone, avec des tests sur les dates, l'XP et les rangs tels qu'ils sont aujourd'hui.
2. Regrouper tous les barèmes dans un fichier de réglages.
3. Créer le journal des événements à côté du système actuel, et comparer les deux totaux pendant quelques jours.
4. Défaire les couches empilées dans l'affichage et l'Arène.

---

## 8. Risques

- **Perte de progression à la migration** : copie de sauvegarde, comparaison des totaux, retour arrière possible.
- **Deux systèmes de quêtes en parallèle** pendant la transition : l'interrupteur garantit qu'un seul est actif.
- **Taille du chantier** : la phase 1 ne change rien de visible. C'est voulu, mais elle prend un à deux builds.
- **Rien n'est confirmé sur ton iPhone** depuis le build 20 (widgets, réveil, écran verrouillé, jeux en ligne). Un tour de test avant la phase 1 éviterait de construire sur un défaut caché.
- **Coûts** : les images coûtent environ 0,035 dollar pièce (mesuré). Le coût d'un échange avec le coach n'a pas été mesuré, le crédit étant vide. Je ne peux donc pas chiffrer honnêtement 1 000, 10 000 et 100 000 utilisateurs aujourd'hui. Le moteur à règles rend l'essentiel gratuit. L'IA sera le seul coût qui grandit avec les utilisateurs, d'où le quota. Je ferai l'estimation en phase 8 avec des mesures réelles.
- **Abonnement** : bloqué tant que Mo Labs n'existe pas. Les prix de 5,99 euros par mois et 39,99 euros par an restent à tester.
- **Android** : jamais construit, à prévoir comme un vrai chantier.

---

## 9. Décisions que j'attends de toi

1. **Caractéristiques** : je recommande d'en afficher 6 sans rien effacer. Mental, Courage et Foi seraient regroupés sous « Âme ». Lien deviendrait « Social ». Les données actuelles sont conservées.
2. **Missions du jour** : 3 missions prioritaires qui décident du statut de la journée, les autres quêtes actuelles devenant des bonus. D'accord ?
3. **Rang** : niveau, plus un boss de chapitre vaincu, plus un minimum de journées réussies. Par exemple, le rang B demanderait le boss du jour 40.
4. **Photos** : uniquement sur le téléphone dans la première version.
5. **Ordre** : commencer par la phase 1 (invisible mais nécessaire), ou d'abord un tour de test sur ton iPhone.
