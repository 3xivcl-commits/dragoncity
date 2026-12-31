# Mélandrake

Jeu original d'élevage de dragons, de construction de base et de raids, jouable au navigateur (mobile et ordinateur).
Univers, noms, dragons, visuels et sons sont propres à ce projet.

## Lancer

```sh
npm start   # puis http://localhost:8080
npm test    # règles, économie, combat et équilibrage
```

Aucune dépendance ni étape de build : modules ES, Canvas 2D, Web Audio.

## La fusion, au centre de tout

- 8 essences (Braise, Marée, Sylve, Orage, Givre, Roc, puis Lumière et Ombre), 67 espèces : 8 purs, 28 alliages, 26 trinités et 4 prismes de six essences, dont le Mélandrake, plus une espèce secrète. 28 accords secrets et des paliers de grimoire récompensent la découverte.
- Le creuset affiche les chances réelles. On les oriente avec un catalyseur ; « l'instinct » favorise l'inédit après des fusions sans découverte.
- Les petits héritent des gènes et du trait des parents, avec mutations.
- Chaque dragon naît **commun, rare ou légendaire** (80 / 17 / 3 % au départ). La rareté fixe son attaque maximale : +20 % pour un rare, +45 % pour un légendaire au niveau 25. Parents rares, creuset et malchance passée améliorent les chances ; l'éveil garde la meilleure rareté des deux.
- Une naissance sur 200 est **nacrée** (une sur 50 avec un parent nacré) : une robe irisée, sans aucun effet en combat.
- **Raids uniques** : 37 des 60 raids de la campagne ont leur règle (sauvetage, pillage, renforts, sceaux, air toxique, froid, tempête…). Règles dans `UNIQUE` (`js/content.js`), réglage par `node tools/tune.mjs`.
- **Guide** (`js/guide.js`) : toutes les règles du jeu, cherchables, dans l'onglet Guide du grimoire. Les conseils à l'écran ne s'affichent qu'une fois. À mettre à jour avec chaque règle.
- **Épreuves** : 18 raids à règle spéciale et une épreuve du jour (essences obligatoires ou interdites, sceaux à briser par une réaction, temps court…), sans le Mélandrake. Réglage : `node tools/tune.mjs epreuves`.
- **Mini-jeux** (`js/jeux.js`) : course, festin et mémoire, trois parties récompensées par jour et par jeu. Quatre **imprévus** éclair surgissent aussi en route vers les raids (`EVENTS`).
- Recherche, filtres, piles et tri des doublons dans toutes les listes de dragons.
- Chaque paire d'essences est aussi une **réaction de combat** : apprendre à fusionner, c'est apprendre à attaquer.
- Les dragons servent aussi de gardiens : la tour prend leurs essences et leurs réactions.

## Code

| Fichier | Rôle |
| --- | --- |
| `js/data.js` | essences, réactions, espèces, bâtiments |
| `js/fusion.js` | chances, hérédité, statistiques |
| `js/state.js` | économie, progression, sauvegarde |
| `js/battle.js` | simulation des combats, bases ennemies |
| `js/dragons.js` | anatomie des dragons : un corps, des ailes et une matière par essence |
| `js/art.js` | œufs, bâtiments, pictogrammes |
| `js/world.js` | caméra, décor, effets |
| `js/net.js`, `js/rules.js` | liaison au serveur, validation et codes de duel |
| `server/server.js` | comptes, rivaux, arbitrage |
| `js/ui.js`, `js/main.js` | interface, gestes, boucle |

La partie est enregistrée dans le navigateur (`localStorage`). Les bases rivales sont générées par le jeu : voir ci-dessous pour affronter de vrais joueurs.

## Multijoueur

`npm start` lance le jeu et le serveur (Node 22.13 ou plus). Les joueurs doivent tous ouvrir la même adresse.

- **Arène** : rivaux de niveau proche, trophées, butin, bouclier de 30 minutes, vengeance, ralentis, classement. Attaques asynchrones : le défenseur n'a pas besoin d'être connecté.
- **Duels par code** : sans serveur, on échange un texte qui contient la base.

Le navigateur envoie seulement les gestes du joueur ; le serveur rejoue le combat et décide du résultat. Il refuse aussi les bases et dragons impossibles. **Limite connue** : l'élevage et les éclats restent gérés par le navigateur, donc un tricheur peut déclarer des dragons au maximum autorisé.

### Contenu et équilibrage

- `js/content.js` : 6 biomes, 60 raids dont 6 boss, 8 reliques, missions, exploits, apparences.
- Tout nouveau bâtiment suit la [charte des bâtiments](tools/images/CHARTE.md) : quatre paliers de couleurs communs, une image par niveau.
- **Forteresses** (`js/plans.js`) : douze plans dessinés, un par raid dès le cinquième (`ORDER`). `room` découpe la base en salles, `doors` laisse des passages, `solo` enferme un bâtiment. L'ennemi peut dépasser la limite de murs du joueur. Après un changement : `tune.mjs base`, `epreuves`, puis sans argument.
- **Remparts** : un seul niveau pour toute l'enceinte, `7 + 5 × niveau` murs à poser sur les bords des cases. Ils arrêtent les dragons et leurs tirs (les réactions passent), ne comptent pas dans la destruction, et le Roc y fait double dégâts. Réglage visé : 5 à 9 points de destruction en moins pour l'attaquant.
- `js/balance.js` est **généré**. Après un changement de dragons, de bâtiments ou de combat : `node tools/tune.mjs especes` (à lancer deux fois) puis `node tools/tune.mjs`. L'outil fait jouer les combats et règle la puissance des espèces d'un même rang, puis la force de chaque raid.

### Héberger

**Render (recommandé)** : `render.yaml` décrit tout, serveur et disque compris.

1. Sur [dashboard.render.com](https://dashboard.render.com), se connecter avec GitHub et ajouter un moyen de paiement.
2. **New > Blueprint**, choisir ce dépôt et la branche indiquée dans `render.yaml`.
3. Vérifier le prix affiché, puis valider. L'adresse du jeu apparaît sur le service `melandrake`.

Chaque commit sur la branche redéploie le jeu après les tests, avec une courte coupure. Ne jamais supprimer le disque : il contient les comptes. Un seul serveur à la fois.

**Ailleurs** : tout hébergeur Node ou Docker avec un **disque persistant** et du HTTPS.

```sh
docker build -t melandrake .
docker run -p 8080:8080 -v melandrake:/app/data melandrake
```

| Variable | Rôle |
| --- | --- |
| `PORT` | port d'écoute (8080 par défaut) |
| `DB_PATH` | fichier SQLite, à placer sur le disque persistant |
| `IP_HEADER` | en-tête où l'hébergeur écrit l'adresse du joueur (`cf-connecting-ip`, `x-real-ip`). Vide sans proxy, sinon un joueur peut le falsifier |
