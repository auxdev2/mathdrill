# MathDrill — 1re Bac · Sciences Physiques

Entraîneur de maths **hors ligne** pour la 1re année Bac (sciences physiques, Maroc).
Un seul fichier `index.html` : on double-clique, ça s'ouvre dans le navigateur, et ça marche
sans internet, sans installation, sans compte.

## Thèmes

| Thème | Exercices générés |
| --- | --- |
| Produit scalaire | coordonnées, angle et normes, orthogonalité, norme, ‖u+v‖² |
| Suites numériques | terme et somme (arithmétique), terme et somme (géométrique), nature d'une suite |
| Dérivation | polynôme, quotient, tangente, a·x + b/x |
| Limites | en ±∞, au pôle (0⁺ / 0⁻), forme 0/0 factorisable |

Chaque exercice est tiré au hasard à chaque fois (mêmes types, valeurs différentes),
corrigé immédiatement, avec une solution détaillée étape par étape derrière le bouton
**Solution**. Les libellés sont en français, avec un rappel de cours court en darija
sous chaque énoncé. Le **score** compte les exercices réussis (même après un essai raté) et la **série** les bonnes réponses du premier coup ; tout est remis à zéro en fermant l'onglet.

## Utilisation

1. Ouvrir `index.html` (double-clic, ou l'envoyer sur le téléphone).
2. Choisir un thème, ou « Tout mélanger ».
3. Saisir la réponse (`12`, `3,5` ou `7/2` fonctionnent) ou choisir une proposition,
   puis **Vérifier**. **Solution** affiche le corrigé détaillé.

## Tests

Les générateurs sont testés sans navigateur : les tests lisent le bloc
`<script id="md-core">` de `index.html` et vérifient les valeurs (dot products,
sommes de suites, dérivées comparées à une dérivée numérique, limites).

```bash
npm test          # ou : node --test
```

Node 18+ (utilise `node:test`). Aucune dépendance.

## Licence

MIT.
