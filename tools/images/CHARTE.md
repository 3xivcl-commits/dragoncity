# Charte des bâtiments

Règle validée : tous les bâtiments d'un même palier partagent les mêmes matières et couleurs, et chaque niveau a sa propre image. Tout nouveau bâtiment la suit.

| Palier | Niveaux | Pierre | Bois | Métal | Tissu | Cristaux |
|---|---|---|---|---|---|---|
| 1 | 1-2 | beige `#a48d74` | brun `#8a5a34` | fer `#77706e` | lin `#c49a62` | ambre `#ffc02a` |
| 2 | 3-5 | grise `#8f8d9c` | brun | cuivre `#cc7a3e` | rouge `#cf3a2c` | ambre |
| 3 | 6-8 | bleue `#6c80b0` | brun | or `#eeb02e` | bleu `#2f78d6` | bleu `#4aa8ff` |
| 4 | 9-10 | obsidienne `#52446c` | violacé `#5a3a4a` | or | violet `#8a3ad6` | violet `#c07aff` |

Les cornes et l'os (`#f3e3c0`) sont communs à tous les paliers. L'obélisque garde ses cristaux cyan `#5af0ff`, et les gemmes de la mine et de la jarre restent ambre : c'est leur fonction qui donne la couleur.

- Changement de palier : la forme et les matières changent.
- Niveau intermédiaire : on ajoute des détails (torches, bannières, fanions, cornes, cristaux), sans rien retirer.
- Dernier niveau d'un palier : il annonce le suivant (cuivre au niveau 2, or au niveau 5, cristaux flottants au niveau 8).
- Le bâtiment tient dans son hexagone. Ni arbre ni caillou décoratif sur l'île.

## Ajouter un bâtiment

1. `bat.html` : sa forme par palier avec les matières communes (`st`, `wd`, `metal`, `cloth`, `JC`), puis ses ajouts dans la partie « Transitions ».
2. `bat.mjs` (liste `L`) et `bat.py` (taille dans `ECH`), puis lancer les deux.
3. `js/sprites.js` (`RECIPES` : fumée, étincelles) et `js/data.js` (`BUILDINGS`).

## Remparts

Ils se posent sur les bords des cases et suivent la même charte. `bat.html` rend quatre images par niveau (trois orientations, un pilier d'angle), que `mur.py` assemble dans `img/r_1.webp` à `r_10.webp`. Ils sont dessinés par `Walls` dans `js/sprites.js`.
