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

- 6 essences (Braise, Marée, Sylve, Orage, Givre, Roc), 42 espèces : 6 purs, 15 alliages, 20 trinités et le Mélandrake, qui demande les six.
- Le creuset affiche les chances réelles. On les oriente avec un catalyseur ; « l'instinct » favorise l'inédit après des fusions sans découverte.
- Les petits héritent des gènes et du trait des parents, avec mutations.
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

### Héberger

```sh
docker build -t melandrake .
docker run -p 8080:8080 -v melandrake:/app/data melandrake
```

Tout hébergeur Node ou Docker avec un **disque persistant** convient (la base SQLite est dans `DB_PATH`). Mets le HTTPS devant, et `TRUST_PROXY=1` si un proxy ajoute `X-Forwarded-For`. Un seul processus à la fois.
