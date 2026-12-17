# Fiche App Store · Soul Leveling (France)

Tout ce qu'il faut copier dans App Store Connect au lancement. Les longueurs respectent les limites d'Apple.
Le nom reste en attente de l'avis du juriste (voir « Noms de secours » en bas).

## Textes

**Nom** (30 caractères max)
Soul Leveling : 100 jours

**Sous-titre** (30 max)
Ta vie en quêtes et en rangs

**Texte promotionnel** (170 max, modifiable sans nouvelle version)
Le Système t'a choisi. 100 jours de quêtes adaptées à tes objectifs, des boss à vaincre et un rang à gagner, de E à S. Ta progression est gratuite jusqu'au bout.

**Description**

Et si ta vie avait un Système ?

Chaque matin, il te donne tes quêtes du jour. Chaque soir, il compte ce que tu as vraiment fait. En 100 jours, tu passes du rang E au rang S.

LES QUÊTES DU JOUR
Tes missions sont construites à partir de tes objectifs : sport, sommeil, études, foi, discipline, confiance. Trois missions prioritaires décident de ta journée, le reste te fait gagner de l'XP.

TA JOURNÉE
Écris ou dicte ce que tu as prévu, en vrac. Le Système en fait des quêtes avec leur heure, un conseil utile et un rappel 30 minutes avant.

SUR TON ÉCRAN VERROUILLÉ
Une bannière Quête du jour et des widgets : tu coches sans ouvrir l'appli.

DES BOSS ET UNE HISTOIRE
Un boss par jour perd des points de vie à chaque mission accomplie. Le Gardien de la Constance t'attend chaque semaine. Ton héros change de forme à chaque rang.

L'ARÈNE ET LA GUILDE
Les Ombres, les échecs, Le Lien et d'autres jeux, seul ou entre amis. Ajoute tes amis et avancez ensemble.

SANS CULPABILITÉ
Un jour raté n'efface rien. Le Système t'aide à repartir, il ne te juge pas.

GRATUIT, SANS PUBLICITÉ
Toute la version 1.0 est gratuite : le défi des 100 jours, les quêtes, l'XP, les rangs, les boss, les jeux et les outils.

Le coach et les autres fonctions d'IA demandent un compte et ton accord.
Confidentialité : https://rocklee921.github.io/100JoursDeML/privacy.html

**Mots-clés** (100 max, virgules sans espaces, ne pas répéter les mots du nom)
habitudes,routine,motivation,discipline,quêtes,rpg,manga,anime,objectifs,défi,sport,niveau,progrès

**Catégories**
Principale : Santé et forme. Secondaire : Style de vie.

## Captures

Six captures iPhone 6,9 pouces (1290 × 2796) dans `captures/`, dans cet ordre :

1. `1-quests.png` : l'accueil, jour 23, mentor et missions
2. `2-plan.png` : Ta journée transformée en quêtes
3. `3-profile.png` : le héros, ses formes de rang et les titres
4. `4-path.png` : le parcours et la grille des 100 jours
5. `5-tools.png` : le royaume des outils
6. `6-guild.png` : la Guilde

Pour les refaire après un changement d'interface : `sh forge-app/tests/shots.sh` (il faut Google Chrome).
À ajouter à la main : une capture de la bannière d'écran verrouillé prise sur ton iPhone, c'est l'argument le plus fort.

## Classement par âge (questionnaire Apple)

- Violence de dessin animé ou fantastique : rare (boss manga, combats d'échecs)
- Informations médicales ou de bien-être : rare (sommeil, sport, nutrition)
- Contenu créé par les joueurs : oui (pseudo, prénom et avatar ; souhaits de 140 caractères entre amis acceptés ; nom, devise et défis des guildes). Filtre d'insultes, signalement et blocage partout. Pas de messagerie libre.
- Tout le reste : aucun
- Âge visé : 16 ans et plus (l'inscription s'arrête sous 16 ans, comme dit la page de confidentialité)

## Étiquette de confidentialité (App Privacy)

| Donnée | Collectée | Liée à la personne | Usage |
| --- | --- | --- | --- |
| Interactions avec l'appli (mesure anonyme) | oui | non | Analyse |
| Identifiant d'appareil tiré au hasard | oui | non | Analyse |
| E-mail, prénom, identifiant (seulement avec un compte Guilde) | oui | oui | Fonctionnement de l'appli |
| Contenu créé (sauvegarde en ligne, souhaits, goûts et guildes, avec un compte) | oui | oui | Fonctionnement de l'appli |
| Photos (selfie et assiettes pour l'IA, avec accord) | oui | oui | Fonctionnement de l'appli |
| Infos sensibles (religion, seulement avec accord) | oui | oui | Fonctionnement de l'appli |
| Santé et forme (humeur, sommeil, séances, repas, dans la sauvegarde en ligne) | oui | oui | Fonctionnement de l'appli |
| Suivi publicitaire | non | | |

## Notes pour l'équipe de vérification d'Apple

L'appli fonctionne sans compte : l'inscription pose 6 questions, puis le défi commence.
Pour tout voir sans attendre de monter de niveau : Profil, Réglages, « Tout débloquer maintenant ».
Aucun achat dans cette version.
IA : le coach, l'Écoute, le scanner d'assiette et le dessin du chasseur utilisent OpenAI. L'appli demande un accord avant le premier envoi (Réglages, « Utiliser l'IA » pour le retirer).
Guilde : bouton « ⋯ » à côté d'un joueur pour le signaler ou le bloquer. Un souhait se signale depuis sa fenêtre, une guilde depuis sa page ou la recherche. Joueurs bloqués : Réglages. Suppression du compte : Réglages, « Supprimer mon compte ».
Fournir un compte de test déjà ami avec un autre compte, sinon la Guilde est vide.

## Avant d'appuyer sur « Envoyer pour vérification »

- [ ] Avis du juriste sur le nom
- [ ] Mode admin coupé : `ADMIN_CFG.enabled = false` dans `forge-app/admin.js`, puis un build (Apple refuse les fonctions cachées, règle 2.3.1). `tests/niveaux.html` vérifie l'entrée par 7 touches : l'adapter en même temps
- [x] Lancer `forge-app/supabase/conformite.sql` dans Supabase (signaler, bloquer, pseudos, effacement des images)
- [x] Lancer `forge-app/supabase/cercle.sql` dans Supabase (souhaits, goûts, guildes, défis)
- [x] Republier la page de confidentialité (Cercle et Guildes ajoutés le 14 décembre)
- [x] Page de confidentialité en ligne, contact : molabscontact@gmail.com
- [ ] Table `reports` de Supabase regardée chaque jour (Apple attend une réponse sous 24 h)
- [ ] Capture de la bannière d'écran verrouillé ajoutée

## Noms de secours

À faire vérifier aussi (INPI et App Store) avant de choisir :

1. **Rang S : 100 jours** : parle tout de suite du rang à atteindre
2. **Éveil : l'épreuve des 100 jours** : reprend le premier chapitre de l'aventure
3. **Le Système : 100 jours** : la voix qui parle au joueur, cœur de l'appli

## Pour l'ouverture de Soul Pro (version suivante)

Texte à remettre dans la description :

Le défi des 100 jours, les quêtes, l'XP, les rangs, les boss, les rituels et les outils de base sont gratuits. Soul Pro ajoute les contenus avancés : le coach, le rapport complet, Le Lien en entier, les boss d'échecs B, A et S, tout le grimoire de recettes. 7 jours d'essai gratuit sur l'abonnement annuel.

Abonnement Soul Pro : 39,99 € par an ou 5,99 € par mois, renouvelé automatiquement sauf résiliation au moins 24 heures avant la fin de la période. Gestion et résiliation dans les réglages de ton compte Apple.
Conditions d'utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/

- [ ] Société Mo Labs créée, contrat « Applications payantes » signé (banque et impôts)
- [ ] Les deux abonnements créés dans un groupe « Soul Pro », avec l'essai gratuit de 7 jours sur l'annuel
- [ ] `PRO_CFG.enabled = true` dans `forge-app/pro.js`, puis un build
