# ASTRA — Portfolio immersif V2

Un voyage de la galaxie à un jardin japonais, puis à une plage, calculé en direct dans le navigateur.
Le même contenu existe en page simple (« Mode léger »), sans 3D.

**Voir le site : https://mathysetude974-pixel.github.io/ASTRA-Portfolio-V2/**

## Lancer
- **Sans rien installer d'autre que Node** : double-cliquer sur `LANCER_LE_PORTFOLIO.bat` (sert le dossier `dist`).
- **Développer** : `npm install`, puis `npm run dev` (http://localhost:5180).
- **Construire** : `npm run build` → dossier `dist`, à déposer sur n'importe quel hébergement statique.

## Modifier le contenu
Tous les textes sont dans `index.html`. Les tableaux de la galerie et les panneaux du sentier relisent ces textes : rien à changer ailleurs.
Pour ajouter vos images aux planètes, créer ces dossiers dans `public`, y déposer des JPEG, puis reconstruire. Sans image, aucun cadre vide n'apparaît.

| Fichiers | Planète |
|---|---|
| `photos/01.jpg` à `04.jpg` | Jupiter, vos photographies |
| `design/01.jpg`, `02.jpg` | Mars, identité visuelle puis UI/UX |
| `web/01.jpg`, `02.jpg` | Lune, KIZUNA TCG puis Vellaire Notaires |
| `creative/01.jpg`, `02.jpg` | Terre, Le Grand Détour puis Motion & 3D |

L'adresse du formulaire est dans `src/contact.js` et dans `index.html`.

## Commandes du visiteur
| Action | Commande |
|---|---|
| Avancer dans l'espace, dans le jardin | Molette, glissement du doigt |
| Marcher | ZQSD, WASD, flèches, manette tactile ; Maj pour courir |
| Regarder | Glisser, ou cliquer pour capturer la souris |
| Ouvrir le lieu proche | E ou le bouton affiché |
| Étapes | P, J, M, L, T, F ; points à droite de l'écran |
| Passer l'introduction, recommencer, son | S, R, U |

## Mettre à jour le site en ligne
`npm run build`, puis envoyer le contenu de `dist` sur la branche `gh-pages`.

## Tests
`npm test` (logique) et `npm run e2e` (vrais navigateurs Chrome et Edge, sur `dist`). Voir `docs/08_TESTS.md`.

## Documentation
`docs/` : audit, direction artistique, technique, décisions, performances, licences, déploiement, tests.
