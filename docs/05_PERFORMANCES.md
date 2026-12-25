# Performances

Machine : RTX 5070 Ti Laptop, écran 144 Hz, Chrome, version construite, 25/12/2026.

## Avant / après
| Mesure | Avant (12E.2) | V2 |
|---|---|---|
| Données avant le premier clic | 486 Mo | 24 Mo (18 Mo à 20 Mbit/s, le jardin arrivant alors après) |
| Données totales | 486 Mo | 44 Mo (Moyen 43, Faible 34) |
| Délai avant le premier clic, en local | 17,5 s | 4,3 s |
| Délai avant le premier clic, à 20 Mbit/s | non mesuré (environ 195 s de transfert, par calcul) | 11 s |
| Mémoire JavaScript | 388 Mo | 57 à 104 Mo selon le profil |

## Images par seconde (plafond de l'écran : 144)
| Lieu | Ultra 2560×1440 | Élevé 2560×1440 | Moyen 1920×1080 | Faible 1366×768 |
|---|---|---|---|---|
| Galaxie, Terre, plage | 144 | 144 | 144 | 144 |
| Entrée | 86 | 97 | 143 | 143 |
| Étang | 82 | 99 | 144 | 144 |
| Pont (vue la plus lourde) | 71 | 85 | 144 | 144 |
| Bambous | 100 | 124 | 144 | 144 |

Aucune image au-delà de 25 ms pendant ces mesures. Coût réel d'une image sur le pont : 14,5 ms en Ultra, 12,0 ms en Élevé, 5,2 ms en Moyen, 2,5 ms en Faible.
Ultra et Moyen ont été remesurés sur la version finale. Élevé et Faible l'ont été juste avant les dernières retouches (textures réduites, son, plaque du torii).
Objectif de 60 images/s en haute qualité à 1440p : atteint sur cette machine.
Avec le jardin, chaque image coûte plus cher que l'ancienne forêt (1,2 ms par image en 1080p) : c'est le prix des ombres, des reflets et de la végétation.

## Mémoire
Dix trajets espace → jardin → plage → jardin : +0,6 Mo, mêmes nombres de textures (63), géométries (119) et programmes (47).
Endurance sur la version construite : 61 allers-retours en 5 min 30, puis deux séries de 14 en parallèle, sans erreur ni plantage, mémoire de 75 à 94 Mo.
Chaque changement de qualité libère l'ancien jardin.

## Fluidité de l'ouverture
Pendant le Big Bang, les arrêts les plus longs vont de 90 à 215 ms, autour du clic d'entrée. Avant découpage : un arrêt de 2 056 ms.
Le jardin se construit ensuite, avec quelques arrêts de 0,1 à 0,3 s si le visiteur bouge à ce moment-là.

## Firefox
Firefox installé, profil Moyen, 1280 × 720 : environ 100 images/s dans le jardin, noyau en 11 s, jardin prêt en 31 s. Le chargement y est plus lent que dans Chrome : Firefox ne compile pas les shaders en parallèle.

## Non mesuré
Machine de milieu de gamme, carte graphique intégrée, téléphone réel. Les profils Moyen et Faible ont été mesurés sur la machine ci-dessus : ils indiquent un coût, pas une garantie. La résolution s'adapte seule (de 60 à 100 %), puis le profil baisse si cela ne suffit pas.
