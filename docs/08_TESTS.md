# Tests

| Suite | Commande | Résultat du 25/12/2026 |
|---|---|---|
| Logique | `npm test` | 70 réussis sur 70 |
| Navigateur Chrome | `npx playwright test --project=chrome` | 23 réussis sur 23 |
| Navigateur Edge | `npx playwright test --project=edge` | 5 réussis sur 5 |
| Navigateur Firefox | `node mesures/firefox.mjs dossier` | un parcours : introduction, Saturne, jardin, marche, fiche, plage |

Les tests de navigateur tournent sur `dist`. Ils échouent à la moindre erreur de script, erreur de console, ressource manquante ou requête extérieure. L'envoi du formulaire est intercepté : aucun message réel ne part.

**Couvert** : chargement, introduction, molette, raccourcis, atterrissage, marche AZERTY/QWERTY, course, collisions, pont, porte, plage, retour, cinq fiches, lien direct, formulaire (erreurs et succès), réglages, son coupé, mode léger, sans JavaScript, sans WebGL, jardin ou son manquant, mouvements réduits, téléphone, tablette, grand écran, mémoire.

## Tests d'origine
| Fichier | Sort |
|---|---|
| Trajectoires, sons des planètes, introduction, Saturne, chargement, `noImpact` | conservés, seule la source des maillages change |
| `jupiterSection`, `marsSection`, `moonSection`, `earthSection` | mêmes vérifications, réunies dans `exhibits.test.mjs` |
| `beach`, `beachAudio`, `descentAudio`, `contact`, `audioHttp` | adaptés aux nouvelles fonctions |
| `route7`, `portfolio`, `forestAudio`, `phase12B`, `beachAssets` | supprimés avec la forêt, l'ancien torii et les textures 4K qu'ils testaient ; remplacés par `garden`, `gardenSound`, `quality` |
| `startup` | testait la page par simulation ; remplacé par les vrais navigateurs (`e2e/`) |

## Incident non expliqué
Une exécution d'un script de mesure, sur le serveur de développement, s'est terminée par une erreur du moteur audio puis un plantage de la page. Elle n'a jamais pu être reproduite : ni en répétant le même parcours, ni en 89 allers-retours sur la version construite. Cause inconnue.

**Non testé** : Safari, la suite complète dans Firefox, téléphone réel, lecteur d'écran réel, écoute humaine de la spatialisation.
