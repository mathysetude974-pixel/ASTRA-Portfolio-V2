# Documentation technique

## Principe
Un seul `<canvas>` et un seul contexte WebGL 2. L'espace et la plage gardent le moteur d'origine, écrit à la main. Le jardin utilise Three.js 0.188 dans le même contexte (`renderer.resetState()` avant et après chaque usage).
La page HTML complète est la source unique du texte. La 3D s'ajoute par-dessus : si elle échoue, la page reste.

## Déroulé
| Valeur | Lieu |
|---|---|
| `journey` 0 → 5 | galaxie, Saturne, Jupiter, Mars, Lune, Terre |
| `journey` 5 → 6 | traversée des nuages, changement de décor à .48 dans le blanc, atterrissage exactement au point de départ de la marche |
| `place = 'garden'` | marche libre |
| `place = 'beach'` | plage, après la porte de la lune |

## Fichiers
| Fichier | Rôle |
|---|---|
| `src/boot.js` | entrée, formulaire, bascule mode léger, secours |
| `src/main.js` | état du voyage, entrées clavier/souris/tactile, boucle d'images |
| `src/ui.js` | fiches, étapes, réglages, manette |
| `src/space.js`, `planets.js`, `exhibits.js`, `intro.js`, `type.js`, `shaders.js` | cosmos, planètes, titres 3D |
| `src/route*.js` | trajectoires de la caméra dans l'espace |
| `src/beach.js` | plage par lancer de rayons, aussi visible à travers la porte |
| `src/film.js` | courbe de tons commune au jardin et à la plage |
| `src/garden/layout.js` | plan du jardin : positions, collisions, sol, lieux |
| `src/garden/scene.js`, `materials.js`, `chunks.js` | construction, matières, vent, brume, caustiques |
| `src/garden/water.js`, `post.js`, `passage.js`, `signs.js` | reflets, occlusion et rayons, porte, panneaux |
| `src/garden/player.js`, `sound.js` | marche, caméra, son spatialisé |
| `src/quality.js` | profils et résolution adaptative |

## Repères
Mètres. Lacet 0 = nord (−z), positif vers l'est. Hauteur des yeux 1,62 m.

## Refaire les ressources
| Commande | Produit |
|---|---|
| `blender -b --factory-startup -P blender/scripts/decor.py -- torii` | objets du jardin (`blender/export`) |
| `blender -b --factory-startup -P blender/scripts/flore.py -- cerisier` | plantes |
| `blender -b --factory-startup -P blender/scripts/cartes.py` | cartes de feuillage |
| `blender -b --factory-startup -P blender/scripts/textes.py` | lettres 3D (`public/type`) |
| `node tools/garden_assets.mjs [models textures terrain sky beach sizes]` | version web. `terrain` : à relancer si le plan change |
| `node tools/branches.mjs` | collisions des branches. À relancer si un arbre change |
| `node tools/garden_audio.mjs` | sons du jardin |
| `node tools/planets.mjs` | planètes, depuis l'archive d'origine |

Les scripts Blender et les ressources Poly Haven sont hors de `site/` (`blender/scripts`, `sources/fetch_polyhaven.mjs`). `sizes` recrée les jeux de textures 1024 et 512 des profils Moyen et Faible.

Outils : Blender 5.1, gltfpack (`GLTFPACK`), sharp (`SHARP_FROM`), ffmpeg. Aucun n'est nécessaire pour construire ou publier le site.

## Mesurer
Ajouter `?mesure` à l'adresse expose `window.astra` dans la console. Les scripts sont dans `mesures/`.
