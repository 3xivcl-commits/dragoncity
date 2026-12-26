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
| `js/art.js` | dessin procédural des dragons et bâtiments |
| `js/world.js` | caméra, décor, effets |
| `js/ui.js`, `js/main.js` | interface, gestes, boucle |

La partie est enregistrée dans le navigateur (`localStorage`). Les bases rivales sont générées par le jeu : il n'y a pas de multijoueur en ligne.
