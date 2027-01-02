# À faire

## 1. Peindre les 67 dragons (forme adulte)
Trois nuits de quota gratuit environ. Morphologies variées, vues de vol, ni tétons ni pectoraux, aucune armure ni objet, Braisillon avec une vraie tête de dragon.

Fait la nuit du 1er janvier : 23 espèces en jeu (8 purs et 15 alliages). `tools/images/encours/` garde les peintures qui servent à la suite (à remettre en PNG).
Reste : vues de BG (f, vd, vp, vq), BO (q, remplacée par vq), MO (vq), MN (vf), GR (vb), SG (vf, vp, vb), BL (vq, vb) ; les 9 autres vues de ML SL OL GL RL BN SN ON GN RN LN ; 26 trinités ; 5 légendes. L à repeindre sur fond sombre (ailes blanches un peu mangées).

### Choix de l'utilisateur (1er janvier), à suivre avant tout
Règles générales : plus de silhouette de tyrannosaure, jamais de torse humain ni de tétons, de préférence des bras et des ailes ; il aime moins les serpents et les gros sans ailes.
- Nouveau gardé tel quel : Feuillard, Givrelame, Geysaure, Obsidrage, Mangrovin, Banquisard.
- Braisillon : corps de l'ancien (sans torse humain) avec la tête du nouveau ; bébé et apex à raccorder ensuite.
- Nouveau à repeindre (erreurs) : Ondelin, Basaltin (+ petites ailes), Auréon (+ bras), Ambregriffe, Irisaile, Halogivre ; Crépitin (allure de l'ancien, avec des bras, petit) ; Éclipsion (+ bras) ; Grêlonde (tête de l'ancien).
- Ancien gardé, sans le torse humain : Branderonce, Thermidrac, Voltanguille, Limonstre, Rosegel, Aimantaure, Quartzile ; Fulgurion (mélange des deux) ; Pollenclair (ailes du nouveau).
- À refaire : Ténébril (bras dans les ailes), Solarion, Cendrombre, Abyssaure, Florilys, Venimorne, Luminerre, Néantyx, Blizzombre, Diamantin, Séismaure.
Peindre d'abord la seule vue de trois quarts de chacun, la faire valider, puis seulement les neuf autres vues.

Déjà en place pour les âges : un dragon est adulte au niveau 4 (`ADULT`, js/data.js) et seuls les adultes ont des petits ; repas à moitié prix avant. La barre du bas est remplacée par des lieux sans nom écrit, posés sur une plage autour de l'île (`beachR`, js/sea.js ; `PLACES`, js/world.js ; images `img/l_*.webp`). Missions, reliques et apparence sont aussi sur la plage ; il ne reste que le son et Récolter en boutons. Niveaux : 1 à 10 (`POW`, `WAKE`, js/data.js ; prix `MEAL`, js/state.js), 4 au début, 8 vers le raid 23, 9 vers le raid 40 après un éveil, 10 vers le raid 50 après deux. Obstacles : un repousse toutes les 8 heures, six au plus.

## 2. Trois âges par dragon
Demande : le dragon naît bébé, devient adulte au niveau 4, puis « apex » après le niveau 8, moins mignon et plus dangereux.

| Âge | Niveaux | Allure |
|---|---|---|
| Bébé | 1 à 3 | Mignon, kawaii : grosse tête, très grands yeux brillants, joues rondes, petites ailes, pattes courtes, corps potelé, air joueur |
| Adulte | 4 à 8 | La peinture de l'étape 1, qui sert de modèle aux deux autres |
| Apex | 9 et plus | Nettement plus stylé que l'adulte : silhouette plus élancée et puissante, pose de prédateur, regard perçant et lumineux, cornes et griffes plus longues, ailes immenses, couleurs plus profondes et contrastées, élément spectaculaire (flammes, éclairs, glace…) sur le corps |

- Même espèce reconnaissable aux trois âges : couleurs, élément et morphologie identiques. Bébé et apex sont peints à partir de la vue adulte validée.
- L'apex est la récompense : si, côte à côte, il ne donne pas plus envie que l'adulte, il est à refaire. Le bébé doit faire craquer au premier regard. Stylé par le corps et l'élément, jamais par une armure ou un objet.
- Uniquement l'apparence : aucun bonus de combat, l'équilibrage ne bouge pas. La croissance de taille par niveau reste, sans saut au changement d'âge.
- Une petite scène d'évolution au passage des niveaux 4 et 9. La fiche ne montre pas le prochain âge à l'avance.
- Les dragons ennemis suivent la même règle selon leur niveau.
- Commencer par un essai sur un seul dragon (Braisillon : bébé, adulte, apex), à faire valider avant de peindre les autres.

## 3. Démo 3D d'un seul dragon
Seulement après validation de tous les dessins, avec l'accord de l'utilisateur pour la recharge.

## Plus tard
Arène en ligne à héberger, saisons, clans, panoramas du récif, de la forêt et de la citadelle.

## Nuit 2 : 30 dragons repeints, en attente de validation

Dessins (trois quarts) dans `tools/images/encours` ; `_A` et `_B` quand il y a deux versions, `B_apex` = essai d'apex. L'utilisateur choisit sur la page de choix.
- Méthode qui marche pour les anciens : coller un ventre à plaques (`tools/images/ventre.py`), puis retouche légère « Retouch this picture lightly. Keep everything exactly as it is » en nommant les traits à garder. Ne jamais nommer ce qu'on ne veut pas voir.
- À ne pas utiliser tel quel : la commande `retoucher` avec la consigne `GP` actuelle (elle efface roses, braises, couleurs).
- Après validation : les 9 autres vues, puis bébés et apex.

### Choix de l'utilisateur sur la nuit 2
- Je garde : Branderonce, Florilys, Venimorne, Luminerre, Néantyx, Séismaure ; version A : Pollenclair, Crépitin, Éclipsion, Cendrombre ; version B : Fulgurion.
- Gardés mais à corriger : Limonstre (bout de la queue), Rosegel, Aimantaure, Quartzile (bas du corps), Grêlonde (rien), Ondelin A, Auréon, Abyssaure (queue), Basaltin A, Ambregriffe, Halogivre, Diamantin (deuxième aile), Blizzombre (erreur de génération).
- À refaire : Braisillon et son apex (pas de tête de T. rex, tête plus dragon), Thermidrac (reprendre le tout premier dessin), Voltanguille (garder l'ancien), Irisaile (proche de la première version, sans erreur), Ténébril, Solarion.
- Remarque de l'utilisateur : les 4 pattes et les semi-serpents sortent mal. Cause : profil (aile cachée) et anneau fermé. Solution : pose de trois quarts face avec deux ailes ouvertes ; corps en S ouvert, une seule queue.
- Nuit 3 prête : `tools/images/nuit3/nuit3.py DOSSIER` (retouche, pose, refaire, puis apex). Thermidrac (`src/BG`) et Voltanguille (`src/MO`) : premier dessin repris tel quel. Page de choix : `tools/images/page`.
- Après avoir vu les montages : Rosegel, Aimantaure, Quartzile reprennent leur dessin de base (`nuit3/src/SG OR GR`, seuls tétons et nombril effacés, ne plus toucher au torse). Montages de Braisillon et Blizzombre refusés (trop d'erreurs) : repeints de zéro dans le lot `refaire`, à lancer en premier.
- Blizzombre : l'utilisateur adore le montage, seules les pattes étaient à refaire. Corrigé à la main (`nuit3/src/GN`, `patte.py`) : plus de redessin complet, seulement une retouche légère, et garder le montage si elle n'apporte rien.
- Blizzombre, pattes avant (dernière demande) : fines, trois doigts griffus écartés en éventail comme une main posée à plat par terre, plus un pouce griffu vers l’intérieur (les deux pouces se font face, mains en miroir), sans griffe derrière le poignet (`nuit3/src/GN`).
- Semi-serpents corrigés à la main (`nuit3/serpents.py` → `nuit3/src/M L MN ML`) : Ondelin, Auréon, Abyssaure ont une seule queue qui passe devant et finit en pointe ; Irisaile a un corps plein. La nuit 3 ne fait qu'une retouche légère : garder `src` si elle change autre chose.
- Retour sur les semi-serpents : ailes d'Auréon à rendre symétriques ; une pose différente pour chacun (Ondelin dressé hors de l'eau, Auréon en vol ailes ouvertes, Abyssaure tapi prêt à bondir, Irisaile ondulant dans les airs) ; montages trop visibles en zoomant → repeindre en entier avec un modèle plus fort plutôt que recoller.
